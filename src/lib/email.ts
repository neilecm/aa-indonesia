import crypto from "crypto";
import nodemailer from "nodemailer";
import { getSiteSetting } from "./settings";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  ok: boolean;
  provider?: "resend" | "smtp";
  error?: string;
}

export function generateResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  return { rawToken, tokenHash };
}

export function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function isEmailConfigured(): Promise<boolean> {
  const [resendKey, smtpHost, smtpUser, smtpPass] = await Promise.all([
    getSiteSetting("RESEND_API_KEY"),
    getSiteSetting("SMTP_HOST"),
    getSiteSetting("SMTP_USER"),
    getSiteSetting("SMTP_PASS"),
  ]);
  if (resendKey) return true;
  return Boolean(smtpHost && smtpUser && smtpPass);
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const [resendKey, emailFrom, smtpHost, smtpPortRaw, smtpUser, smtpPass, smtpFrom] =
    await Promise.all([
      getSiteSetting("RESEND_API_KEY"),
      getSiteSetting("EMAIL_FROM"),
      getSiteSetting("SMTP_HOST"),
      getSiteSetting("SMTP_PORT"),
      getSiteSetting("SMTP_USER"),
      getSiteSetting("SMTP_PASS"),
      getSiteSetting("SMTP_FROM"),
    ]);

  if (resendKey) {
    const from = emailFrom || smtpFrom || "A.A. Indonesia <onboarding@resend.dev>";
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
        }),
      });
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { message?: string };
        return {
          ok: false,
          provider: "resend",
          error: errBody.message || `Resend returned HTTP ${res.status}.`,
        };
      }
      return { ok: true, provider: "resend" };
    } catch (err) {
      return {
        ok: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Failed to connect to Resend API.",
      };
    }
  }

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(smtpPortRaw || "587");
    const safePort = Number.isFinite(port) && port > 0 ? port : 587;
    const from = smtpFrom || emailFrom || `A.A. Indonesia <${smtpUser}>`;

    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: safePort,
        secure: safePort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      return { ok: true, provider: "smtp" };
    } catch (err) {
      return {
        ok: false,
        provider: "smtp",
        error: err instanceof Error ? err.message : "SMTP delivery failed.",
      };
    }
  }

  return {
    ok: false,
    error: "Email delivery is not configured yet. Please configure SMTP or Resend in /admin/api-keys.",
  };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  displayName: string;
  resetUrl: string;
}): Promise<SendEmailResult> {
  const safeName = escapeHtml(params.displayName || "Member");
  const safeUrl = escapeHtml(params.resetUrl);

  const subject = "Reset your A.A. Indonesia Fellowship password";
  const text = [
    `Hi ${params.displayName || "Member"},`,
    "",
    "We received a request to reset your A.A. Indonesia Fellowship password.",
    `Open this link to set a new password (valid for 1 hour):`,
    params.resetUrl,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f8fafd;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#1f1f1f;">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:28px;">
      <h1 style="margin:0 0 12px;font-size:20px;font-weight:600;color:#1f1f1f;">Reset your password</h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#444746;">
        Hi ${safeName}, we received a request to reset your A.A. Indonesia Fellowship password.
      </p>
      <a href="${safeUrl}" style="display:inline-block;background:#0b57d0;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 22px;border-radius:999px;">
        Set New Password
      </a>
      <p style="margin:18px 0 0;font-size:12px;line-height:1.5;color:#444746;">
        This link expires in 1 hour and can only be used once. If you didn&apos;t request a password reset, you can safely ignore this email.
      </p>
    </div>
  </body>
</html>`;

  return sendEmail({ to: params.to, subject, html, text });
}
