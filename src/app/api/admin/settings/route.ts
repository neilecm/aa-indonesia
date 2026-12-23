import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import {
  API_KEY_DEFINITIONS,
  getSiteSettingWithSource,
  isAllowedSettingKey,
  maskApiKey,
  setSiteSetting,
} from "@/lib/settings";

export async function GET() {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const settings = await Promise.all(
    API_KEY_DEFINITIONS.map(async (def) => {
      const { value, source } = await getSiteSettingWithSource(def.key);
      return {
        ...def,
        configured: Boolean(value),
        maskedValue: maskApiKey(value),
        source,
      };
    })
  );

  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const user = await getApprovedUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await req.json()) as { key?: string; value?: string | null };
  const key = body.key?.trim() || "";
  if (!isAllowedSettingKey(key)) {
    return NextResponse.json({ error: "Unsupported setting key." }, { status: 400 });
  }

  await setSiteSetting(key, body.value ?? null);
  const { value, source } = await getSiteSettingWithSource(key);
  return NextResponse.json({
    ok: true,
    key,
    configured: Boolean(value),
    maskedValue: maskApiKey(value),
    source,
  });
}
