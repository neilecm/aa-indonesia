import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApprovedUser, isPrivilegedRole } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string; postId: string }> }
) {
  const user = await getApprovedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id: bookId, postId } = await ctx.params;
  const post = await prisma.bookPost.findUnique({ where: { id: postId } });
  if (!post || post.bookId !== bookId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (post.authorId !== user.id && !isPrivilegedRole(user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.bookPost.delete({ where: { id: postId } });
  return NextResponse.json({ ok: true });
}
