import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptText } from "@/lib/crypto";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages sent. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      region?: string;
      message?: string;
      website?: string; // honeypot
    };

    // Silent drop for spam bots filling hidden honeypot field
    if (body.website && body.website.trim() !== "") {
      return NextResponse.json({ ok: true });
    }

    const name = body.name?.trim();
    const email = body.email?.trim();
    const region = body.region?.trim() || "jakarta";
    const message = body.message?.trim();

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: "Please provide your name, email, and message." },
        { status: 400 }
      );
    }

    await prisma.contactInquiry.create({
      data: {
        name,
        email: encryptText(email) || email,
        region,
        message: encryptText(message) || message,
      },
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit inquiry." }, { status: 500 });
  }
}
