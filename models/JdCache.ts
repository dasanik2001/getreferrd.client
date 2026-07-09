import mongoose, { Schema, Document, Model } from "mongoose";

export interface IJdCache extends Document {
  urlHash: string;
  url: string;
  extracted: Record<string, any>;
  createdAt: Date;
}

const JdCacheSchema = new Schema<IJdCache>(
  {
    urlHash: { type: String, required: true, unique: true, index: true },
    url: { type: String, required: true },
    extracted: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

// Cache entries expire after 7 days
JdCacheSchema.index({ createdAt: 1 }, { expireAfterSeconds: 20 * 24 * 60 * 60 });

const JdCache: Model<IJdCache> = mongoose.models.JdCache || mongoose.model<IJdCache>("JdCache", JdCacheSchema);
export default JdCache;
