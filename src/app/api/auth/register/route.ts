import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 20, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await req.json()) as {
      email?: string;
      password?: string;
      displayName?: string;
      locationName?: string | null;
      lat?: number | null;
      lng?: number | null;
    };

    const email = body.email?.trim().toLowerCase();
    const password = body.password ?? "";
    const displayName = body.displayName?.trim();
    const locationName = body.locationName?.trim() || null;
    const lat = typeof body.lat === "number" && Number.isFinite(body.lat) ? body.lat : null;
    const lng = typeof body.lng === "number" && Number.isFinite(body.lng) ? body.lng : null;

    if (!email || !password || !displayName) {
      return NextResponse.json(
        { error: "Display name, email, and password are required." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters." },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    // Open registration, still 100% Anonymous by default
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        locationName,
        lat,
        lng,
        role: "MEMBER",
        status: "APPROVED",
        ghostMode: true,
        showWhatsapp: false,
        showEmail: false,
        showHomeGroup: false,
        showSobrietyDate: false,
        showLanguages: false,
        available12Step: false,
      },
    });

    await setSessionCookie({ userId: user.id, role: user.role });

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          displayName: user.displayName,
          role: user.role,
          status: user.status,
          ghostMode: user.ghostMode,
        },
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
