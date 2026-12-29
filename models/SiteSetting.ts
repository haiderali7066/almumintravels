import mongoose, { Schema, type Model } from "mongoose";

export interface ISiteSetting {
  key: string;
  value: string;
  updatedAt: Date;
}

const siteSettingSchema = new Schema<ISiteSetting>(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 120,
    },
    value: {
      type: String,
      required: true,
      default: "",
      maxlength: 500,
    },
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

export const SiteSettingModel: Model<ISiteSetting> =
  mongoose.models.SiteSetting ||
  mongoose.model<ISiteSetting>("SiteSetting", siteSettingSchema);
