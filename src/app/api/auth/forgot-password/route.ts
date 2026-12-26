import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  generateResetToken,
  isEmailConfigured,
  sendPasswordResetEmail,
} from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const GENERIC_SUCCESS_MSG =
  "If an account exists for that email, a password reset link has been sent. Please check your inbox and spam folder.";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`forgot-password:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many password reset requests. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: { email?: string };
  try {
    body = (await req.json()) as { email?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }

  if (!(await isEmailConfigured())) {
    return NextResponse.json(
      {
        error:
          "Password recovery email is not configured yet. An administrator must configure SMTP or Resend in /admin/api-keys.",
      },
      { status: 503 }
    );
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.status === "SUSPENDED") {
      console.info(
        `[forgot-password] Skipping reset email for "${email}" (${!user ? "no matching user in database" : "account suspended"})`
      );
      return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MSG });
    }

    const { rawToken, tokenHash } = generateResetToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
      req.nextUrl.origin;
    const resetUrl = `${origin}/community/reset-password?token=${encodeURIComponent(rawToken)}`;

    console.info(`[forgot-password] Attempting reset email to ${user.email} (origin=${origin})`);

    const mailRes = await sendPasswordResetEmail({
      to: user.email,
      displayName: user.displayName,
      resetUrl,
    });

    if (!mailRes.ok) {
      console.error(`[forgot-password] Mail send failed for ${user.email}: ${mailRes.error}`);
      return NextResponse.json(
        { error: mailRes.error || "Unable to send reset email right now." },
        { status: 502 }
      );
    }

    console.info(
      `[forgot-password] Reset email sent to ${user.email} via ${mailRes.provider} (${mailRes.smtpResponse || mailRes.messageId || "ok"})`
    );

    return NextResponse.json({ ok: true, message: GENERIC_SUCCESS_MSG });
  } catch (err) {
    console.error("[POST /api/auth/forgot-password] Error:", err);
    return NextResponse.json(
      { error: "Unable to process password reset right now. Please try again." },
      { status: 500 }
    );
  }
}
