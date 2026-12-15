import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ensureDefaultAssessmentsSeeded } from "@/lib/asesmen-presets";
import { AssessmentStandaloneForm } from "@/components/assessment-standalone-form";
import type { SerializedAssessment } from "@/components/asesmen-client";

export default async function DashboardAsesmenDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string; opdId?: string }>;
}) {
  const session = await getActiveSession();
  if (!session) {
    redirect("/login");
  }

  const { id } = await params;
  const resolvedSearch = await searchParams;
  const { effectiveUser } = session;

  await ensureDefaultAssessmentsSeeded();

  const [opds, rawAssessment] = await Promise.all([
    prisma.opd.findMany({
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true, shortName: true },
    }),
    prisma.assessment.findUnique({
      where: { id },
      include: {
        targetOpd: true,
        createdBy: true,
        questions: { orderBy: { order: "asc" } },
        responses: {
          where:
            effectiveUser.role === "OPERATOR_OPD" && effectiveUser.opdId
              ? { opdId: effectiveUser.opdId }
              : undefined,
          include: {
            opd: true,
            submittedBy: true,
            reviewedBy: true,
            answers: true,
          },
        },
      },
    }),
  ]);

  if (!rawAssessment) {
    return (
      <div className="mx-auto max-w-md rounded-[12px] border border-[#e1e8f0] bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-[20px] font-bold text-[#142b45] dark:text-white">
          Kuesioner Tidak Ditemukan
        </h1>
        <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">
          Paket kuesioner assessment yang Anda cari tidak tersedia.
        </p>
        <Link
          href="/dashboard/asesmen"
          className="mt-5 inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#10345b] px-4 text-[13px] font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Daftar Asesmen</span>
        </Link>
      </div>
    );
  }

  const canManage =
    effectiveUser.role === "PEMBINA_SEKTORAL" ||
    effectiveUser.role === "SUPERADMIN";

  const requestedMode =
    resolvedSearch.mode === "review" && canManage ? "review" : "fill";

  // Kunci OPD ketat untuk OPERATOR_OPD
  const resolvedOpdId =
    effectiveUser.role === "OPERATOR_OPD" && effectiveUser.opdId
      ? effectiveUser.opdId
      : resolvedSearch.opdId ||
        rawAssessment.targetOpdId ||
        effectiveUser.opdId ||
        opds[0]?.id ||
        "";

  const serialized: SerializedAssessment = {
    id: rawAssessment.id,
    title: rawAssessment.title,
    description: rawAssessment.description,
    category: rawAssessment.category,
    periodYear: rawAssessment.periodYear,
    status: rawAssessment.status,
    isPublic: rawAssessment.isPublic,
    dueDate: rawAssessment.dueDate.toISOString(),
    targetOpdId: rawAssessment.targetOpdId,
    targetOpdName: rawAssessment.targetOpd?.name || null,
    targetOpdShortName: rawAssessment.targetOpd?.shortName || null,
    createdByName:
      rawAssessment.createdBy?.name ||
      "Tim Pembina Statistik Sektoral BPS Kab. Berau",
    createdAt: rawAssessment.createdAt.toISOString(),
    questions: rawAssessment.questions.map((q) => ({
      id: q.id,
      order: q.order,
      domainCode: q.domainCode,
      indicatorRef: q.indicatorRef,
      questionText: q.questionText,
      helpText: q.helpText,
      questionType: q.questionType as
        | "SCALE_0_3"
        | "NUMBER"
        | "SCALE_1_5"
        | "YES_NO"
        | "TEXT",
      weight: q.weight,
    })),
    responses: rawAssessment.responses.map((r) => ({
      id: r.id,
      assessmentId: r.assessmentId,
      opdId: r.opdId,
      opdName: r.opd.name,
      opdShortName: r.opd.shortName,
      status: r.status,
      readinessScore: r.readinessScore,
      readinessPct: r.readinessPct,
      summaryNotes: r.summaryNotes,
      pembinaFeedback: r.pembinaFeedback,
      submittedByName: r.submittedBy?.name || r.respondentName || null,
      reviewedByName: r.reviewedBy?.name || null,
      submittedAt: r.submittedAt?.toISOString() || null,
      reviewedAt: r.reviewedAt?.toISOString() || null,
      answers: r.answers.map((ans) => ({
        id: ans.id,
        questionId: ans.questionId,
        scaleValue: ans.scaleValue,
        yesNoValue: ans.yesNoValue,
        textAnswer: ans.textAnswer,
      })),
    })),
  };

  return (
    <div className="-mx-4 -my-6 sm:-mx-8 sm:-my-8">
      <AssessmentStandaloneForm
        mode={requestedMode}
        isPublicRoute={false}
        assessment={serialized}
        opds={opds}
        initialOpdId={resolvedOpdId}
        canSelectOpd={
          requestedMode === "fill" &&
          (effectiveUser.role === "SUPERADMIN" ||
            effectiveUser.role === "WALIDATA") &&
          !rawAssessment.targetOpdId
        }
        backHref="/dashboard/asesmen"
        backLabel="Daftar Asesmen"
        currentUserInfo={{
          name: effectiveUser.name,
          email: effectiveUser.email,
          jabatan: effectiveUser.jabatan || "",
          phone: effectiveUser.phone || "",
        }}
      />
    </div>
  );
}
