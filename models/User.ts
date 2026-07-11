import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  image?: string;
  googleId?: string;
  emailVerified: boolean;
  verificationCode?: string;
  verificationExpiry?: Date;
  tier: "free" | "pro" | "premium";
  role: "user" | "admin";
  ownApiKey?: string;
  ownOpenAiKey?: string;
  phone?: string;
  phoneVerified: boolean;
  phoneVerificationCode?: string;
  phoneVerificationExpiry?: Date;
  flexyEnabled: boolean;
  tokenBudget: {
    totalAllocated: number;
    totalUsed: number;
    periodStart: Date;
    periodEnd: Date;
  };
  jobPreferences: {
    companies: string[];
    roles: string[];
    locations: string[];
    yoeMin: number;
    yoeMax: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, select: false },
    image: { type: String },
    googleId: { type: String, sparse: true, index: true },
    emailVerified: { type: Boolean, default: false },
    verificationCode: { type: String, select: false },
    verificationExpiry: { type: Date, select: false },
    ownOpenAiKey: { type: String, select: false },
    phone: { type: String },
    phoneVerified: { type: Boolean, default: false },
    phoneVerificationCode: { type: String, select: false },
    phoneVerificationExpiry: { type: Date, select: false },
    flexyEnabled: { type: Boolean, default: false },
    tier: { type: String, enum: ["free", "pro", "premium"], default: "free" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    ownApiKey: { type: String, select: false },
    tokenBudget: {
      totalAllocated: { type: Number, default: 120_000 },
      totalUsed: { type: Number, default: 0 },
      periodStart: { type: Date, default: () => new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      periodEnd: { type: Date, default: () => new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1) },
    },
    jobPreferences: {
      companies: { type: [String], default: [] },
      roles: { type: [String], default: [] },
      locations: { type: [String], default: [] },
      yoeMin: { type: Number, default: 0 },
      yoeMax: { type: Number, default: 10 },
    },
  },
  { timestamps: true }
);

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export default User;
