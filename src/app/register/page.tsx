import { redirect } from "next/navigation";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRegistrationMode } from "@/lib/registration-settings";
import { RegisterClient } from "@/components/register-client";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const session = await getActiveSession();
  if (session) {
    redirect("/dashboard");
  }

  const [registrationMode, opds] = await Promise.all([
    getRegistrationMode(),
    prisma.opd.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, shortName: true },
    }),
  ]);

  return (
    <RegisterClient registrationMode={registrationMode} existingOpds={opds} />
  );
}
