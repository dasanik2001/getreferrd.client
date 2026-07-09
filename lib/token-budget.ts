// Token budget constants
// Free tier: 250,000 tokens ≈ ₹150 API cost at Sonnet pricing (~55 tailors)
// Pro tier:  2,500,000 tokens ≈ ₹299/month subscription
// Premium:   Unlimited

// Free: 120,000 tokens ≈ ₹70 API cost (~26 tailors at Sonnet pricing)
export const TIER_BUDGETS: Record<string, number> = {
  free: 120_000,
  pro: 2_500_000,
  premium: 999_999_999,
};

// Cost weights for tracking (1 output token = 5 input tokens in cost)
// This lets us store a single "weighted token" number that reflects real spend
export function weightedTokens(inputTokens: number, outputTokens: number): number {
  return inputTokens + outputTokens * 5;
}

// Convert weighted tokens → approximate INR cost
export function tokensToInr(weightedToks: number): number {
  // At Sonnet pricing: $3/M input, $15/M output → $15/M weighted average
  const usdPer1M = 15;
  const inrPerUsd = 85;
  return (weightedToks / 1_000_000) * usdPer1M * inrPerUsd;
}
