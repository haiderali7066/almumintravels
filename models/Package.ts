import mongoose, { Schema, Model } from "mongoose";
import { PACKAGE_TIERS, type PackageTier } from "@/lib/package-constants";

export interface IPackage {
  tier: PackageTier;
  nights: string;
  hotel: string;
  price: string;
  amenities: string[];
  imageUrl: string;
  imagePublicId?: string;
  isActive: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const PackageSchema = new Schema<IPackage>(
  {
    tier: {
      type: String,
      enum: PACKAGE_TIERS,
      required: true,
      index: true,
    },
    nights: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    hotel: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    price: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    amenities: {
      type: [String],
      required: true,
      default: [],
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

PackageSchema.index({ tier: 1, sortOrder: 1, createdAt: -1 });

export const PackageModel: Model<IPackage> =
  mongoose.models.Package ?? mongoose.model<IPackage>("Package", PackageSchema);
