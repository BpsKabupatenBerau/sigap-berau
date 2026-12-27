import { prisma } from "@/lib/prisma";

const REQUIRED_EPSS_PERIODS = [
  {
    year: 2027,
    label: "EPSS 2027 — Penilaian Mandiri & Bukti Dukung",
    stage: "Tahap Persiapan & Unggah Bukti Dukung",
    status: "PERSIAPAN",
    startDate: new Date("2027-01-15T00:00:00Z"),
    endDate: new Date("2027-11-30T23:59:59Z"),
    isActive: false,
    description:
      "Periode Evaluasi Penyelenggaraan Statistik Sektoral (EPSS) Tahun 2027 Kabupaten Berau.",
  },
];

/**
 * Mengambil seluruh periode EPSS dari database dan memastikan periode wajib
 * (termasuk 2027) tersedia secara aditif tanpa mengubah atau menghapus data yang ada.
 */
export async function getEpssPeriodsWithDefaults() {
  const existing = await prisma.epssPeriod.findMany({
    orderBy: { year: "desc" },
  });

  const existingYears = new Set(existing.map((p) => p.year));
  const missing = REQUIRED_EPSS_PERIODS.filter(
    (p) => !existingYears.has(p.year)
  );

  if (missing.length > 0) {
    try {
      await prisma.epssPeriod.createMany({
        data: missing,
        skipDuplicates: true,
      });
      return prisma.epssPeriod.findMany({
        orderBy: { year: "desc" },
      });
    } catch {
      return [
        ...missing.map((m) => ({
          id: `period-${m.year}`,
          ...m,
          createdAt: new Date(),
        })),
        ...existing,
      ].sort((a, b) => b.year - a.year);
    }
  }

  return existing;
}

/**
 * Menentukan tahun periode default berdasarkan periode yang ditandai `isActive: true`.
 */
export function resolveDefaultEpssYear(
  periods: Array<{ year: number; isActive: boolean }>
): number {
  const active = periods.find((p) => p.isActive);
  if (active) return active.year;
  if (periods.length > 0) return periods[0].year;
  return 2026;
}
