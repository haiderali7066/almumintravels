import { NextRequest, NextResponse } from "next/server";
import {
  getAdminSessionFromRequest,
  isEnvAdminConfigured,
} from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { AdminUserModel } from "@/models/AdminUser";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { session } = getAdminSessionFromRequest(request);
  const envAuthConfigured = isEnvAdminConfigured();
  const mongoConfigured = isMongoConfigured();
  const cloudinaryConfigured = isCloudinaryConfigured();

  let dbConnected = false;
  let hasDbAdmin = false;

  if (mongoConfigured) {
    try {
      await connectToDatabase();
      dbConnected = true;
      const count = await AdminUserModel.countDocuments();
      hasDbAdmin = count > 0;
    } catch {
      dbConnected = false;
    }
  }

  const setupRequired = !envAuthConfigured && !hasDbAdmin && dbConnected;

  return NextResponse.json({
    authenticated: Boolean(session),
    user: session
      ? {
          email: session.email,
          name: session.name,
          role: session.role,
          source: session.source,
        }
      : null,
    envAuthConfigured,
    mongoConfigured,
    dbConnected,
    cloudinaryConfigured,
    hasDbAdmin,
    setupRequired,
  });
}
