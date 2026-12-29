import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  attachSessionCookie,
  checkLoginRateLimit,
  clearFailedLogins,
  getEnvAdminEmail,
  isEnvAdminConfigured,
  recordFailedLogin,
  safeCompareStrings,
  signAdminSession,
  verifySameOriginRequest,
} from "@/lib/auth";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { AdminUserModel } from "@/models/AdminUser";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(180),
  password: z.string().min(1, "Password is required").max(128),
});

export async function POST(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const rateLimit = checkLoginRateLimit(request);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed sign-in attempts. Please wait ${rateLimit.retryAfterSec} seconds and try again.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rateLimit.retryAfterSec) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid credentials." },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  // 1) Environment credentials always take precedence when configured
  if (isEnvAdminConfigured()) {
    const envEmail = getEnvAdminEmail();
    const envPassword = process.env.ADMIN_PASSWORD!.trim();

    const emailMatch = safeCompareStrings(email, envEmail);
    const passwordMatch = safeCompareStrings(password, envPassword);

    if (emailMatch && passwordMatch) {
      clearFailedLogins(request);
      const token = signAdminSession({
        sub: "env-admin",
        email: envEmail,
        name: "Administrator",
        role: "admin",
        source: "env",
      });

      const response = NextResponse.json({
        token,
        user: {
          email: envEmail,
          name: "Administrator",
          role: "admin",
          source: "env",
        },
      });
      attachSessionCookie(response, token, request);
      return response;
    }

    recordFailedLogin(request);
    return NextResponse.json(
      { error: "Invalid email or password." },
      { status: 401 }
    );
  }

  // 2) Otherwise authenticate against MongoDB AdminUser
  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        error:
          "Admin login is not configured yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (or connect MONGODB_URI) in environment settings.",
      },
      { status: 503 }
    );
  }

  try {
    await connectToDatabase();
    const user = await AdminUserModel.findOne({ email }).lean();

    if (!user) {
      // Spend comparable work to reduce email enumeration timing differences
      await bcrypt.compare(password, "$2b$12$CwTycUXWue0Thq9StjUM0uJ8lR1s9q3wH7rN4Q6M2z9E1jK5mG2K2");
      recordFailedLogin(request);
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      recordFailedLogin(request);
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    clearFailedLogins(request);
    const token = signAdminSession({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: "admin",
      source: "db",
    });

    const response = NextResponse.json({
      token,
      user: {
        email: user.email,
        name: user.name,
        role: user.role,
        source: "db",
      },
    });
    attachSessionCookie(response, token, request);
    return response;
  } catch {
    return NextResponse.json(
      { error: "Unable to verify credentials because MongoDB is unavailable." },
      { status: 503 }
    );
  }
}
