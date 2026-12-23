import { NextRequest, NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const viewer = await getApprovedUser();
  if (!viewer) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const tag = await prisma.mediaTag.findUnique({ where: { id } });
  if (!tag) {
    return NextResponse.json({ error: "Tag request not found." }, { status: 404 });
  }

  if (tag.taggedUserId !== viewer.id && viewer.role !== "ADMIN" && viewer.role !== "SECRETARY") {
    return NextResponse.json(
      { error: "Only the tagged member can approve or decline this tag." },
      { status: 403 }
    );
  }

  const body = (await req.json()) as { action?: "APPROVE" | "REJECT" };
  if (body.action !== "APPROVE" && body.action !== "REJECT") {
    return NextResponse.json({ error: "Action must be APPROVE or REJECT." }, { status: 400 });
  }

  const nextStatus = body.action === "APPROVE" ? "APPROVED" : "REJECTED";
  const updated = await prisma.mediaTag.update({
    where: { id },
    data: { status: nextStatus },
  });

  return NextResponse.json({ tag: updated });
}
