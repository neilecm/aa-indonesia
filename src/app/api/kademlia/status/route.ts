import { NextResponse } from "next/server";
import { getApprovedUser } from "@/lib/auth";
import { getKademliaClusterStatus } from "@/lib/kademlia";

export async function GET() {
  const user = await getApprovedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const nodes = await getKademliaClusterStatus();
  return NextResponse.json({
    onlineCount: nodes.filter((n) => n.online).length,
    totalNodes: nodes.length,
    nodes,
  });
}
