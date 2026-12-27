export interface ScoreableSubmission {
  maturityScore?: number | null;
  selfScore?: number | null;
  status?: string | null;
  documentsCount: number;
}

export interface WeightableIndicator {
  id: string;
  totalWeight: number;
}

export interface IpsPredicateInfo {
  label: "Kurang" | "Cukup" | "Baik" | "Sangat Baik" | "Memuaskan";
  textClass: string;
}

/**
 * Predikat resmi Indeks Pembangunan Statistik (IPS) berdasarkan Peraturan BPS tentang EPSS:
 * - 4,20 – 5,00 : Memuaskan
 * - 3,50 – 4,19 : Sangat Baik
 * - 2,60 – 3,49 : Baik
 * - 1,80 – 2,59 : Cukup
 * - 1,00 – 1,79 : Kurang
 */
export function getIpsPredicate(ipsValue: number): IpsPredicateInfo {
  if (ipsValue >= 4.2) {
    return {
      label: "Memuaskan",
      textClass: "text-emerald-700 dark:text-emerald-400",
    };
  }
  if (ipsValue >= 3.5) {
    return {
      label: "Sangat Baik",
      textClass: "text-[#087f80] dark:text-teal-400",
    };
  }
  if (ipsValue >= 2.6) {
    return {
      label: "Baik",
      textClass: "text-[#1557b0] dark:text-blue-400",
    };
  }
  if (ipsValue >= 1.8) {
    return {
      label: "Cukup",
      textClass: "text-amber-600 dark:text-amber-400",
    };
  }
  return {
    label: "Kurang",
    textClass: "text-rose-600 dark:text-rose-400",
  };
}

/**
 * Skor efektif per indikator:
 * 1. Jika Pembina BPS telah menetapkan skor kematangan (`maturityScore`), gunakan nilai tersebut.
 * 2. Jika belum dinilai BPS namun bukti dukung telah diunggah (`documentsCount > 0`) beserta
 *    klaim mandiri (`selfScore`), gunakan `selfScore`.
 * 3. Jika bukti dukung belum ada, bernilai 0.
 */
export function getEffectiveIndicatorScore(
  sub: ScoreableSubmission | null | undefined
): number {
  if (!sub) return 0;
  if (typeof sub.maturityScore === "number" && sub.maturityScore >= 1) {
    return Math.min(5, Math.max(1, sub.maturityScore));
  }
  if (
    sub.documentsCount > 0 &&
    typeof sub.selfScore === "number" &&
    sub.selfScore >= 1
  ) {
    return Math.min(5, Math.max(1, sub.selfScore));
  }
  return 0;
}

/**
 * Skor mandiri berbasis bukti dukung terunggah (bernilai 0 jika belum ada berkas).
 */
export function getSelfEvidenceScore(
  sub: ScoreableSubmission | null | undefined
): number {
  if (!sub) return 0;
  if (
    sub.documentsCount > 0 &&
    typeof sub.selfScore === "number" &&
    sub.selfScore >= 1
  ) {
    return Math.min(5, Math.max(1, sub.selfScore));
  }
  return 0;
}

/**
 * Skor resmi BPS per indikator (bernilai 0 jika belum dinilai BPS).
 */
export function getBpsIndicatorScore(
  sub: ScoreableSubmission | null | undefined
): number {
  if (!sub) return 0;
  if (typeof sub.maturityScore === "number" && sub.maturityScore >= 1) {
    return Math.min(5, Math.max(1, sub.maturityScore));
  }
  return 0;
}

/**
 * Hitung Estimasi IPS berbobot menggunakan pembagi bobot penuh seluruh indikator EPSS (100%),
 * BUKAN hanya jumlah/bobot indikator yang sudah diunggah. Indikator tanpa bukti bernilai 0.
 */
export function calculateWeightedIps(
  allIndicators: WeightableIndicator[],
  submissionsByIndicatorId: Map<string, ScoreableSubmission>
): {
  ipsValue: number;
  estimatedIps: string;
  predicate: IpsPredicateInfo;
} {
  const totalWeight = allIndicators.reduce(
    (acc, ind) => acc + ind.totalWeight,
    0
  );

  if (totalWeight <= 0) {
    return {
      ipsValue: 0,
      estimatedIps: "0,00",
      predicate: getIpsPredicate(0),
    };
  }

  let weightedSum = 0;
  for (const ind of allIndicators) {
    const sub = submissionsByIndicatorId.get(ind.id);
    const score = getEffectiveIndicatorScore(sub);
    weightedSum += score * ind.totalWeight;
  }

  const ipsValue = weightedSum / totalWeight;
  return {
    ipsValue,
    estimatedIps: ipsValue.toFixed(2).replace(".", ","),
    predicate: getIpsPredicate(ipsValue),
  };
}

/**
 * Hitung indeks berbobot tingkat Domain atau Aspek terhadap seluruh indikator
 * di dalam Domain/Aspek tersebut (pembagi = total bobot penuh kelompok).
 */
export function calculateWeightedGroupIndex(
  indicators: Array<{
    totalWeight: number;
    score: number;
  }>,
  decimals = 2
): string {
  const totalWeight = indicators.reduce((acc, i) => acc + i.totalWeight, 0);
  if (totalWeight <= 0) {
    return (0).toFixed(decimals).replace(".", ",");
  }
  const weightedSum = indicators.reduce(
    (acc, i) => acc + i.score * i.totalWeight,
    0
  );
  return (weightedSum / totalWeight).toFixed(decimals).replace(".", ",");
}
