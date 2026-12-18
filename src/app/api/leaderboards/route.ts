import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const scope = (req.nextUrl.searchParams.get("scope") ?? "GLOBAL").toUpperCase();
    const groupFilter = req.nextUrl.searchParams.get("group")?.trim();

    let followingIds: string[] = [];
    if (user && scope === "FRIENDS") {
      const follows = await prisma.follow.findMany({
        where: { followerId: user.id },
        select: { followingId: true },
      });
      followingIds = [user.id, ...follows.map((f) => f.followingId)];
    }

    const users = await prisma.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          { profile: { isPublicProfile: true } },
          ...(user ? [{ id: user.id }] : []),
        ],
        ...(scope === "FRIENDS" && user ? { id: { in: followingIds } } : {}),
        ...(scope === "GROUP" && groupFilter
          ? { profile: { collegeOrGroup: { contains: groupFilter, mode: "insensitive" } } }
          : {}),
      },
      select: {
        id: true,
        name: true,
        profile: {
          select: {
            xp: true,
            currentStreak: true,
            collegeOrGroup: true,
            isPublicProfile: true,
          },
        },
        leaderboardEntries: {
          where: { periodKey: "current" },
          take: 1,
        },
        portfolios: {
          where: { isDefault: true },
          select: { cashBalanceMinor: true },
          take: 1,
        },
      },
      take: 50,
    });

    const entries = users
      .map((u) => {
        const snap = u.leaderboardEntries[0];
        const cashMinor = u.portfolios[0]?.cashBalanceMinor ?? BigInt(100000000);
        const cash = Number(cashMinor) / 100;
        return {
          userId: u.id,
          name: u.name,
          collegeOrGroup: snap?.groupName ?? u.profile?.collegeOrGroup ?? null,
          isPublicProfile: u.profile?.isPublicProfile ?? false,
          xp: u.profile?.xp ?? 0,
          streak: u.profile?.currentStreak ?? 0,
          cash,
          riskAdjustedScore: snap ? Number(snap.riskAdjustedScore) : 0,
          totalReturnPercent: snap ? Number(snap.totalReturnPercent) : 0,
          maxDrawdownPercent: snap ? Number(snap.maxDrawdownPercent) : 0,
        };
      })
      .filter(
        (e) =>
          e.xp > 0 ||
          e.streak > 0 ||
          e.totalReturnPercent !== 0 ||
          e.riskAdjustedScore !== 0 ||
          Math.abs(e.cash - 1_000_000) > 1
      )
      .sort((a, b) => b.riskAdjustedScore - a.riskAdjustedScore || b.xp - a.xp)
      .map((e, idx) => ({ ...e, rank: idx + 1 }));

    return jsonOk({ scope, entries });
  } catch (err) {
    return serverError(err);
  }
}
