import mongoose, { Schema, Document, Model } from "mongoose";

export interface IResume extends Document {
  userId: string;
  jdUrl?: string;
  jdExtracted?: {
    job_title?: string;
    company?: string;
    location?: string;
    employment_type?: string;
    experience_required?: string;
    keywords?: string[];
    required_skills?: string[];
    preferred_skills?: string[];
    responsibilities?: string[];
  };
  resumeData?: {
    name?: string;
    contact?: { phone?: string; email?: string; linkedin?: string; github?: string; leetcode?: string };
    experience?: Array<{
      company: string; role: string; location: string; period: string;
      bullets: string[];
    }>;
    education?: Array<{
      institution: string; degree: string; period: string; grade: string;
    }>;
    projects?: Array<{ title: string; bullets: string[]; githubUrl?: string; liveUrl?: string }>;
    skills?: Record<string, string>;
    achievements?: string[];
  };
  matchScore?: number;
  keywordsMatched: string[];
  keywordsMissing: string[];
  suggestions: string[];
  status: "draft" | "applied" | "interview" | "rejected" | "offer";
  tokensUsed?: number;
  createdAt: Date;
}

const ResumeSchema = new Schema<IResume>(
  {
    userId: { type: String, required: true, index: true },
    jdUrl: String,
    jdExtracted: Schema.Types.Mixed,
    resumeData: Schema.Types.Mixed,
    matchScore: Number,
    keywordsMatched: [String],
    keywordsMissing: [String],
    suggestions: [String],
    status: { type: String, enum: ["draft", "applied", "interview", "rejected", "offer"], default: "draft" },
    tokensUsed: Number,
  },
  { timestamps: true }
);

const Resume: Model<IResume> = mongoose.models.Resume || mongoose.model<IResume>("Resume", ResumeSchema);
export default Resume;
