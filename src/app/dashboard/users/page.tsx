import { redirect } from "next/navigation";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { getActiveSession, UserRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRegistrationMode } from "@/lib/registration-settings";
import { getEpssPeriodsWithDefaults } from "@/lib/epss-periods";
import { UsersClient } from "@/components/users-client";

export default async function UsersManagementPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getActiveSession();
  if (!session) {
    redirect("/login");
  }

  const resolvedSearchParams = await searchParams;
  const rawTab = resolvedSearchParams.tab;
  const initialTab =
    rawTab === "pending" || rawTab === "opds" || rawTab === "periods"
      ? rawTab
      : "users";

  // Only real Superadmin can access /dashboard/users
  if (session.realUser.role !== "SUPERADMIN") {
    return (
      <div className="mx-auto max-w-xl rounded-[12px] border border-rose-200 bg-white p-8 text-center shadow-sm dark:border-rose-900 dark:bg-slate-900">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-[20px] font-bold text-[#142b45] dark:text-white">
          Akses Ditolak — Khusus Superadmin
        </h1>
        <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">
          Halaman Manajemen Pengguna hanya dapat diakses oleh akun{" "}
          <strong>Superadmin BPS Kabupaten Berau</strong>.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/dashboard"
            className="inline-flex h-[42px] items-center gap-2 rounded-[8px] bg-[#10345b] px-4 text-[13px] font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Ringkasan</span>
          </Link>
        </div>
      </div>
    );
  }

  const [users, opds, registrationMode, periods, periodSubmissionCounts] =
    await Promise.all([
      prisma.user.findMany({
        include: { opd: true },
        orderBy: [{ createdAt: "desc" }, { name: "asc" }],
      }),
      prisma.opd.findMany({
        orderBy: { code: "asc" },
        select: {
          id: true,
          code: true,
          name: true,
          shortName: true,
          category: true,
          activity1Name: true,
          activity2Name: true,
          email: true,
          phone: true,
          address: true,
          _count: {
            select: {
              users: true,
              submissions: true,
              assessmentResponses: true,
            },
          },
        },
      }),
      getRegistrationMode(),
      getEpssPeriodsWithDefaults(),
      prisma.epssSubmission.groupBy({
        by: ["periodYear"],
        _count: { _all: true },
      }),
    ]);

  const submissionCountByYear = new Map<number, number>(
    periodSubmissionCounts.map((item) => [item.periodYear, item._count._all])
  );

  const serializedPeriods = periods.map((p) => ({
    id: p.id,
    year: p.year,
    label: p.label,
    stage: p.stage,
    status: p.status,
    isActive: p.isActive,
    startDate: p.startDate.toISOString(),
    endDate: p.endDate.toISOString(),
    description: p.description,
    submissionCount: submissionCountByYear.get(p.year) || 0,
  }));

  const serializedUsers = users.map((u) => {
    const ext = u as typeof u & {
      approvalStatus?: string;
      requestedOpdName?: string | null;
    };
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      nip: u.nip,
      role: u.role as UserRole,
      jabatan: u.jabatan,
      phone: u.phone,
      isActive: u.isActive,
      approvalStatus: ext.approvalStatus || "APPROVED",
      requestedOpdName: ext.requestedOpdName ?? null,
      createdAt: u.createdAt.toISOString(),
      opdId: u.opdId,
      opdName: u.opd?.name ?? null,
      opdShortName: u.opd?.shortName ?? null,
    };
  });

  return (
    <UsersClient
      users={serializedUsers}
      opds={opds}
      periods={serializedPeriods}
      initialTab={initialTab}
      initialRegistrationMode={registrationMode}
      realUserId={session.realUser.id}
      activeEffectiveUserId={session.effectiveUser.id}
      isImpersonating={session.isImpersonating}
    />
  );
}

