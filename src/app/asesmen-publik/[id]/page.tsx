import Link from "next/link";
import { Lock, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth";
import { ensureDefaultAssessmentsSeeded } from "@/lib/asesmen-presets";
import { AssessmentStandaloneForm } from "@/components/assessment-standalone-form";
import type { SerializedAssessment } from "@/components/asesmen-client";

export default async function PublicAsesmenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  await ensureDefaultAssessmentsSeeded();

  const [session, opds, rawAssessment] = await Promise.all([
    getActiveSession(),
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
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-6 dark:bg-slate-950">
        <div className="max-w-md rounded-[12px] border border-[#e1e8f0] bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-[20px] font-bold text-[#142b45] dark:text-white">
            Kuesioner Tidak Ditemukan
          </h1>
          <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">
            Paket kuesioner assessment yang Anda tuju tidak tersedia atau telah
            dihapus.
          </p>
          <Link
            href="/asesmen-publik"
            className="mt-5 inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#10345b] px-4 text-[13px] font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Daftar Kuesioner</span>
          </Link>
        </div>
      </div>
    );
  }

  const isPembinaOrAdmin =
    session?.effectiveUser.role === "PEMBINA_SEKTORAL" ||
    session?.effectiveUser.role === "SUPERADMIN";

  if (!rawAssessment.isPublic && !isPembinaOrAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] p-6 dark:bg-slate-950">
        <div className="max-w-md rounded-[12px] border border-amber-200 bg-white p-8 text-center shadow-sm dark:border-amber-900 dark:bg-slate-900">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-[20px] font-bold text-[#142b45] dark:text-white">
            Kuesioner Tidak Dibuka untuk Umum
          </h1>
          <p className="mt-2 text-[13px] text-slate-600 dark:text-slate-400">
            Kuesioner ini saat ini disembunyikan dari halaman publik (khusus
            pengguna yang login ke portal SIGAP BERAU).
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link
              href="/asesmen-publik"
              className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-4 text-[13px] font-semibold text-[#142b45]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Daftar Kuesioner Umum</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex h-[40px] items-center rounded-[8px] bg-[#10345b] px-4 text-[13px] font-semibold text-white"
            >
              Masuk ke Portal
            </Link>
          </div>
        </div>
      </div>
    );
  }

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

  const initialOpdId = rawAssessment.targetOpdId || opds[0]?.id || "";

  return (
    <AssessmentStandaloneForm
      mode="fill"
      isPublicRoute={true}
      assessment={serialized}
      opds={opds}
      initialOpdId={initialOpdId}
      canSelectOpd={!rawAssessment.targetOpdId}
      backHref="/asesmen-publik"
      backLabel="Daftar Kuesioner"
    />
  );
}
