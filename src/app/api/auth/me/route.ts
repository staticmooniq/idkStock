import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserUnlocks } from "@/lib/auth/unlocks";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("You were signed out for your safety. Sign back in to continue.", 401);
    }

    const [defaultPortfolio, unlocks, unreadCount] = await Promise.all([
      prisma.portfolio.findFirst({
        where: { userId: user.id, isDefault: true },
      }),
      getUserUnlocks(user.id),
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),
    ]);

    return jsonOk({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl ?? null,
        role: user.role,
        canAccessChat: Boolean(user.canAccessChat || user.role === "ADMIN"),
        unlocks,
        unreadNotificationsCount: unreadCount,
        profile: user.profile
          ? {
              skillLevel: user.profile.skillLevel,
              preferredCurrency: user.profile.preferredCurrency,
              theme: user.profile.theme,
              afterHoursPractice: user.profile.afterHoursPractice,
              onboardingCompleted: user.profile.onboardingCompleted,
              tourCompleted: user.profile.tourCompleted,
              xp: user.profile.xp,
              currentStreak: user.profile.currentStreak,
              recommendedCourseIds: user.profile.recommendedCourseIds,
              isPublicProfile: user.profile.isPublicProfile,
              collegeOrGroup: user.profile.collegeOrGroup,
              bio: user.profile.bio,
              goals: user.profile.goals,
              riskComfort: user.profile.riskComfort,
              weeklyTimeMinutes: user.profile.weeklyTimeMinutes,
            }
          : null,
        defaultPortfolioId: defaultPortfolio?.id ?? null,
      },
      googleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    });
  } catch (err) {
    return serverError(err);
  }
}
