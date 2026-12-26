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
  messageId?: string;
  smtpResponse?: string;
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
        const errMsg = errBody.message || `Resend returned HTTP ${res.status}.`;
        console.error(`[email] Resend send failed to ${input.to}: ${errMsg}`);
        return {
          ok: false,
          provider: "resend",
          error: errMsg,
        };
      }
      const okBody = (await res.json().catch(() => ({}))) as { id?: string };
      console.info(`[email] Resend sent to ${input.to} (id: ${okBody.id || "n/a"})`);
      return { ok: true, provider: "resend", messageId: okBody.id };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : "Failed to connect to Resend API.";
      console.error(`[email] Resend connection error to ${input.to}: ${errMsg}`);
      return {
        ok: false,
        provider: "resend",
        error: errMsg,
      };
    }
  }

  if (smtpHost && smtpUser && smtpPass) {
    const port = Number(smtpPortRaw || "587");
    const safePort = Number.isFinite(port) && port > 0 ? port : 587;
    const from = smtpFrom || emailFrom || `A.A. Indonesia <${smtpUser}>`;

    console.info(
      `[email] Sending via SMTP (${smtpHost}:${safePort}, user=${smtpUser}, from=${from}) to ${input.to}`
    );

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
      const info = await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      console.info(
        `[email] SMTP sent to ${input.to} | messageId=${info.messageId} | response=${info.response}`
      );
      return {
        ok: true,
        provider: "smtp",
        messageId: info.messageId,
        smtpResponse: info.response,
      };
    } catch (err) {
      const smtpErr = err as { code?: string; responseCode?: number; response?: string; message?: string };
      const detail = [
        smtpErr.code ? `code=${smtpErr.code}` : "",
        smtpErr.responseCode ? `responseCode=${smtpErr.responseCode}` : "",
        smtpErr.response || smtpErr.message || "SMTP delivery failed.",
      ]
        .filter(Boolean)
        .join(" ");
      console.error(`[email] SMTP failed to ${input.to} (${smtpHost}:${safePort}): ${detail}`);
      return {
        ok: false,
        provider: "smtp",
        error: detail,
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
