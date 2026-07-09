import mongoose, { Schema, Document, Model } from "mongoose";

export interface IExperience {
  jobTitle: string;
  companyName: string;
  employmentType: string;
  location: string;
  startMonth?: number;
  startYear: number;
  endMonth?: number;
  endYear?: number;
  isCurrent: boolean;
  responsibilities: string[];
  achievements: string[];
  technologies: string[];
}

export interface IEducation {
  degree: string;
  fieldOfStudy: string;
  institution: string;
  startYear?: number;
  endYear?: number;
  grade?: string;
  percentage?: number;
}

export interface IProject {
  title: string;
  projectType: string;
  description?: string;
  technologies: string[];
  projectUrl?: string;
  githubUrl?: string;
  isOngoing: boolean;
}

export interface ICertification {
  name: string;
  issuer: string;
  issueDate?: Date;
  credentialUrl?: string;
}

export interface IProfile extends Document {
  userId: string;
  headline?: string;
  summary?: string;
  phone?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  city?: string;
  openToRelocation?: boolean;
  workModePref?: string;
  employmentStatus?: string;
  yearsExperience?: number;
  noticePeriodDays?: number;
  currentCtcLpa?: number;
  expectedCtcLpa?: number;
  experiences: IExperience[];
  education: IEducation[];
  skills: string[];
  certifications: ICertification[];
  projects: IProject[];
  targetTitles: string[];
  targetCompanies: string[];
  completionPct: number;
  updatedAt: Date;
}

const ExperienceSchema = new Schema<IExperience>({
  jobTitle: String,
  companyName: String,
  employmentType: String,
  location: String,
  startMonth: Number,
  startYear: Number,
  endMonth: Number,
  endYear: Number,
  isCurrent: { type: Boolean, default: false },
  responsibilities: [String],
  achievements: [String],
  technologies: [String],
});

const EducationSchema = new Schema<IEducation>({
  degree: String,
  fieldOfStudy: String,
  institution: String,
  startYear: Number,
  endYear: Number,
  grade: String,
  percentage: Number,
});

const ProjectSchema = new Schema<IProject>({
  title: String,
  projectType: String,
  description: String,
  technologies: [String],
  projectUrl: String,
  githubUrl: String,
  isOngoing: { type: Boolean, default: false },
});

const CertificationSchema = new Schema<ICertification>({
  name: String,
  issuer: String,
  issueDate: Date,
  credentialUrl: String,
});

const ProfileSchema = new Schema<IProfile>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    headline: String,
    summary: String,
    phone: String,
    linkedinUrl: String,
    githubUrl: String,
    portfolioUrl: String,
    city: String,
    openToRelocation: Boolean,
    workModePref: String,
    employmentStatus: String,
    yearsExperience: Number,
    noticePeriodDays: Number,
    currentCtcLpa: Number,
    expectedCtcLpa: Number,
    experiences: [ExperienceSchema],
    education: [EducationSchema],
    skills: [String],
    certifications: [CertificationSchema],
    projects: [ProjectSchema],
    targetTitles: [String],
    targetCompanies: [String],
    completionPct: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Profile: Model<IProfile> = mongoose.models.Profile || mongoose.model<IProfile>("Profile", ProfileSchema);
export default Profile;
