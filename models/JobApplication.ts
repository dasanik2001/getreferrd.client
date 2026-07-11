import mongoose, { Schema, Document, Model } from "mongoose";

export type ApplicationStatus = "saved" | "applied" | "interviewing" | "rejected" | "offer";

export interface IJobApplication extends Document {
  userId: mongoose.Types.ObjectId;
  jobId: string;
  jobTitle: string;
  company: string;
  location: string;
  salary: string | null;
  jobUrl: string;
  description: string;
  status: ApplicationStatus;
  appliedAt?: Date;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const JobApplicationSchema = new Schema<IJobApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobId: { type: String, required: true },
    jobTitle: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String, default: "" },
    salary: { type: String, default: null },
    jobUrl: { type: String, required: true },
    description: { type: String, default: "" },
    status: { type: String, enum: ["saved", "applied", "interviewing", "rejected", "offer"], default: "saved" },
    appliedAt: { type: Date },
    notes: { type: String, default: "" },
  },
  { timestamps: true }
);

// One application per user per job
JobApplicationSchema.index({ userId: 1, jobId: 1 }, { unique: true });

const JobApplication: Model<IJobApplication> =
  mongoose.models.JobApplication || mongoose.model<IJobApplication>("JobApplication", JobApplicationSchema);
export default JobApplication;
