import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  detectAllowedImageType,
  isCloudinaryConfigured,
  uploadImageToCloudinary,
} from "@/lib/cloudinary";

export const dynamic = "force-dynamic";

const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (within Vercel 4.5 MB limit)
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: NextRequest) {
  const { errorResponse } = requireAdmin(request);
  if (errorResponse) return errorResponse;

  if (!isCloudinaryConfigured()) {
    return NextResponse.json(
      {
        error:
          "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
      },
      { status: 503 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart form data." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "Please attach an image file." }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 4 MB." },
      { status: 400 }
    );
  }

  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: "Only JPG, PNG, and WEBP images are supported." },
      { status: 400 }
    );
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const detectedType = detectAllowedImageType(buffer);
  if (!detectedType) {
    return NextResponse.json(
      { error: "File content is not a valid JPG, PNG, or WEBP image." },
      { status: 400 }
    );
  }

  try {
    const result = await uploadImageToCloudinary(buffer, {
      folder: "almumin-travels/packages",
    });

    return NextResponse.json({
      url: result.url,
      publicId: result.publicId,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to upload image to Cloudinary. Verify your Cloudinary credentials." },
      { status: 502 }
    );
  }
}
