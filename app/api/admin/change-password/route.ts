import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { AdminUserModel } from "@/models/AdminUser";

export const dynamic = "force-dynamic";

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(128),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(128, "New password is too long"),
});

export async function POST(request: NextRequest) {
  const { session, errorResponse } = requireAdmin(request);
  if (errorResponse || !session) return errorResponse!;

  if (session.source === "env") {
    return NextResponse.json(
      {
        error:
          "Password is managed via the ADMIN_PASSWORD environment variable. Update it in your hosting environment settings.",
      },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { status: 400 }
    );
  }

  try {
    await connectToDatabase();
    const user = await AdminUserModel.findById(session.sub);
    if (!user) {
      return NextResponse.json({ error: "Admin account not found." }, { status: 404 });
    }

    const matches = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
    if (!matches) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    user.passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);
    await user.save();

    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch {
    return NextResponse.json(
      { error: "Unable to update password right now." },
      { status: 503 }
    );
  }
}
