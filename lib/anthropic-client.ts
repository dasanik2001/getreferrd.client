import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// Normalised client interface — matches the Anthropic SDK shape used in our routes
export interface UnifiedMessage {
  content: Array<{ type: "text"; text: string }>;
  usage: { input_tokens: number; output_tokens: number };
}

export interface UnifiedClient {
  messages: {
    create(opts: {
      model?: string;
      max_tokens: number;
      messages: Array<{ role: "user" | "assistant"; content: string }>;
      system?: string;
    }): Promise<UnifiedMessage>;
  };
}

function wrapAnthropic(client: Anthropic): UnifiedClient {
  return {
    messages: {
      async create({ model, max_tokens, messages, system }) {
        const res = await (client.messages.create as any)({
          model: model ?? "claude-haiku-4-5-20251001",
          max_tokens,
          messages,
          ...(system ? { system } : {}),
        });
        return {
          content: res.content,
          usage: { input_tokens: res.usage.input_tokens, output_tokens: res.usage.output_tokens },
        };
      },
    },
  };
}

function wrapOpenAI(client: OpenAI): UnifiedClient {
  return {
    messages: {
      async create({ model: _model, max_tokens, messages, system }) {
        const openAiMessages: OpenAI.Chat.ChatCompletionMessageParam[] = system
          ? [{ role: "system", content: system }, ...messages]
          : [...messages];

        const res = await client.chat.completions.create({
          model: "gpt-4o-mini",
          max_tokens,
          messages: openAiMessages,
        });

        const text = res.choices[0]?.message?.content ?? "";
        return {
          content: [{ type: "text", text }],
          usage: {
            input_tokens: res.usage?.prompt_tokens ?? 0,
            output_tokens: res.usage?.completion_tokens ?? 0,
          },
        };
      },
    },
  };
}

const platformClient = wrapAnthropic(new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));

export type KeyProvider = "anthropic-own" | "openai-own" | "platform";

export async function getAnthropicClient(userId: string): Promise<{
  client: UnifiedClient;
  usingOwnKey: boolean;
  provider: KeyProvider;
}> {
  await connectToDatabase();
  const user = await User.findById(userId)
    .select("+ownApiKey +ownOpenAiKey")
    .lean() as any;

  const anthropicKey: string = user?.ownApiKey ?? "";
  const openAiKey: string = user?.ownOpenAiKey ?? "";

  if (anthropicKey) {
    return { client: wrapAnthropic(new Anthropic({ apiKey: anthropicKey })), usingOwnKey: true, provider: "anthropic-own" };
  }
  if (openAiKey) {
    return { client: wrapOpenAI(new OpenAI({ apiKey: openAiKey })), usingOwnKey: true, provider: "openai-own" };
  }
  return { client: platformClient, usingOwnKey: false, provider: "platform" };
}
