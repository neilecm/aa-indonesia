import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSecretaryOrAdmin } from "@/lib/auth";
import { decryptText } from "@/lib/crypto";

export async function GET() {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rows = await prisma.contactInquiry.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const inquiries = rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: decryptText(r.email) ?? r.email,
    region: r.region,
    message: decryptText(r.message) ?? r.message,
    createdAt: r.createdAt,
  }));

  return NextResponse.json({ inquiries });
}

export async function DELETE(req: NextRequest) {
  const actor = await getSecretaryOrAdmin();
  if (!actor) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing inquiry id." }, { status: 400 });
  }

  await prisma.contactInquiry.deleteMany({ where: { id } });
  return NextResponse.json({ ok: true });
}
