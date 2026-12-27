import { prisma } from "@/lib/prisma";
import {
  OpdProgressSummary,
  SerializedDomain,
  SerializedIndicatorExample,
} from "@/components/epss-workspace-client";
import {
  calculateWeightedIps,
  ScoreableSubmission,
} from "@/lib/epss-scoring";
import {
  getEpssPeriodsWithDefaults,
  resolveDefaultEpssYear,
} from "@/lib/epss-periods";

export async function loadEpssWorkspaceData({
  requestedOpdId,
  defaultOpdId,
  periodYear,
}: {
  requestedOpdId?: string;
  defaultOpdId?: string | null;
  periodYear?: number;
}) {
  const periods = await getEpssPeriodsWithDefaults();
  const resolvedYear =
    typeof periodYear === "number" && Number.isInteger(periodYear)
      ? periodYear
      : resolveDefaultEpssYear(periods);

  const [opds, rawDomains, allPeriodSubmissions] = await Promise.all([
    prisma.opd.findMany({ orderBy: { code: "asc" } }),
    prisma.epssDomain.findMany({
      orderBy: { code: "asc" },
      include: {
        aspects: {
          orderBy: { code: "asc" },
          include: {
            indicators: {
              orderBy: { code: "asc" },
            },
          },
        },
      },
    }),
    prisma.epssSubmission.findMany({
      where: { periodYear: resolvedYear },
      include: {
        indicator: true,
        documents: {
          include: {
            uploadedBy: { select: { name: true, role: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        comments: {
          include: { author: true },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
  ]);

  // Muat contoh file per indikator secara aman (fallback kosong jika tabel aditif belum di-push)
  const examplesByIndicator = new Map<string, SerializedIndicatorExample[]>();
  try {
    const rawExamples = await prisma.epssIndicatorExample.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        uploadedBy: { select: { name: true, role: true } },
      },
    });
    for (const ex of rawExamples) {
      const list = examplesByIndicator.get(ex.indicatorId) || [];
      list.push({
        id: ex.id,
        indicatorId: ex.indicatorId,
        title: ex.title,
        fileName: ex.fileName,
        originalName: ex.originalName,
        filePath: ex.filePath,
        mimeType: ex.mimeType,
        fileSize: ex.fileSize,
        description: ex.description,
        uploadedByName: ex.uploadedBy?.name || "Pembina BPS",
        createdAt: ex.createdAt.toISOString(),
      });
      examplesByIndicator.set(ex.indicatorId, list);
    }
  } catch {
    // Fallback aman bila tabel EpssIndicatorExample belum ada di database
  }

  const allIndicators = rawDomains.flatMap((d) =>
    d.aspects.flatMap((a) =>
      a.indicators.map((ind) => ({
        id: ind.id,
        totalWeight: ind.totalWeight,
      }))
    )
  );
  const totalIndicatorsCount = allIndicators.length;

  const allOpdSummaries: OpdProgressSummary[] = opds.map((opd) => {
    const subs = allPeriodSubmissions.filter((s) => s.opdId === opd.id);
    const filledCount = subs.filter((s) => s.status !== "BELUM_DIISI").length;
    const verifiedCount = subs.filter(
      (s) => s.status === "TERVERIFIKASI"
    ).length;
    const waitingCount = subs.filter(
      (s) => s.status === "MENUNGGU_PERIKSA"
    ).length;
    const revisionCount = subs.filter((s) => s.status === "REVISI").length;
    const documentCount = subs.reduce((acc, s) => acc + s.documents.length, 0);
    const completionPct =
      totalIndicatorsCount > 0
        ? Math.round((filledCount / totalIndicatorsCount) * 100)
        : 0;

    const subMap = new Map<string, ScoreableSubmission>(
      subs.map((s) => [
        s.indicatorId,
        {
          maturityScore: s.maturityScore,
          selfScore: s.selfScore,
          status: s.status,
          documentsCount: s.documents.length,
        },
      ])
    );
    const { estimatedIps, predicate } = calculateWeightedIps(
      allIndicators,
      subMap
    );

    return {
      id: opd.id,
      code: opd.code,
      name: opd.name,
      shortName: opd.shortName,
      category: opd.category,
      activity1Name: opd.activity1Name,
      activity2Name: opd.activity2Name,
      filledCount,
      verifiedCount,
      waitingCount,
      revisionCount,
      documentCount,
      completionPct,
      estimatedIps,
      ipsPredicate: predicate.label,
    };
  });

  const selectedOpd =
    allOpdSummaries.find((o) => o.id === requestedOpdId) ||
    allOpdSummaries.find((o) => o.id === defaultOpdId) ||
    allOpdSummaries[0];

  const opdSubmissionsMap = new Map(
    allPeriodSubmissions
      .filter((s) => s.opdId === selectedOpd.id)
      .map((s) => [s.indicatorId, s])
  );

  const serializedDomains: SerializedDomain[] = rawDomains.map((dom) => ({
    id: dom.id,
    code: dom.code,
    name: dom.name,
    weight: dom.weight,
    description: dom.description,
    aspects: dom.aspects.map((asp) => ({
      id: asp.id,
      code: asp.code,
      name: asp.name,
      weight: asp.weight,
      indicators: asp.indicators.map((ind) => {
        const sub = opdSubmissionsMap.get(ind.id);
        return {
          id: ind.id,
          code: ind.code,
          name: ind.name,
          weight: ind.weight,
          totalWeight: ind.totalWeight,
          level1Criteria: ind.level1Criteria,
          level2Criteria: ind.level2Criteria,
          level3Criteria: ind.level3Criteria,
          level4Criteria: ind.level4Criteria,
          level5Criteria: ind.level5Criteria,
          notes: ind.notes,
          examples: examplesByIndicator.get(ind.id) || [],
          submission: sub
            ? {
                id: sub.id,
                selfScore: sub.selfScore,
                maturityScore: sub.maturityScore,
                targetLevel: sub.targetLevel,
                narrative: sub.narrative,
                pageReference: sub.pageReference,
                status: sub.status,
                reviewerNotes: sub.reviewerNotes,
                reviewedAt: sub.reviewedAt?.toISOString() ?? null,
                documents: sub.documents.map((d) => ({
                  id: d.id,
                  fileName: d.fileName,
                  originalName: d.originalName,
                  filePath: d.filePath,
                  mimeType: d.mimeType,
                  fileSize: d.fileSize,
                  targetLevel: d.targetLevel,
                  pageNumber: d.pageNumber,
                  description: d.description,
                  uploadedByName: d.uploadedBy?.name || null,
                  uploadedByRole: d.uploadedBy?.role || null,
                  createdAt: d.createdAt.toISOString(),
                })),
                comments: sub.comments.map((c) => ({
                  id: c.id,
                  authorName: c.author.name,
                  authorRole: c.author.role,
                  scoreGiven: c.scoreGiven,
                  statusAction: c.statusAction,
                  comment: c.comment,
                  createdAt: c.createdAt.toISOString(),
                })),
              }
            : null,
        };
      }),
    })),
  }));

  return {
    selectedYear: resolvedYear,
    periods: periods.map((p) => ({
      year: p.year,
      label: p.label,
      status: p.status,
      isActive: p.isActive,
    })),
    selectedOpd,
    allOpdSummaries,
    domains: serializedDomains,
  };
}

