import { cookies } from "next/headers";
import { LandingClient } from "@/components/landing-client";

export default async function LandingPage() {
  const cookieStore = await cookies();
  const initialLoggedIn =
    cookieStore.has("idkstock_logged_in") || cookieStore.has("idkstock_session");

  return <LandingClient initialLoggedIn={initialLoggedIn} />;
}
