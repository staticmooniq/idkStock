import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const origin = req.nextUrl.origin;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(new URL("/auth/login?error=google_not_configured", req.url));
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get("idkstock_oauth_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/auth/login?error=google_state_mismatch", req.url));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${origin}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(new URL("/auth/login?error=google_token_failed", req.url));
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(new URL("/auth/login?error=google_token_missing", req.url));
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userRes.ok) {
      return NextResponse.redirect(new URL("/auth/login?error=google_userinfo_failed", req.url));
    }

    const googleUser = (await userRes.json()) as {
      id: string;
      email: string;
      name?: string;
      picture?: string;
    };

    if (!googleUser.email) {
      return NextResponse.redirect(new URL("/auth/login?error=google_no_email", req.url));
    }

    const email = googleUser.email.toLowerCase();
    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.id }, { email }],
        deletedAt: null,
      },
      include: { profile: true },
    });

    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      user = await prisma.user.create({
        data: {
          email,
          googleId: googleUser.id,
          name: googleUser.name?.trim() || email.split("@")[0] || "Learner",
          avatarUrl: googleUser.picture ?? null,
          emailVerifiedAt: new Date(),
          profile: {
            create: {
              preferredCurrency: "INR",
            },
          },
        },
        include: { profile: true },
      });
    } else if (!user.googleId || (!user.avatarUrl && googleUser.picture)) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? googleUser.id,
          avatarUrl: user.avatarUrl ?? googleUser.picture ?? null,
        },
        include: { profile: true },
      });
    }

    await createSession(user.id, req);

    const dest =
      isNewUser || !user.profile?.onboardingCompleted ? "/onboarding" : "/dashboard";
    const res = NextResponse.redirect(new URL(dest, req.url));
    res.cookies.delete("idkstock_oauth_state");
    return res;
  } catch {
    return NextResponse.redirect(new URL("/auth/login?error=google_failed", req.url));
  }
}
