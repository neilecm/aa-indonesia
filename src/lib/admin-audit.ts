import { prisma } from "./prisma";

/**
 * Records a non-secret admin/secretary action for the Recent Admin Activity log.
 * Never pass raw API keys, passwords, tokens, or private emails in `action`.
 */
export async function logAdminAction(actorId: string, actorName: string, action: string): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        actorId,
        actorName,
        action: action.slice(0, 240),
      },
    });
  } catch {
    // Non-blocking audit log
  }
}
