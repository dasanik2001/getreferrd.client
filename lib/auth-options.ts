import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "./mongodb";
import User from "@/models/User";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    }),
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null;

        // Admin shortcut via env vars
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminEmail && adminPassword && credentials.email === adminEmail && credentials.password === adminPassword) {
          return { id: "admin", name: "Admin", email: adminEmail, role: "admin", tier: "premium" };
        }

        await connectToDatabase();
        const user = await User.findOne({ email: credentials.email.toLowerCase() }).select("+password");
        if (!user || !user.password) return null;

        const valid = await bcrypt.compare(credentials.password, user.password);
        if (!valid) return null;

        if (!user.emailVerified) {
          // Signal to the sign-in page to redirect to verification
          throw new Error("EMAIL_NOT_VERIFIED:" + user.email);
        }

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          image: user.image,
          tier: user.tier,
          role: user.role ?? "user",
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google") {
        await connectToDatabase();
        let dbUser = await User.findOne({ email: user.email! });
        if (!dbUser) {
          const now = new Date();
          dbUser = await User.create({
            name: user.name ?? "User",
            email: user.email!,
            image: user.image ?? undefined,
            googleId: account.providerAccountId,
            tokenBudget: { totalAllocated: 120_000, totalUsed: 0, periodStart: now, periodEnd: new Date(now.getFullYear(), now.getMonth() + 1, 1) },
          });
        } else {
          // Link Google account to existing email/password user on first Google sign-in
          const updates: any = {};
          if (!dbUser.googleId) updates.googleId = account.providerAccountId;
          if (!dbUser.image && user.image) updates.image = user.image;
          // Auto-verify email for Google users (Google already confirmed it)
          if (!dbUser.emailVerified) {
            updates.emailVerified = true;
            updates.$unset = { verificationCode: 1, verificationExpiry: 1 };
            if (!dbUser.tokenBudget?.totalAllocated) {
              const now = new Date();
              updates.tokenBudget = {
                totalAllocated: 120_000,
                totalUsed: 0,
                periodStart: now,
                periodEnd: new Date(now.getFullYear(), now.getMonth() + 1, 1),
              };
            }
          }
          if (Object.keys(updates).length) await User.findByIdAndUpdate(dbUser._id, updates);
        }
        user.id = dbUser._id.toString();
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.tier = (user as any).tier ?? "free";
        token.role = (user as any).role ?? "user";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id as string;
        (session.user as any).tier = token.tier as string;
        (session.user as any).role = token.role as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  session: { strategy: "jwt" },
  secret: process.env.NEXTAUTH_SECRET,
};
