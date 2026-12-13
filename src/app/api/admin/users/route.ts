import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const roleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(["LEARNER", "ADMIN"]).optional(),
  canAccessChat: z.boolean().optional(),
});

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        canAccessChat: true,
        createdAt: true,
        profile: {
          select: {
            skillLevel: true,
            preferredCurrency: true,
            xp: true,
            currentStreak: true,
            collegeOrGroup: true,
          },
        },
        _count: { select: { portfolios: true, lessonProgress: true } },
      },
      take: 100,
    });

    return jsonOk({ users });
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = roleSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid role update.", 400);

    if (parsed.data.role !== undefined && parsed.data.userId === admin.id && parsed.data.role !== "ADMIN") {
      return jsonError("You cannot remove your own admin role while signed in.", 400);
    }

    const updateData: { role?: "LEARNER" | "ADMIN"; canAccessChat?: boolean } = {};
    if (parsed.data.role !== undefined) updateData.role = parsed.data.role;
    if (parsed.data.canAccessChat !== undefined) updateData.canAccessChat = parsed.data.canAccessChat;

    const updated = await prisma.user.update({
      where: { id: parsed.data.userId },
      data: updateData,
      select: { id: true, role: true, canAccessChat: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "ADMIN_ROLE_CHANGED",
        entityType: "User",
        entityId: updated.id,
        metadataJson: { role: updated.role },
      },
    });

    return jsonOk({ user: updated });
  } catch (err) {
    return serverError(err);
  }
}
