import { redirect } from "next/navigation";
import { getActiveSession } from "@/lib/auth";
import { getRegistrationMode } from "@/lib/registration-settings";
import { LoginClient } from "@/components/login-client";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getActiveSession();
  if (session) {
    redirect("/dashboard");
  }

  const registrationMode = await getRegistrationMode();

  return <LoginClient registrationOpen={registrationMode !== "CLOSED"} />;
}
