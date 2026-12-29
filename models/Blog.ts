import mongoose, { Schema, type Model } from "mongoose";
import { BLOG_CATEGORIES, type BlogCategory } from "@/lib/blog-constants";

export interface IBlog {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImagePublicId?: string;
  category: BlogCategory;
  author: string;
  readTime: string;
  isPublished: boolean;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BlogSchema = new Schema<IBlog>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 140,
      index: true,
    },
    excerpt: {
      type: String,
      required: true,
      trim: true,
      maxlength: 360,
    },
    content: {
      type: String,
      required: true,
    },
    coverImageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    coverImagePublicId: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    category: {
      type: String,
      enum: BLOG_CATEGORIES,
      required: true,
      default: "Umrah Guide",
      index: true,
    },
    author: {
      type: String,
      trim: true,
      default: "Al Mumin Travels Team",
      maxlength: 80,
    },
    readTime: {
      type: String,
      trim: true,
      default: "3 min read",
      maxlength: 30,
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    featured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

BlogSchema.index({ isPublished: 1, featured: -1, createdAt: -1 });

export const BlogModel: Model<IBlog> =
  mongoose.models.Blog ?? mongoose.model<IBlog>("Blog", BlogSchema);
