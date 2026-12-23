import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { sanitizeMemberProfile } from "@/lib/privacy";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({
    user: {
      id: user.id,
      displayName: user.displayName,
      role: user.role,
      status: user.status,
      assignedCity: user.assignedCity,
      profile: sanitizeMemberProfile(user, user),
    },
  });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
