import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  email: string;
  password?: string;
  image?: string;
  tier: "free" | "pro" | "premium";
  role: "user" | "admin";
  tokenBudget: {
    totalAllocated: number;
    totalUsed: number;
    periodStart: Date;
    periodEnd: Date;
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
    tier: { type: String, enum: ["free", "pro", "premium"], default: "free" },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    tokenBudget: {
      totalAllocated: { type: Number, default: 120_000 },
      totalUsed: { type: Number, default: 0 },
      periodStart: { type: Date, default: () => new Date(new Date().getFullYear(), new Date().getMonth(), 1) },
      periodEnd: { type: Date, default: () => new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1) },
    },
  },
  { timestamps: true }
);

const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export default User;
