import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { formatDateId } from "@/lib/utils";
import {
  calculateWeightedIps,
  ScoreableSubmission,
} from "@/lib/epss-scoring";
import {
  getEpssPeriodsWithDefaults,
  resolveDefaultEpssYear,
} from "@/lib/epss-periods";
import { redirect } from "next/navigation";

export default async function DashboardOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const session = await getActiveSession();
  if (!session) {
    redirect("/login");
  }

  const resolvedParams = await searchParams;
  const { effectiveUser } = session;

  const periods = await getEpssPeriodsWithDefaults();
  const parsedParamYear = resolvedParams.year
    ? Number(resolvedParams.year)
    : Number.NaN;
  const selectedYear = Number.isInteger(parsedParamYear)
    ? parsedParamYear
    : resolveDefaultEpssYear(periods);

  const [opds, allIndicators, submissions, schedules] = await Promise.all([
    prisma.opd.findMany({ orderBy: { code: "asc" } }),
    prisma.epssIndicator.findMany({
      select: { id: true, totalWeight: true },
    }),
    prisma.epssSubmission.findMany({
      where: { periodYear: selectedYear },
      include: {
        indicator: true,
        documents: true,
      },
    }),
    prisma.coachingSchedule.findMany({
      orderBy: { date: "asc" },
      include: { opd: true },
    }),
  ]);

  const totalIndicators = allIndicators.length;

  const totalOpds = opds.length;
  const activeSchedulesCount = schedules.filter(
    (s) => s.status === "TERJADWAL" || s.status === "BERLANGSUNG"
  ).length;

  const relevantSubmissions =
    effectiveUser.role === "OPERATOR_OPD" && effectiveUser.opdId
      ? submissions.filter((s) => s.opdId === effectiveUser.opdId)
      : submissions;

  const expectedTotalSubmissions =
    effectiveUser.role === "OPERATOR_OPD" && effectiveUser.opdId
      ? totalIndicators
      : totalOpds * totalIndicators;

  const filledCount = relevantSubmissions.filter(
    (s) => s.status !== "BELUM_DIISI"
  ).length;
  const verifiedCount = relevantSubmissions.filter(
    (s) => s.status === "TERVERIFIKASI"
  ).length;
  const waitingReviewCount = relevantSubmissions.filter(
    (s) => s.status === "MENUNGGU_PERIKSA"
  ).length;

  const completionPercentage =
    expectedTotalSubmissions > 0
      ? Math.round((filledCount / expectedTotalSubmissions) * 100)
      : 0;

  const visibleOpds =
    effectiveUser.role === "OPERATOR_OPD" && effectiveUser.opdId
      ? opds.filter((o) => o.id === effectiveUser.opdId)
      : opds;

  const opdProgressList = visibleOpds.map((opd) => {
    const opdSubs = submissions.filter((s) => s.opdId === opd.id);
    const filled = opdSubs.filter((s) => s.status !== "BELUM_DIISI").length;
    const verified = opdSubs.filter((s) => s.status === "TERVERIFIKASI").length;
    const waiting = opdSubs.filter((s) => s.status === "MENUNGGU_PERIKSA").length;
    const revision = opdSubs.filter((s) => s.status === "REVISI").length;
    const docCount = opdSubs.reduce((acc, s) => acc + s.documents.length, 0);
    const pct =
      totalIndicators > 0 ? Math.round((filled / totalIndicators) * 100) : 0;

    const subMap = new Map<string, ScoreableSubmission>(
      opdSubs.map((sub) => [
        sub.indicatorId,
        {
          maturityScore: sub.maturityScore,
          selfScore: sub.selfScore,
          status: sub.status,
          documentsCount: sub.documents.length,
        },
      ])
    );
    const { estimatedIps, predicate } = calculateWeightedIps(
      allIndicators,
      subMap
    );

    return {
      ...opd,
      filled,
      verified,
      waiting,
      revision,
      docCount,
      pct,
      estimatedIps,
      ipsPredicate: predicate.label,
      ipsPredicateClass: predicate.textClass,
    };
  });

  const upcomingSchedules = schedules.slice(0, 5);

  return (
    <div className="mx-auto max-w-[1160px] space-y-6">
      {/* Header 1 Baris */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[20px] font-semibold tracking-tight text-[#142b45] dark:text-white">
          Beranda
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {periods.map((p) => (
              <Link
                key={p.year}
                href={`/dashboard?year=${p.year}`}
                title={p.isActive ? `Periode Aktif · ${p.label}` : p.label}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12.5px] font-medium transition ${
                  p.year === selectedYear
                    ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                    : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {p.isActive && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      p.year === selectedYear
                        ? "bg-emerald-300"
                        : "bg-emerald-500"
                    }`}
                  />
                )}
                <span>{p.year}</span>
              </Link>
            ))}
          </div>

          {session.realUser.role === "SUPERADMIN" && (
            <Link
              href="/dashboard/users?tab=periods"
              className="inline-flex h-[32px] items-center rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-[#142b45] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Atur Periode
            </Link>
          )}
        </div>
      </div>

      {/* Ringkasan Metrik Ringkas */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            OPD Binaan
          </p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            {totalOpds}
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Kelengkapan {selectedYear}
            </span>
            <span className="text-slate-400">
              {filledCount}/{expectedTotalSubmissions}
            </span>
          </div>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            {completionPercentage}%
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              Terverifikasi
            </span>
            {waitingReviewCount > 0 && (
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {waitingReviewCount} antre
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            {verifiedCount}
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
            Agenda Aktif
          </p>
          <p className="mt-1.5 text-[24px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            {activeSchedulesCount}
          </p>
        </div>
      </div>

      {/* Tabel Progres EPSS Perangkat Daerah */}
      <section className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-[15px] font-semibold text-[#142b45] dark:text-white">
            Progres EPSS {selectedYear}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                <th className="px-5 py-2.5">Perangkat Daerah</th>
                <th className="hidden px-4 py-2.5 lg:table-cell">Lokus</th>
                <th className="px-4 py-2.5">Kelengkapan</th>
                <th className="px-4 py-2.5">Verifikasi</th>
                <th className="px-4 py-2.5">IPS</th>
                <th className="px-5 py-2.5 text-right">
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {opdProgressList.map((opd) => (
                <tr
                  key={opd.id}
                  className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-[#142b45] dark:text-white">
                      {opd.name}
                    </p>
                    <p className="text-[11.5px] text-slate-400">
                      {opd.shortName} · {opd.docCount} berkas
                    </p>
                  </td>
                  <td className="hidden max-w-[260px] px-4 py-3.5 text-[12px] text-slate-500 lg:table-cell dark:text-slate-400">
                    <p className="truncate">{opd.activity1Name}</p>
                    <p className="truncate text-slate-400">{opd.activity2Name}</p>
                  </td>
                  <td className="w-[180px] px-4 py-3.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-semibold text-[#142b45] dark:text-white">
                        {opd.pct}%
                      </span>
                      <span className="text-slate-400">{opd.filled}/38</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar
                        percentage={opd.pct}
                        colorClass={
                          opd.pct >= 75
                            ? "bg-[#087f80]"
                            : opd.pct >= 40
                            ? "bg-[#1557b0]"
                            : "bg-amber-500"
                        }
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="success">{opd.verified} selesai</Badge>
                      {opd.waiting > 0 && (
                        <Badge variant="warning">{opd.waiting} antre</Badge>
                      )}
                      {opd.revision > 0 && (
                        <Badge variant="destructive">
                          {opd.revision} revisi
                        </Badge>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span className="font-semibold text-[#10345b] dark:text-blue-300">
                      {opd.estimatedIps}
                    </span>
                    <span
                      className={`ml-1.5 text-[11px] font-medium ${opd.ipsPredicateClass}`}
                    >
                      {opd.ipsPredicate}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right">
                    <Link
                      href={
                        effectiveUser.role === "OPERATOR_OPD"
                          ? `/dashboard/epss?year=${selectedYear}`
                          : `/dashboard/epss?opdId=${opd.id}&year=${selectedYear}`
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[12px] font-medium text-[#142b45] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <span>
                        {effectiveUser.role === "OPERATOR_OPD"
                          ? "Buka"
                          : effectiveUser.role === "WALIDATA"
                          ? "Isi Bukti"
                          : "Periksa"}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Agenda Pembinaan Terdekat */}
      <section className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 className="text-[15px] font-semibold text-[#142b45] dark:text-white">
            Agenda Terdekat
          </h2>
          <Link
            href="/dashboard/pembinaan"
            className="text-[12.5px] font-medium text-[#1557b0] hover:underline dark:text-blue-400"
          >
            Semua jadwal
          </Link>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {upcomingSchedules.map((sch) => (
            <div
              key={sch.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-[#142b45] dark:text-white">
                  {sch.title}
                </p>
                <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">
                  {formatDateId(sch.date)} · {sch.startTime}–{sch.endTime} ·{" "}
                  {sch.opd?.shortName || "Seluruh OPD"} · {sch.location}
                </p>
              </div>
              <Badge
                variant={sch.status === "SELESAI" ? "success" : "secondary"}
              >
                {sch.status === "SELESAI" ? "Selesai" : "Terjadwal"}
              </Badge>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
