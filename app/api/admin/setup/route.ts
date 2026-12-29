import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  attachSessionCookie,
  isEnvAdminConfigured,
  signAdminSession,
  verifySameOriginRequest,
} from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { AdminUserModel } from "@/models/AdminUser";

export const dynamic = "force-dynamic";

const setupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Enter a valid email address").max(180),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  if (isEnvAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin login is already configured in server settings." },
      { status: 403 }
    );
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        error: "Database is not connected yet. Please complete server setup first.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const existingCount = await AdminUserModel.countDocuments();
    if (existingCount > 0) {
      return NextResponse.json(
        { error: "Initial admin setup is already complete. Please sign in." },
        { status: 403 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    const created = await AdminUserModel.create({
      email,
      name: parsed.data.name,
      passwordHash,
      role: "admin",
    });

    const token = signAdminSession({
      sub: String(created._id),
      email: created.email,
      name: created.name,
      role: "admin",
      source: "db",
    });

    const response = NextResponse.json(
      {
        token,
        user: {
          email: created.email,
          name: created.name,
          role: created.role,
          source: "db",
        },
      },
      { status: 201 }
    );
    attachSessionCookie(response, token, request);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to complete initial setup right now. Please try again." },
      { status: 503 }
    );
  }
}
