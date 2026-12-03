"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  FileDown,
  Globe,
  Save,
  Send,
  Wand2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatDateId } from "@/lib/utils";
import {
  ARAH_PEMBINAAN_RECOMMENDATIONS,
  encodeSummaryWithIdentity,
  getChoiceLabelFromAnswer,
  getReadinessCategory,
  getSuggestedScoreForChoice,
  OFFICIAL_KUESIONER_PDF_URL,
  parseIdentityFromSummary,
  READINESS_CATEGORIES,
  RespondentIdentityData,
  SCALE_0_3_DEFINITIONS,
} from "@/lib/asesmen-presets";
import {
  AnswerDraftMap,
  AssessmentKuesionerForm,
} from "@/components/assessment-kuesioner-form";
import type {
  OpdSimple,
  SerializedAssessment,
} from "@/components/asesmen-client";

interface AssessmentStandaloneFormProps {
  mode: "fill" | "review";
  isPublicRoute: boolean;
  assessment: SerializedAssessment;
  opds: OpdSimple[];
  initialOpdId: string;
  canSelectOpd: boolean;
  backHref: string;
  backLabel: string;
  currentUserInfo?: {
    name: string;
    email: string;
    jabatan: string;
    phone: string;
  };
}

export function AssessmentStandaloneForm({
  mode,
  isPublicRoute,
  assessment,
  opds,
  initialOpdId,
  canSelectOpd,
  backHref,
  backLabel,
  currentUserInfo,
}: AssessmentStandaloneFormProps) {
  const router = useRouter();
  const [selectedOpdId, setSelectedOpdId] = React.useState<string>(
    initialOpdId || opds[0]?.id || ""
  );
  const [showPedomanModal, setShowPedomanModal] = React.useState(false);

  const buildInitialAnswers = React.useCallback(
    (targetOpdId: string): AnswerDraftMap => {
      const existingResp = assessment.responses.find(
        (r) => r.opdId === targetOpdId
      );
      const map: AnswerDraftMap = {};
      for (const q of assessment.questions) {
        const prevAns = existingResp?.answers.find(
          (a) => a.questionId === q.id
        );
        const chosenLabel = getChoiceLabelFromAnswer(q, prevAns);
        map[q.id] = {
          scaleValue:
            q.questionType === "NUMBER"
              ? prevAns?.scaleValue ?? 0
              : prevAns?.scaleValue ?? null,
          yesNoValue: chosenLabel,
          textAnswer: prevAns?.textAnswer || "",
        };
      }
      return map;
    },
    [assessment]
  );

  const buildInitialIdentity = React.useCallback(
    (targetOpdId: string): RespondentIdentityData => {
      const existingResp = assessment.responses.find(
        (r) => r.opdId === targetOpdId
      );
      const parsed = parseIdentityFromSummary(existingResp?.summaryNotes);
      return {
        unitKerja: parsed.unitKerja || "",
        namaResponden:
          parsed.namaResponden || currentUserInfo?.name || "",
        jabatan: parsed.jabatan || currentUserInfo?.jabatan || "",
        kontakEmail:
          parsed.kontakEmail ||
          currentUserInfo?.phone ||
          currentUserInfo?.email ||
          "",
        tanggalPengisian:
          parsed.tanggalPengisian || new Date().toISOString().slice(0, 10),
        catatanUmum: parsed.catatanUmum || "",
      };
    },
    [assessment, currentUserInfo]
  );

  const buildInitialAssessorScores = React.useCallback(
    (targetOpdId: string): Record<string, number | null> => {
      const existingResp = assessment.responses.find(
        (r) => r.opdId === targetOpdId
      );
      const scores: Record<string, number | null> = {};
      for (const q of assessment.questions) {
        if (q.questionType === "NUMBER" || q.questionType === "TEXT") continue;
        const ans = existingResp?.answers.find((a) => a.questionId === q.id);
        scores[q.id] =
          ans?.scaleValue !== undefined && ans?.scaleValue !== null
            ? ans.scaleValue
            : null;
      }
      return scores;
    },
    [assessment]
  );

  const [answerState, setAnswerState] = React.useState<AnswerDraftMap>(() =>
    buildInitialAnswers(initialOpdId || opds[0]?.id || "")
  );
  const [identityState, setIdentityState] =
    React.useState<RespondentIdentityData>(() =>
      buildInitialIdentity(initialOpdId || opds[0]?.id || "")
    );
  const [assessorScores, setAssessorScores] = React.useState<
    Record<string, number | null>
  >(() => buildInitialAssessorScores(initialOpdId || opds[0]?.id || ""));

  const activeResponse = React.useMemo(
    () => assessment.responses.find((r) => r.opdId === selectedOpdId) || null,
    [assessment.responses, selectedOpdId]
  );

  const [pembinaFeedbackInput, setPembinaFeedbackInput] = React.useState(
    () => activeResponse?.pembinaFeedback || ""
  );

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [successMsg, setSuccessMsg] = React.useState<string | null>(null);

  function handleSwitchOpd(nextOpdId: string) {
    setSelectedOpdId(nextOpdId);
    setAnswerState(buildInitialAnswers(nextOpdId));
    setIdentityState(buildInitialIdentity(nextOpdId));
    setAssessorScores(buildInitialAssessorScores(nextOpdId));
    const resp = assessment.responses.find((r) => r.opdId === nextOpdId);
    setPembinaFeedbackInput(resp?.pembinaFeedback || "");
    setErrorMsg(null);
    setSuccessMsg(null);
  }

  // Hitung live score untuk mode Review (Petugas Penilai BPS)
  const liveReviewStats = React.useMemo(() => {
    let obtained = 0;
    let maxScore = 0;
    let scoredCount = 0;
    let totalScoredQ = 0;

    for (const q of assessment.questions) {
      if (q.questionType === "NUMBER" || q.questionType === "TEXT") continue;
      totalScoredQ += 1;
      const maxPerQ = q.questionType === "SCALE_1_5" ? 5 : 3;
      maxScore += maxPerQ;
      const sc = assessorScores[q.id];
      if (sc !== null && sc !== undefined) {
        obtained += sc;
        scoredCount += 1;
      }
    }

    const pct = maxScore > 0 ? Math.round((obtained / maxScore) * 100) : 0;
    return { obtained, maxScore, scoredCount, totalScoredQ, pct };
  }, [assessment.questions, assessorScores]);

  function handleAutoSuggestScores() {
    const next: Record<string, number | null> = {};
    for (const q of assessment.questions) {
      if (q.questionType === "NUMBER" || q.questionType === "TEXT") continue;
      const ans = activeResponse?.answers.find((a) => a.questionId === q.id);
      const chosenLabel = getChoiceLabelFromAnswer(q, ans);
      const suggested = getSuggestedScoreForChoice(q, chosenLabel);
      next[q.id] = suggested !== null ? suggested : 0;
    }
    setAssessorScores(next);
  }

  async function handleSaveOrSubmitFill(submitMode: "DRAF" | "DIKIRIM") {
    if (!selectedOpdId) {
      setErrorMsg("Silakan pilih Nama OPD pada Bagian B.");
      return;
    }
    if (submitMode === "DIKIRIM" && !identityState.namaResponden.trim()) {
      setErrorMsg(
        "Silakan isi Nama Responden pada Bagian B (Identitas OPD dan Responden)."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const answersPayload = assessment.questions.map((q) => {
        const current = answerState[q.id];
        return {
          questionId: q.id,
          scaleValue: current?.scaleValue ?? null,
          yesNoValue: current?.yesNoValue ?? null,
          textAnswer: current?.textAnswer ?? "",
        };
      });

      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_RESPONSE",
          assessmentId: assessment.id,
          opdId: selectedOpdId,
          submitMode,
          summaryNotes: encodeSummaryWithIdentity(identityState),
          answers: answersPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan jawaban kuesioner.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setSuccessMsg(
        data.message ||
          "Jawaban kuesioner berhasil dikirim ke Pembina BPS Kabupaten Berau."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi peladen. Periksa koneksi Anda.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeResponse) {
      setErrorMsg("OPD ini belum mengirimkan jawaban kuesioner.");
      return;
    }

    const catInfo = getReadinessCategory(liveReviewStats.pct);
    const feedbackToSave =
      pembinaFeedbackInput.trim() ||
      `Kategori Kesiapan ${activeResponse.opdShortName}: ${catInfo.category.toUpperCase()} (${
        liveReviewStats.pct
      }%). Arahan Pembinaan: ${catInfo.arahanPembinaan}`;

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const scoresPayload = Object.entries(assessorScores).map(
        ([questionId, scaleValue]) => ({
          questionId,
          scaleValue,
        })
      );

      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REVIEW_RESPONSE",
          responseId: activeResponse.id,
          assessorScores: scoresPayload,
          pembinaFeedback: feedbackToSave,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal menyimpan penilaian skor.");
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      setSuccessMsg(
        data.message || "Skor penilai dan arahan pembinaan berhasil disimpan."
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      router.refresh();
    } catch {
      setErrorMsg("Gagal menghubungi peladen saat menyimpan penilaian.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeOpdObj = opds.find((o) => o.id === selectedOpdId) || null;
  const catInfo = getReadinessCategory(liveReviewStats.pct);

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#142b45] dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar Halaman Penuh (Tab Baru) */}
      <header className="sticky top-0 z-30 border-b border-[#e1e8f0] bg-white px-4 py-3 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/logo-sigap.jpeg"
              alt="Logo SIGAP BERAU"
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-[9px] border border-[#e1e8f0] bg-white object-contain"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[15px] font-extrabold tracking-tight text-[#10345b] dark:text-white">
                  SIGAP <span className="text-[#087f80]">BERAU</span>
                </span>
                <Badge variant={mode === "review" ? "default" : "teal"} className="text-[10px]">
                  {mode === "review"
                    ? "Penilaian Skor BPS (0–3)"
                    : isPublicRoute
                    ? "Kuesioner Umum (Tanpa Login)"
                    : "Formulir Kuesioner OPD"}
                </Badge>
              </div>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                BPS Kabupaten Berau · Tahun {assessment.periodYear}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={OFFICIAL_KUESIONER_PDF_URL}
              download="Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf"
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[12px] font-semibold text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileDown className="h-3.5 w-3.5 text-[#1557b0]" />
              <span className="hidden sm:inline">Unduh PDF</span>
            </a>

            <button
              type="button"
              onClick={() => setShowPedomanModal(true)}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[12px] font-semibold text-[#087f80] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pedoman Skala 0–3</span>
            </button>

            <ThemeToggle />

            <Link
              href={backHref}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[12px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Lembar Dokumen Kuesioner Penuh */}
      <main className="mx-auto max-w-[960px] px-4 py-6 sm:px-8 sm:py-8 space-y-5">
        {/* Kop Kuesioner (Mengikuti Halaman 1-2 PDF) */}
        <div className="overflow-hidden rounded-[12px] border border-[#cbd8ea] bg-[#10345b] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#90dfd7]">
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5" />
              <span>SIGAP BERAU | BPS KABUPATEN BERAU</span>
            </span>
            <span>
              {assessment.questions.length} Pertanyaan · Batas:{" "}
              {formatDateId(assessment.dueDate)}
            </span>
          </div>
          <h1 className="mt-2 text-[20px] font-bold leading-snug text-white sm:text-[24px]">
            {assessment.title}
          </h1>
          <p className="mt-1.5 text-[13px] leading-relaxed text-[#acc5df]">
            {assessment.description}
          </p>
        </div>

        {/* Status Alert Error / Success */}
        {errorMsg && (
          <div className="flex items-center gap-2 rounded-[10px] border border-rose-200 bg-rose-50 p-3.5 text-[13px] font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-[10px] border border-emerald-200 bg-emerald-50 p-4 text-[13px] font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Umpan Balik Pembina BPS bila sudah dinilai (Mode Fill) */}
        {mode === "fill" && activeResponse?.pembinaFeedback && (
          <div className="rounded-[10px] border border-teal-200 bg-teal-50/90 p-4 text-[13px] text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
            <p className="font-bold">
              Arahan & Hasil Penilaian Petugas Penilai BPS Kabupaten Berau:
            </p>
            <p className="mt-1 whitespace-pre-line leading-relaxed">
              {activeResponse.pembinaFeedback}
            </p>
          </div>
        )}

        {/* Panel Kalkulasi Skor Live (Khusus Mode Review Petugas Penilai BPS) */}
        {mode === "review" && (
          <div className="rounded-[12px] border border-[#cbd8ea] bg-white p-4 shadow-2xs dark:border-slate-700 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Kalkulasi Skor Penilai BPS (Bagian F) —{" "}
                  {activeOpdObj?.shortName || "OPD"}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2.5">
                  <span className="text-[20px] font-extrabold text-[#10345b] dark:text-white">
                    {liveReviewStats.obtained} / {liveReviewStats.maxScore} Poin
                    →{" "}
                    <span className="text-[#087f80] dark:text-teal-400">
                      {liveReviewStats.pct}%
                    </span>
                  </span>
                  <Badge variant={catInfo.badgeVariant}>
                    {catInfo.category}
                  </Badge>
                  <span className="text-[11.5px] text-slate-500">
                    ({liveReviewStats.scoredCount}/
                    {liveReviewStats.totalScoredQ} butir sudah diberi skor)
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAutoSuggestScores}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#087f80] bg-teal-50 px-3 text-[12px] font-semibold text-[#087f80] hover:bg-teal-100 dark:border-teal-700 dark:bg-teal-950/50 dark:text-teal-300"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Isi Skor Awal Sesuai Pilihan OPD</span>
              </button>
            </div>
            <p className="mt-2 border-t border-[#e5edf7] pt-2 text-[12px] text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <strong>Arahan Pembinaan Kategori {catInfo.category}:</strong>{" "}
              {catInfo.arahanPembinaan}
            </p>
          </div>
        )}

        {/* Form Kuesioner Resmi (Bagian A, B, C, D) */}
        <AssessmentKuesionerForm
          mode={mode}
          questions={assessment.questions}
          answers={answerState}
          onChangeAnswer={(questionId, patch) =>
            setAnswerState((prev) => ({
              ...prev,
              [questionId]: {
                ...(prev[questionId] || {
                  scaleValue: null,
                  yesNoValue: null,
                  textAnswer: "",
                }),
                ...patch,
              },
            }))
          }
          opds={opds}
          selectedOpdId={selectedOpdId}
          opdNameFixed={activeOpdObj?.name}
          canSelectOpd={mode === "fill" && canSelectOpd}
          onSelectOpd={handleSwitchOpd}
          identity={identityState}
          onChangeIdentity={(patch) =>
            setIdentityState((prev) => ({ ...prev, ...patch }))
          }
          assessorScores={mode === "review" ? assessorScores : undefined}
          onChangeAssessorScore={
            mode === "review"
              ? (questionId, sc) =>
                  setAssessorScores((prev) => ({
                    ...prev,
                    [questionId]: sc,
                  }))
              : undefined
          }
        />

        {/* Bagian G & Form Simpan Skor Penilai (Mode Review) */}
        {mode === "review" ? (
          <div className="rounded-[12px] border border-[#cbd8ea] bg-white p-5 space-y-4 shadow-xs dark:border-slate-700 dark:bg-slate-900">
            <div className="rounded-lg border border-[#d0e2ff] bg-[#ebf3ff]/40 p-3.5 dark:border-blue-900 dark:bg-blue-950/30">
              <p className="text-[12px] font-bold text-[#10345b] dark:text-blue-300">
                Sisipkan Bentuk Pembinaan yang Disarankan (Bagian G Instrumen):
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ARAH_PEMBINAAN_RECOMMENDATIONS.map((rec, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setPembinaFeedbackInput((prev) =>
                        prev.includes(rec.rekomendasi)
                          ? prev
                          : `${prev ? `${prev}\n• ` : "• "}[${rec.temuan}] ${
                              rec.rekomendasi
                            }`
                      )
                    }
                    className="rounded-md border border-[#e1e8f0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#142b45] hover:border-[#1557b0] hover:text-[#1557b0] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    + {rec.temuan}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-[13px] font-bold text-[#142b45] dark:text-white">
                  Arahan Pembinaan & Tindak Lanjut Pembina Sektoral BPS
                </label>
                <textarea
                  rows={4}
                  required
                  value={pembinaFeedbackInput}
                  onChange={(e) => setPembinaFeedbackInput(e.target.value)}
                  placeholder="Tuliskan arahan pembinaan berdasarkan hasil telaah jawaban, bukti dukung, dan kategori kesiapan OPD..."
                  className="mt-1.5 w-full rounded-[8px] border border-[#cbd8ea] p-3 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <Link
                  href={backHref}
                  className="inline-flex h-[42px] items-center rounded-[8px] border border-[#e1e8f0] bg-white px-4 text-[13px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  Kembali ke Daftar
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-[42px] items-center gap-2 rounded-[8px] bg-[#087f80] px-6 text-[13px] font-semibold text-white hover:bg-[#066667] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span>
                    {submitting
                      ? "Menyimpan Skor & Arahan..."
                      : "Simpan Skor (0–3) & Arahan Pembinaan"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Sticky Footer Action Bar untuk Mode Pengisian Responden */
          <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#cbd8ea] bg-white/95 p-4 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
            <Link
              href={backHref}
              className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-4 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{backLabel}</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isPublicRoute && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleSaveOrSubmitFill("DRAF")}
                  className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[#10345b] bg-white px-4 text-[13px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-blue-400 dark:bg-slate-800 dark:text-blue-300"
                >
                  <Save className="h-4 w-4" />
                  <span>Simpan Draf</span>
                </button>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSaveOrSubmitFill("DIKIRIM")}
                className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] bg-[#087f80] px-5 text-[13px] font-semibold text-white hover:bg-[#066667] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Mengirim Kuesioner..."
                    : "Kirim Jawaban Kuesioner ke BPS"}
                </span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Modal Pedoman Skala Penilaian (0-3), Kategori Kesiapan & Arah Pembinaan */}
      {showPedomanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] bg-[#10345b] px-6 py-4 text-white">
              <div>
                <Badge variant="teal">
                  Pedoman Resmi Assessment BPS Kabupaten Berau Tahun 2026
                </Badge>
                <h3 className="mt-1 text-[18px] font-bold text-white">
                  Skala Penilaian Petugas (0–3), Kategori Kesiapan & Arah
                  Pembinaan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPedomanModal(false)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-[13px]">
              <div>
                <h4 className="font-bold text-[#142b45] dark:text-white">
                  E. Skala Penilaian (Diisi Petugas Penilai BPS)
                </h4>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((sc) => {
                    const def = SCALE_0_3_DEFINITIONS[sc];
                    return (
                      <div
                        key={sc}
                        className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <p className="font-bold text-[#10345b] dark:text-blue-300">
                          {def.title}
                        </p>
                        <p className="mt-1 text-[12px] text-slate-600 dark:text-slate-300">
                          {def.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#142b45] dark:text-white">
                  F. Penghitungan Nilai & Kategori Kesiapan OPD
                </h4>
                <div className="mt-2.5 overflow-x-auto rounded-lg border border-[#e1e8f0] dark:border-slate-800">
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[#e1e8f0] bg-[#f8fafc] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                        <th className="px-3 py-2">Rentang Nilai</th>
                        <th className="px-3 py-2">Kategori</th>
                        <th className="px-3 py-2">Arahan Pembinaan BPS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
                      {READINESS_CATEGORIES.map((cat) => (
                        <tr key={cat.category}>
                          <td className="px-3 py-2 font-bold">
                            {cat.minPct}–{cat.maxPct}
                          </td>
                          <td className="px-3 py-2">
                            <Badge variant={cat.badgeVariant}>
                              {cat.category}
                            </Badge>
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                            {cat.arahanPembinaan}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#142b45] dark:text-white">
                  G. Arah Pembinaan Berdasarkan Temuan Assessment
                </h4>
                <div className="mt-2 overflow-x-auto rounded-lg border border-[#e1e8f0] dark:border-slate-800">
                  <table className="w-full text-left text-[12px]">
                    <thead>
                      <tr className="border-b border-[#e1e8f0] bg-[#f8fafc] font-bold text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
                        <th className="px-3 py-2">Temuan Assessment</th>
                        <th className="px-3 py-2">
                          Bentuk Pembinaan yang Disarankan
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
                      {ARAH_PEMBINAAN_RECOMMENDATIONS.map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-semibold text-[#142b45] dark:text-white">
                            {item.temuan}
                          </td>
                          <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                            {item.rekomendasi}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#e1e8f0] bg-[#f8fafc] px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setShowPedomanModal(false)}
                className="h-[38px] rounded-[8px] bg-[#10345b] px-5 text-[12px] font-semibold text-white hover:bg-[#142b45]"
              >
                Tutup Pedoman
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
