import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const SendMessageSchema = z.object({
  body: z.string().trim().min(1, "Message cannot be empty.").max(500, "Message is too long."),
});

function hasChatAccess(user: { role: string; canAccessChat: boolean }) {
  return user.role === "ADMIN" || Boolean(user.canAccessChat);
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in.", 401);
    if (!hasChatAccess(user)) {
      return jsonError("Chat (beta) is currently invite-only.", 403);
    }

    const messages = await prisma.globalChatMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
      },
    });

    return jsonOk({ messages: messages.reverse() });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in.", 401);
    if (!hasChatAccess(user)) {
      return jsonError("Chat (beta) is currently invite-only.", 403);
    }

    const json = await req.json();
    const parsed = SendMessageSchema.safeParse(json);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid message.", 400);
    }

    const message = await prisma.globalChatMessage.create({
      data: {
        userId: user.id,
        body: parsed.data.body,
      },
      include: {
        user: {
          select: { id: true, name: true, avatarUrl: true, role: true },
        },
      },
    });

    return jsonOk({ message });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in.", 401);
    if (!hasChatAccess(user)) {
      return jsonError("Chat (beta) is currently invite-only.", 403);
    }

    const id = req.nextUrl.searchParams.get("id");
    if (!id) return jsonError("Message id is required.", 400);

    const existing = await prisma.globalChatMessage.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!existing) return jsonError("Message not found.", 404);

    if (existing.userId !== user.id && user.role !== "ADMIN") {
      return jsonError("You can only delete your own messages.", 403);
    }

    await prisma.globalChatMessage.delete({ where: { id } });
    return jsonOk({ deletedId: id });
  } catch (err) {
    return serverError(err);
  }
}
