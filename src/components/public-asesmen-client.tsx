"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Clock,
  Globe,
  CheckCircle2,
  AlertCircle,
  Send,
  X,
  ArrowLeft,
  Search,
  BookOpen,
  FileDown,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatDateId } from "@/lib/utils";
import {
  OpdSimple,
  SerializedAssessment,
} from "@/components/asesmen-client";
import {
  ARAH_PEMBINAAN_RECOMMENDATIONS,
  encodeSummaryWithIdentity,
  getChoiceLabelFromAnswer,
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

export function PublicAsesmenClient({
  opds,
  assessments,
  initialSelectedId,
}: {
  opds: OpdSimple[];
  assessments: SerializedAssessment[];
  initialSelectedId?: string;
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showPedomanModal, setShowPedomanModal] = React.useState(false);
  const [fillingAssessment, setFillingAssessment] =
    React.useState<SerializedAssessment | null>(() => {
      if (initialSelectedId) {
        return assessments.find((a) => a.id === initialSelectedId) || null;
      }
      return null;
    });

  // Bagian B: Identitas OPD dan Responden
  const [selectedOpdId, setSelectedOpdId] = React.useState<string>(
    opds[0]?.id || ""
  );
  const [identityState, setIdentityState] =
    React.useState<RespondentIdentityData>({
      unitKerja: "",
      namaResponden: "",
      jabatan: "",
      kontakEmail: "",
      tanggalPengisian: new Date().toISOString().slice(0, 10),
      catatanUmum: "",
    });

  const [answerState, setAnswerState] = React.useState<AnswerDraftMap>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [fillError, setFillError] = React.useState<string | null>(null);
  const [fillSuccess, setFillSuccess] = React.useState<string | null>(null);

  const initQuestionsForAssessment = React.useCallback(
    (assessment: SerializedAssessment, opdIdToLoad: string) => {
      const existingResp = assessment.responses.find(
        (r) => r.opdId === opdIdToLoad
      );
      const initialMap: AnswerDraftMap = {};

      for (const q of assessment.questions) {
        const prevAns = existingResp?.answers.find(
          (a) => a.questionId === q.id
        );
        const chosenLabel = getChoiceLabelFromAnswer(q, prevAns);
        initialMap[q.id] = {
          scaleValue:
            q.questionType === "NUMBER"
              ? prevAns?.scaleValue ?? 0
              : prevAns?.scaleValue ?? null,
          yesNoValue: chosenLabel,
          textAnswer: prevAns?.textAnswer || "",
        };
      }
      setAnswerState(initialMap);

      const parsed = parseIdentityFromSummary(existingResp?.summaryNotes);
      setIdentityState({
        unitKerja: parsed.unitKerja || "",
        namaResponden: parsed.namaResponden || "",
        jabatan: parsed.jabatan || "",
        kontakEmail: parsed.kontakEmail || "",
        tanggalPengisian:
          parsed.tanggalPengisian || new Date().toISOString().slice(0, 10),
        catatanUmum: parsed.catatanUmum || "",
      });
    },
    []
  );

  React.useEffect(() => {
    if (fillingAssessment) {
      const defaultOpd =
        fillingAssessment.targetOpdId || selectedOpdId || opds[0]?.id || "";
      setSelectedOpdId(defaultOpd);
      initQuestionsForAssessment(fillingAssessment, defaultOpd);
    }
  }, [fillingAssessment, initQuestionsForAssessment, opds, selectedOpdId]);

  function openPublicModal(assessment: SerializedAssessment) {
    const defaultOpd =
      assessment.targetOpdId || selectedOpdId || opds[0]?.id || "";
    setSelectedOpdId(defaultOpd);
    initQuestionsForAssessment(assessment, defaultOpd);
    setFillError(null);
    setFillSuccess(null);
    setFillingAssessment(assessment);
  }

  async function handleSubmitPublic(e: React.FormEvent) {
    e.preventDefault();
    if (!fillingAssessment) return;

    if (!selectedOpdId) {
      setFillError("Silakan pilih Nama OPD Anda pada Bagian B.");
      return;
    }

    if (!identityState.namaResponden.trim()) {
      setFillError(
        "Silakan isi Nama Responden pada Bagian B (Identitas OPD dan Responden)."
      );
      return;
    }

    setSubmitting(true);
    setFillError(null);
    setFillSuccess(null);

    try {
      const answersPayload = fillingAssessment.questions.map((q) => {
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
          assessmentId: fillingAssessment.id,
          opdId: selectedOpdId,
          submitMode: "DIKIRIM",
          summaryNotes: encodeSummaryWithIdentity(identityState),
          answers: answersPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFillError(data.error || "Gagal mengirim jawaban kuesioner.");
        setSubmitting(false);
        return;
      }

      setFillSuccess(
        data.message ||
          "Jawaban kuesioner berhasil dikirim ke Tim Pembina BPS Kabupaten Berau."
      );
      router.refresh();
    } catch {
      setFillError("Terjadi gangguan jaringan saat mengirim kuesioner.");
    } finally {
      setSubmitting(false);
    }
  }

  const filtered = assessments.filter((a) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#142b45] dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar Publik */}
      <header className="sticky top-0 z-30 border-b border-[#e1e8f0] bg-white px-4 py-3.5 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/logo-sigap.jpeg"
              alt="Logo SIGAP BERAU"
              width={44}
              height={44}
              className="h-11 w-11 rounded-[10px] object-contain bg-white border border-[#e1e8f0]"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[16px] font-extrabold tracking-tight text-[#10345b] dark:text-white">
                  SIGAP <span className="text-[#087f80]">BERAU</span>
                </span>
                <Badge variant="teal" className="text-[10px]">
                  Kuesioner Umum (Tanpa Login)
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Badan Pusat Statistik Kabupaten Berau · Satu Data Indonesia
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={OFFICIAL_KUESIONER_PDF_URL}
              download="Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[12px] font-semibold text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileDown className="h-3.5 w-3.5 text-[#1557b0]" />
              <span>Unduh PDF</span>
            </a>
            <button
              type="button"
              onClick={() => setShowPedomanModal(true)}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[12px] font-semibold text-[#087f80] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Pedoman Skala 0–3</span>
            </button>
            <ThemeToggle />
            <Link
              href="/login"
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3.5 text-[12px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Halaman Login Portal</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1160px] px-4 py-8 sm:px-8 space-y-6">
        {/* Hero Banner */}
        <div className="rounded-[12px] bg-[#10345b] p-6 text-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-2xl space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#90dfd7]">
                <Globe className="h-3.5 w-3.5" />
                <span>
                  KUESIONER ASSESSMENT PEMAHAMAN DAN KESIAPAN OPD · TAHUN 2026
                </span>
              </div>
              <h1 className="text-[22px] font-bold text-white sm:text-[26px]">
                Kuesioner Assessment Kesiapan Statistik Sektoral
              </h1>
              <p className="text-[13px] leading-relaxed text-[#acc5df]">
                Instrumen ini digunakan BPS Kabupaten Berau untuk memetakan
                kondisi aktual OPD, mengenali kebutuhan pembinaan, dan menyusun
                tindak lanjut peningkatan kualitas Statistik Sektoral. Pilih
                kartu di bawah ini untuk mengisi kuesioner tanpa perlu login.
              </p>
            </div>

            <div className="rounded-[10px] border border-white/15 bg-white/10 px-4 py-3 text-center">
              <p className="text-[11px] font-semibold text-[#90dfd7]">
                KUESIONER TERBUKA
              </p>
              <p className="mt-0.5 text-[26px] font-extrabold text-white">
                {assessments.length} Paket
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#e1e8f0] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul atau kategori kuesioner assessment..."
              className="h-[38px] w-full rounded-[8px] border border-[#e1e8f0] bg-[#f8fafc] pl-9 pr-3 text-[13px] focus:border-[#1557b0] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <span className="text-[12px] text-slate-500">
            Menampilkan <strong>{filtered.length}</strong> paket kuesioner umum
          </span>
        </div>

        {/* Assessment Cards Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-[12px] border border-[#e1e8f0] bg-white p-5 shadow-xs transition hover:border-[#1557b0]/50 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant="success"
                        className="inline-flex items-center gap-1"
                      >
                        <Globe className="h-3 w-3" />
                        <span>Umum (Tanpa Login)</span>
                      </Badge>
                      <Badge variant="outline">{item.category}</Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12px] text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-[#087f80]" />
                      <span>Batas: {formatDateId(item.dueDate)}</span>
                    </span>
                  </div>

                  <h2 className="mt-3 text-[17px] font-bold text-[#142b45] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="mt-1 line-clamp-2 text-[13px] text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
                    <span className="font-semibold text-[#10345b] dark:text-blue-300">
                      {item.questions.length} Butir Pertanyaan
                    </span>
                    <span>·</span>
                    <span>
                      Sasaran:{" "}
                      <strong>
                        {item.targetOpdShortName || "Seluruh OPD Kab. Berau"}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#e1e8f0] pt-3.5 dark:border-slate-800">
                  <span className="text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                    ✓ Format Kuesioner Resmi BPS Kab. Berau
                  </span>
                  <button
                    type="button"
                    onClick={() => openPublicModal(item)}
                    className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-4 text-[12px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    <span>Isi Kuesioner</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#e1e8f0] bg-white p-10 text-center text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Belum ada paket kuesioner berstatus Umum yang dibuka saat ini.
          </div>
        )}
      </main>

      {/* POP-UP MODAL PENGERJAAN KUESIONER UMUM (Format PDF SIGAP BERAU) */}
      {fillingAssessment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-6 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-[#f4f7fb] shadow-2xl dark:border-slate-800 dark:bg-slate-950">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] bg-[#10345b] px-6 py-4 text-white">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="teal">
                    SIGAP BERAU | BPS KABUPATEN BERAU
                  </Badge>
                  <span className="text-[11px] text-[#90dfd7]">
                    {fillingAssessment.questions.length} Pertanyaan
                  </span>
                </div>
                <h3 className="mt-1 text-[17px] font-bold text-white sm:text-[18px]">
                  {fillingAssessment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFillingAssessment(null)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitPublic}
              className="flex flex-1 flex-col overflow-hidden"
            >
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                {fillError && (
                  <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-800">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{fillError}</span>
                  </div>
                )}

                {fillSuccess && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-[13px] text-emerald-900">
                    <div className="flex items-center gap-2 font-bold text-[14px]">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      <span>{fillSuccess}</span>
                    </div>
                  </div>
                )}

                <AssessmentKuesionerForm
                  mode="fill"
                  questions={fillingAssessment.questions}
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
                  canSelectOpd={!fillingAssessment.targetOpdId}
                  onSelectOpd={(nextOpdId) => {
                    setSelectedOpdId(nextOpdId);
                    initQuestionsForAssessment(fillingAssessment, nextOpdId);
                  }}
                  identity={identityState}
                  onChangeIdentity={(patch) =>
                    setIdentityState((prev) => ({ ...prev, ...patch }))
                  }
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e1e8f0] bg-white px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setFillingAssessment(null)}
                  className="h-[40px] rounded-[8px] border border-[#e1e8f0] bg-white px-4 text-[13px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                >
                  Tutup
                </button>

                <button
                  type="submit"
                  disabled={submitting}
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
            </form>
          </div>
        </div>
      )}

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
                <p className="mt-1 text-[12px] text-slate-600 dark:text-slate-400">
                  Rumus:{" "}
                  <strong>
                    Nilai Kesiapan = (Total Skor Diperoleh ÷ Total Skor Maksimal)
                    × 100
                  </strong>
                  . Nomor 5, 6, 7, dan 11 tidak diberi skor.
                </p>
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
