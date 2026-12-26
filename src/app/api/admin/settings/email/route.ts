import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { getSiteSettingWithSource, maskApiKey, setSiteSetting } from "@/lib/settings";

const SMTP_KEYS = ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "SMTP_FROM"] as const;
const RESEND_KEYS = ["RESEND_API_KEY", "EMAIL_FROM"] as const;

async function getEmailStatus() {
  const [smtpEntries, resendEntries] = await Promise.all([
    Promise.all(
      SMTP_KEYS.map(async (k) => {
        const { value, source } = await getSiteSettingWithSource(k);
        const masked = k === "SMTP_PASS" ? maskApiKey(value) : value ?? "";
        return [k, { configured: Boolean(value), masked, source }] as const;
      })
    ),
    Promise.all(
      RESEND_KEYS.map(async (k) => {
        const { value, source } = await getSiteSettingWithSource(k);
        const masked = k === "RESEND_API_KEY" ? maskApiKey(value) : value ?? "";
        return [k, { configured: Boolean(value), masked, source }] as const;
      })
    ),
  ]);

  const smtpMap = Object.fromEntries(smtpEntries);
  const resendMap = Object.fromEntries(resendEntries);

  const smtpConfigured = Boolean(
    smtpMap.SMTP_HOST?.configured && smtpMap.SMTP_USER?.configured && smtpMap.SMTP_PASS?.configured
  );
  const resendConfigured = Boolean(resendMap.RESEND_API_KEY?.configured);

  return {
    smtp: {
      configured: smtpConfigured,
      source: smtpEntries.some(([, v]) => v.source === "database")
        ? "database"
        : smtpConfigured
          ? "env"
          : "none",
      fields: smtpMap,
    },
    resend: {
      configured: resendConfigured,
      source: resendEntries.some(([, v]) => v.source === "database")
        ? "database"
        : resendConfigured
          ? "env"
          : "none",
      fields: resendMap,
    },
  };
}

export async function GET() {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return NextResponse.json(await getEmailStatus());
}

export async function PUT(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as {
    provider?: "smtp" | "resend";
    values?: Record<string, string>;
  };

  if (body.provider === "smtp") {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = body.values ?? {};
    if (!SMTP_HOST?.trim() || !SMTP_USER?.trim() || !SMTP_PASS?.trim()) {
      return NextResponse.json(
        { error: "SMTP Host, Username, and Password are required." },
        { status: 400 }
      );
    }
    await Promise.all([
      setSiteSetting("SMTP_HOST", SMTP_HOST.trim()),
      setSiteSetting("SMTP_PORT", (SMTP_PORT || "587").trim()),
      setSiteSetting("SMTP_USER", SMTP_USER.trim()),
      setSiteSetting("SMTP_PASS", SMTP_PASS.trim()),
      setSiteSetting("SMTP_FROM", SMTP_FROM?.trim() || null),
    ]);
    return NextResponse.json({ ok: true, ...(await getEmailStatus()) });
  }

  if (body.provider === "resend") {
    const { RESEND_API_KEY, EMAIL_FROM } = body.values ?? {};
    if (!RESEND_API_KEY?.trim()) {
      return NextResponse.json({ error: "Resend API Key is required." }, { status: 400 });
    }
    await Promise.all([
      setSiteSetting("RESEND_API_KEY", RESEND_API_KEY.trim()),
      setSiteSetting("EMAIL_FROM", EMAIL_FROM?.trim() || null),
    ]);
    return NextResponse.json({ ok: true, ...(await getEmailStatus()) });
  }

  return NextResponse.json({ error: "Invalid email provider." }, { status: 400 });
}

export async function POST(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json().catch(() => ({}))) as { to?: string };
  const targetEmail = (body.to?.trim() || (user.email.endsWith(".local") ? "" : user.email)).trim();
  if (!targetEmail || !targetEmail.includes("@") || targetEmail.endsWith(".local")) {
    return NextResponse.json(
      {
        error:
          "Please enter a real recipient email address (e.g. neilcardosodemiranda@gmail.com). Cannot send test email to a .local address.",
      },
      { status: 400 }
    );
  }

  const result = await sendEmail({
    to: targetEmail,
    subject: "A.A. Indonesia — Email Delivery Test",
    text: "Your email delivery configuration is working! Password recovery emails can now be sent.",
    html: "<p>Your email delivery configuration is working! Password recovery emails can now be sent.</p>",
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  return NextResponse.json({
    ok: true,
    provider: result.provider,
    sentTo: targetEmail,
    messageId: result.messageId,
    response: result.smtpResponse,
  });
}

export async function DELETE(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const provider = new URL(req.url).searchParams.get("provider");
  if (provider === "smtp") {
    await Promise.all(SMTP_KEYS.map((k) => setSiteSetting(k, null)));
    return NextResponse.json({ ok: true, ...(await getEmailStatus()) });
  }
  if (provider === "resend") {
    await Promise.all(RESEND_KEYS.map((k) => setSiteSetting(k, null)));
    return NextResponse.json({ ok: true, ...(await getEmailStatus()) });
  }
  return NextResponse.json({ error: "Invalid email provider." }, { status: 400 });
}
