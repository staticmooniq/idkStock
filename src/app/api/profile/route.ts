import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const UpdateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(50).optional(),
  avatarUrl: z
    .string()
    .max(300_000, "Profile picture is too large.")
    .refine(
      (val) => val.startsWith("data:image/"),
      "Invalid image format."
    )
    .nullable()
    .optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to update your profile.", 401);
    }

    const body = await req.json();
    const parsed = UpdateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Invalid profile data.", 400);
    }

    const data: { name?: string; avatarUrl?: string | null } = {};
    if (parsed.data.name !== undefined) data.name = parsed.data.name;
    if (parsed.data.avatarUrl !== undefined) data.avatarUrl = parsed.data.avatarUrl;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { id: true, name: true, avatarUrl: true },
    });

    return jsonOk({ user: updated });
  } catch (err) {
    return serverError(err);
  }
}
