"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ClipboardList,
  Plus,
  Clock,
  Sparkles,
  MessageSquare,
  Download,
  Lock,
  Unlock,
  Trash2,
  X,
  Award,
  Search,
  Globe,
  Link2,
  BookOpen,
  FileDown,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { UserRole } from "@/lib/roles";
import { formatDateId } from "@/lib/utils";
import {
  ASSESSMENT_PRESET_TEMPLATES,
  AssessmentQuestionType,
  ARAH_PEMBINAAN_RECOMMENDATIONS,
  getReadinessCategory,
  OFFICIAL_30_INSTRUMEN_QUESTIONS,
  OFFICIAL_KUESIONER_PDF_URL,
  parseIdentityFromSummary,
  PresetQuestionItem,
  READINESS_CATEGORIES,
  SCALE_0_3_DEFINITIONS,
  SEVEN_ASPECT_SECTIONS,
} from "@/lib/asesmen-presets";

export interface SerializedAssessmentQuestion {
  id: string;
  order: number;
  domainCode: string;
  indicatorRef: string | null;
  questionText: string;
  helpText: string | null;
  questionType: AssessmentQuestionType;
  weight: number;
}

export interface SerializedAssessmentAnswer {
  id: string;
  questionId: string;
  scaleValue: number | null;
  yesNoValue: string | null;
  textAnswer: string | null;
}

export interface SerializedAssessmentResponse {
  id: string;
  assessmentId: string;
  opdId: string;
  opdName: string;
  opdShortName: string;
  status: string; // DRAF | DIKIRIM | DIREVIU
  readinessScore: number | null;
  readinessPct: number | null;
  summaryNotes: string | null;
  pembinaFeedback: string | null;
  submittedByName: string | null;
  reviewedByName: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  answers: SerializedAssessmentAnswer[];
}

export interface SerializedAssessment {
  id: string;
  title: string;
  description: string;
  category: string;
  periodYear: number;
  status: string; // AKTIF | DITUTUP
  isPublic?: boolean;
  dueDate: string;
  targetOpdId: string | null;
  targetOpdName: string | null;
  targetOpdShortName: string | null;
  createdByName: string;
  createdAt: string;
  questions: SerializedAssessmentQuestion[];
  responses: SerializedAssessmentResponse[];
}

export interface OpdSimple {
  id: string;
  code: string;
  name: string;
  shortName: string;
}

export function AsesmenClient({
  effectiveRole,
  userOpd,
  opds,
  assessments,
}: {
  effectiveRole: UserRole;
  userOpd: OpdSimple | null;
  currentUserInfo?: {
    name: string;
    email: string;
    jabatan: string;
    phone: string;
  };
  opds: OpdSimple[];
  assessments: SerializedAssessment[];
}) {
  const router = useRouter();
  const canManage =
    effectiveRole === "PEMBINA_SEKTORAL" || effectiveRole === "SUPERADMIN";

  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [showPedomanModal, setShowPedomanModal] = React.useState(false);

  // Filter state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  // Daftar Respons OPD untuk Pembina / Superadmin
  const [managingAssessment, setManagingAssessment] =
    React.useState<SerializedAssessment | null>(null);

  // Optimistic toggle state untuk visibilitas halaman asesmen tanpa login
  const [localPublicMap, setLocalPublicMap] = React.useState<
    Record<string, boolean>
  >({});
  const [togglingPublicId, setTogglingPublicId] = React.useState<string | null>(
    null
  );

  // Create Assessment Builder State (Pembina / Superadmin)
  const [newTitle, setNewTitle] = React.useState(
    ASSESSMENT_PRESET_TEMPLATES[0].name
  );
  const [newCategory, setNewCategory] = React.useState(
    ASSESSMENT_PRESET_TEMPLATES[0].category
  );
  const [newDescription, setNewDescription] = React.useState(
    ASSESSMENT_PRESET_TEMPLATES[0].description
  );
  const [newDueDate, setNewDueDate] = React.useState("2026-12-20");
  const [newTargetOpdId, setNewTargetOpdId] = React.useState("ALL");
  const [newIsPublic, setNewIsPublic] = React.useState(true);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [builderQuestions, setBuilderQuestions] = React.useState<
    PresetQuestionItem[]
  >(ASSESSMENT_PRESET_TEMPLATES[0].questions);
  const [creatingAssessment, setCreatingAssessment] = React.useState(false);
  const [createError, setCreateError] = React.useState<string | null>(null);

  function applyPresetTemplate(presetId: string) {
    const found = ASSESSMENT_PRESET_TEMPLATES.find((p) => p.id === presetId);
    if (!found) return;
    setNewTitle(found.name);
    setNewCategory(found.category);
    setNewDescription(found.description);
    setBuilderQuestions(
      found.questions.map((q, idx) => ({ ...q, order: idx + 1 }))
    );
  }

  function addCustomQuestion() {
    setBuilderQuestions((prev) => [
      ...prev,
      {
        order: prev.length + 1,
        domainCode: SEVEN_ASPECT_SECTIONS[0],
        indicatorRef: `Aspek I.${prev.length + 1}`,
        questionText: "",
        helpText: "Belum ada / Sebagian / Sudah lengkap",
        questionType: "SCALE_0_3",
        weight: 1.0,
      },
    ]);
  }

  function removeQuestion(index: number) {
    if (builderQuestions.length <= 1) return;
    setBuilderQuestions((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((q, idx) => ({ ...q, order: idx + 1 }))
    );
  }

  async function handleCreateAssessment(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);

    const validQuestions = builderQuestions.filter(
      (q) => q.questionText.trim().length > 0
    );
    if (validQuestions.length === 0) {
      setCreateError("Mohon isi minimal 1 teks pertanyaan kuesioner.");
      return;
    }

    setCreatingAssessment(true);
    try {
      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_ASSESSMENT",
          title: newTitle,
          description: newDescription,
          category: newCategory,
          periodYear: 2026,
          dueDate: newDueDate,
          targetOpdId: newTargetOpdId,
          isPublic: newIsPublic,
          questions: validQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data.error || "Gagal menerbitkan kuesioner.");
        setCreatingAssessment(false);
        return;
      }

      setShowCreateModal(false);
      router.refresh();
    } catch {
      setCreateError("Terjadi gangguan jaringan saat menyimpan kuesioner.");
    } finally {
      setCreatingAssessment(false);
    }
  }

  async function handleToggleStatus(assessment: SerializedAssessment) {
    const nextStatus = assessment.status === "AKTIF" ? "DITUTUP" : "AKTIF";
    await fetch("/api/asesmen", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "TOGGLE_STATUS",
        assessmentId: assessment.id,
        status: nextStatus,
      }),
    });
    router.refresh();
  }

  async function handleTogglePublic(assessment: SerializedAssessment) {
    const currentIsPublic =
      localPublicMap[assessment.id] ?? (assessment.isPublic ?? true);
    const nextIsPublic = !currentIsPublic;

    setLocalPublicMap((prev) => ({ ...prev, [assessment.id]: nextIsPublic }));
    setTogglingPublicId(assessment.id);

    try {
      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_PUBLIC",
          assessmentId: assessment.id,
          isPublic: nextIsPublic,
        }),
      });
      if (!res.ok) {
        setLocalPublicMap((prev) => ({
          ...prev,
          [assessment.id]: currentIsPublic,
        }));
        return;
      }
      router.refresh();
    } catch {
      setLocalPublicMap((prev) => ({
        ...prev,
        [assessment.id]: currentIsPublic,
      }));
    } finally {
      setTogglingPublicId(null);
    }
  }

  function handleCopyPublicLink(assessmentId: string) {
    const url = `${window.location.origin}/asesmen-publik/${encodeURIComponent(
      assessmentId
    )}`;
    navigator.clipboard?.writeText(url);
    setCopiedId(assessmentId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleExportCsv(assessment: SerializedAssessment) {
    const header =
      "Nama Kuesioner,Instansi OPD,Nama Responden,Status,Nilai Kesiapan (%),Kategori Kesiapan,Arahan Pembina BPS\n";
    const targetedOpds = assessment.targetOpdId
      ? opds.filter((o) => o.id === assessment.targetOpdId)
      : opds;

    const rows = targetedOpds
      .map((o) => {
        const r = assessment.responses.find((resp) => resp.opdId === o.id);
        const parsedId = parseIdentityFromSummary(r?.summaryNotes);
        const respName = parsedId.namaResponden || r?.submittedByName || "-";
        const hasScore =
          r?.readinessPct !== null && r?.readinessPct !== undefined;
        const cat = hasScore ? getReadinessCategory(r.readinessPct).category : "Menunggu Skor BPS";
        return `"${assessment.title.replace(/"/g, '""')}","${o.name}","${respName.replace(
          /"/g,
          '""'
        )}","${r?.status || "BELUM_MENGISI"}","${
          hasScore ? `${r.readinessPct}%` : "-"
        }","${cat}","${(r?.pembinaFeedback || "").replace(/"/g, '""')}"`;
      })
      .join("\n");

    const blob = new Blob([header + rows], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Hasil_Kuesioner_Assessment_OPD_Berau_${assessment.periodYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderResponseBadge(status?: string) {
    switch (status) {
      case "DIREVIU":
        return <Badge variant="success">Sudah Dinilai BPS</Badge>;
      case "DIKIRIM":
        return <Badge variant="teal">Dikirim · Menunggu Skor BPS</Badge>;
      case "DRAF":
        return <Badge variant="warning">Draf Tersimpan</Badge>;
      default:
        return <Badge variant="outline">Belum Mengisi</Badge>;
    }
  }

  const categories = Array.from(new Set(assessments.map((a) => a.category)));

  const filteredAssessments = assessments.filter((item) => {
    const matchQuery =
      !searchQuery ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category.toLowerCase().includes(searchQuery.toLowerCase());

    const matchCategory =
      categoryFilter === "ALL" || item.category === categoryFilter;

    if (!matchQuery || !matchCategory) return false;

    if (statusFilter === "ALL") return true;
    if (statusFilter === "AKTIF" || statusFilter === "DITUTUP") {
      return item.status === statusFilter;
    }

    if (effectiveRole === "OPERATOR_OPD" && userOpd) {
      const myResp = item.responses.find((r) => r.opdId === userOpd.id);
      if (statusFilter === "SUDAH_DIISI") {
        return myResp?.status === "DIKIRIM" || myResp?.status === "DIREVIU";
      }
      if (statusFilter === "BELUM_DIISI") {
        return !myResp || myResp.status === "DRAF";
      }
    }

    return true;
  });

  const currentManagedAssessment = managingAssessment
    ? assessments.find((a) => a.id === managingAssessment.id) ||
      managingAssessment
    : null;

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      {/* Header Ringkas */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-3xl">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#087f80] dark:text-teal-400">
            SIGAP BERAU · KUESIONER ASSESSMENT PEMAHAMAN & KESIAPAN OPD 2026
          </p>
          <h1 className="mt-1 text-[24px] font-bold tracking-tight text-[#142b45] dark:text-white">
            {effectiveRole === "OPERATOR_OPD"
              ? `Kuesioner Assessment Kesiapan — ${
                  userOpd?.shortName || "OPD"
                }`
              : "Kuesioner Assessment Kesiapan OPD (7 Aspek)"}
          </h1>
          <p className="mt-1 text-[13px] text-slate-600 dark:text-slate-400">
            Format kuesioner resmi BPS Kabupaten Berau: Responden mencentang
            pilihan jawaban & mengisi bukti/catatan; skor 0–3 diisi oleh petugas
            penilai BPS.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={OFFICIAL_KUESIONER_PDF_URL}
            download="Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf"
            className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3.5 text-[12px] font-semibold text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FileDown className="h-4 w-4 text-[#1557b0]" />
            <span>Unduh PDF Kuesioner</span>
          </a>

          <button
            type="button"
            onClick={() => setShowPedomanModal(true)}
            className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3.5 text-[12px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
          >
            <BookOpen className="h-4 w-4 text-[#087f80]" />
            <span>Pedoman Skala 0–3</span>
          </button>

          {canManage && (
            <>
              <a
                href="/asesmen-publik"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-[40px] items-center gap-1.5 rounded-[8px] border border-teal-200 bg-teal-50 px-3.5 text-[12px] font-semibold text-[#087f80] hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
              >
                <Globe className="h-4 w-4" />
                <span>Halaman Tanpa Login</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex h-[40px] items-center gap-2 rounded-[8px] bg-[#10345b] px-4 text-[13px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Kuesioner Baru</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Bilah Pencarian & Filter */}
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

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-[38px] rounded-[8px] border border-[#e1e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#142b45] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Kategori ({assessments.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-[38px] rounded-[8px] border border-[#e1e8f0] bg-[#f8fafc] px-3 text-[12px] font-semibold text-[#142b45] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">Semua Status</option>
            <option value="AKTIF">Status: Aktif Dibuka</option>
            <option value="DITUTUP">Status: Ditutup</option>
            {effectiveRole === "OPERATOR_OPD" && (
              <>
                <option value="BELUM_DIISI">Belum Dikirim OPD</option>
                <option value="SUDAH_DIISI">Sudah Dikirim OPD</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Daftar Kartu Paket Kuesioner Assessment */}
      {filteredAssessments.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredAssessments.map((item) => {
            const myResponse = userOpd
              ? item.responses.find((r) => r.opdId === userOpd.id)
              : null;
            const myCatInfo =
              myResponse?.readinessPct !== null &&
              myResponse?.readinessPct !== undefined
                ? getReadinessCategory(myResponse.readinessPct)
                : null;
            const targetedCount = item.targetOpdId ? 1 : opds.length;
            const submittedCount = item.responses.filter(
              (r) => r.status === "DIKIRIM" || r.status === "DIREVIU"
            ).length;
            const progressPct =
              targetedCount > 0
                ? Math.round((submittedCount / targetedCount) * 100)
                : 0;
            const isPublic =
              localPublicMap[item.id] ?? (item.isPublic ?? true);
            const isToggling = togglingPublicId === item.id;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-[12px] border border-[#e1e8f0] bg-white p-5 shadow-xs transition hover:border-[#1557b0]/50 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge
                        variant={
                          item.status === "AKTIF" ? "teal" : "secondary"
                        }
                      >
                        {item.status === "AKTIF" ? "Aktif Dibuka" : "Ditutup"}
                      </Badge>
                      <Badge
                        variant={isPublic ? "success" : "outline"}
                        className="inline-flex items-center gap-1"
                      >
                        <Globe className="h-3 w-3" />
                        <span>
                          {isPublic ? "Tampil Tanpa Login" : "Wajib Login"}
                        </span>
                      </Badge>
                      <Badge variant="outline">{item.category}</Badge>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-slate-500">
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

                  <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[12px] text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#10345b] dark:text-blue-300">
                      {item.questions.length} Pertanyaan
                    </span>
                    <span>·</span>
                    <span>
                      Sasaran:{" "}
                      <strong className="text-slate-700 dark:text-slate-200">
                        {item.targetOpdShortName || "Seluruh OPD"}
                      </strong>
                    </span>
                    {effectiveRole === "OPERATOR_OPD" && myCatInfo && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-bold text-[#087f80] dark:text-teal-400">
                          <Award className="h-3.5 w-3.5" />
                          Nilai BPS: {myResponse?.readinessPct}% (
                          {myCatInfo.category})
                        </span>
                      </>
                    )}
                  </div>

                  {effectiveRole === "OPERATOR_OPD" &&
                    myResponse?.pembinaFeedback && (
                      <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 text-[12px] text-teal-900 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
                        <p className="line-clamp-2">
                          <strong>Arahan Pembina BPS:</strong>{" "}
                          {myResponse.pembinaFeedback}
                        </p>
                      </div>
                    )}

                  {canManage && (
                    <div className="mt-3.5 space-y-2.5">
                      <div className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                        <div className="flex items-center justify-between text-[12px] font-semibold">
                          <span className="text-[#142b45] dark:text-slate-200">
                            Progres Respons OPD: {submittedCount}/{targetedCount}{" "}
                            OPD
                          </span>
                          <span className="text-[#087f80] dark:text-teal-400">
                            {progressPct}%
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <ProgressBar
                            percentage={progressPct}
                            colorClass={
                              progressPct >= 70
                                ? "bg-[#087f80]"
                                : "bg-[#1557b0]"
                            }
                          />
                        </div>
                      </div>

                      {/* Toggle Switch: Tampilkan / Sembunyikan di Kumpulan Asesmen Tanpa Login */}
                      <div className="flex items-center justify-between gap-3 rounded-lg border border-[#e1e8f0] bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/70">
                        <div className="min-w-0">
                          <p className="text-[12px] font-bold text-[#142b45] dark:text-white">
                            Tampilkan di Asesmen Tanpa Login
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {isPublic
                              ? "Ditampilkan pada halaman publik (/asesmen-publik)"
                              : "Disembunyikan dari halaman publik (khusus login)"}
                          </p>
                        </div>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={isPublic}
                          disabled={isToggling}
                          onClick={() => handleTogglePublic(item)}
                          className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-bold transition disabled:opacity-60 ${
                            isPublic
                              ? "border-teal-200 bg-teal-50 text-[#087f80] dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300"
                              : "border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          <span
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                              isPublic
                                ? "bg-[#087f80]"
                                : "bg-slate-300 dark:bg-slate-600"
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform ${
                                isPublic ? "translate-x-4.5" : "translate-x-1"
                              }`}
                            />
                          </span>
                          <span>{isPublic ? "Tampil" : "Sembunyi"}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#e1e8f0] pt-3.5 dark:border-slate-800">
                  {effectiveRole === "OPERATOR_OPD" && userOpd ? (
                    <>
                      <div>{renderResponseBadge(myResponse?.status)}</div>
                      {item.status !== "AKTIF" && !myResponse ? (
                        <button
                          type="button"
                          disabled
                          className="inline-flex items-center gap-1.5 rounded-[8px] bg-slate-300 px-4 py-2 text-[12px] font-semibold text-slate-600 opacity-70 dark:bg-slate-700 dark:text-slate-300"
                        >
                          <Lock className="h-3.5 w-3.5" />
                          <span>Kuesioner Ditutup</span>
                        </button>
                      ) : (
                        <a
                          href={`/dashboard/asesmen/${encodeURIComponent(
                            item.id
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#10345b] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                        >
                          <ClipboardList className="h-3.5 w-3.5" />
                          <span>
                            {myResponse?.status === "DIKIRIM" ||
                            myResponse?.status === "DIREVIU"
                              ? "Lihat / Perbarui Kuesioner"
                              : myResponse?.status === "DRAF"
                              ? "Lanjutkan Kuesioner"
                              : "Isi Kuesioner Assessment"}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item)}
                          className="inline-flex h-[34px] items-center gap-1 rounded-[7px] border border-[#e1e8f0] bg-[#f8fafc] px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {item.status === "AKTIF" ? (
                            <>
                              <Lock className="h-3 w-3 text-amber-600" />
                              <span>Tutup</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="h-3 w-3 text-emerald-600" />
                              <span>Buka</span>
                            </>
                          )}
                        </button>

                        {isPublic && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleCopyPublicLink(item.id)}
                              className="inline-flex h-[34px] items-center gap-1 rounded-[7px] border border-teal-200 bg-teal-50/70 px-2.5 text-[11px] font-semibold text-[#087f80] hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300"
                            >
                              <Link2 className="h-3 w-3" />
                              <span>
                                {copiedId === item.id
                                  ? "Tautan Disalin!"
                                  : "Link Umum"}
                              </span>
                            </button>

                            <a
                              href={`/asesmen-publik/${encodeURIComponent(
                                item.id
                              )}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-[34px] items-center gap-1 rounded-[7px] border border-[#e1e8f0] bg-[#f8fafc] px-2.5 text-[11px] font-semibold text-[#10345b] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-300"
                              title="Buka pratinjau form kuesioner publik di tab baru"
                            >
                              <ExternalLink className="h-3 w-3" />
                              <span>Buka Form</span>
                            </a>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => handleExportCsv(item)}
                          className="inline-flex h-[34px] items-center gap-1 rounded-[7px] border border-[#e1e8f0] bg-[#f8fafc] px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Download className="h-3 w-3 text-[#1557b0]" />
                          <span>CSV</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setManagingAssessment(item)}
                        className="inline-flex h-[34px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-3.5 text-[12px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                      >
                        <ClipboardList className="h-3.5 w-3.5" />
                        <span>Buka & Nilai Respons OPD</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[12px] border border-[#e1e8f0] bg-white p-10 text-center text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          Tidak ada kartu paket kuesioner yang sesuai dengan filter pencarian
          Anda.
        </div>
      )}

      {/* POP-UP MODAL DAFTAR RESPONS OPD (Untuk Pembina Sektoral & Superadmin) */}
      {currentManagedAssessment && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] bg-[#10345b] px-6 py-4 text-white">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="teal">
                    {currentManagedAssessment.category}
                  </Badge>
                  <span className="text-[11px] text-[#90dfd7]">
                    {currentManagedAssessment.questions.length} Pertanyaan ·
                    Batas: {formatDateId(currentManagedAssessment.dueDate)}
                  </span>
                </div>
                <h3 className="mt-1 text-[18px] font-bold text-white">
                  {currentManagedAssessment.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setManagingAssessment(null)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="overflow-x-auto rounded-[10px] border border-[#e1e8f0] dark:border-slate-800">
                <table className="w-full text-left text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e1e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                      <th className="px-4 py-3">Perangkat Daerah (OPD)</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3">Skor Penilai BPS & Kategori</th>
                      <th className="px-3 py-3">Responden & Arahan</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
                    {(currentManagedAssessment.targetOpdId
                      ? opds.filter(
                          (o) => o.id === currentManagedAssessment.targetOpdId
                        )
                      : opds
                    ).map((opd) => {
                      const resp = currentManagedAssessment.responses.find(
                        (r) => r.opdId === opd.id
                      );
                      const parsedId = parseIdentityFromSummary(
                        resp?.summaryNotes
                      );
                      const hasScore =
                        resp?.readinessPct !== null &&
                        resp?.readinessPct !== undefined;
                      const catInfo = hasScore
                        ? getReadinessCategory(resp.readinessPct)
                        : null;

                      return (
                        <tr
                          key={opd.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        >
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#142b45] dark:text-white">
                              {opd.shortName}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {opd.name}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            {renderResponseBadge(resp?.status)}
                          </td>
                          <td className="px-3 py-3">
                            {catInfo ? (
                              <div className="flex flex-col items-start gap-1">
                                <span className="font-bold text-[#142b45] dark:text-white">
                                  {resp?.readinessPct}% (Rata-rata{" "}
                                  {resp?.readinessScore
                                    ?.toFixed(2)
                                    .replace(".", ",")}
                                  /3,00)
                                </span>
                                <Badge variant={catInfo.badgeVariant}>
                                  {catInfo.category}
                                </Badge>
                              </div>
                            ) : resp ? (
                              <span className="text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                                Belum diberi skor (0–3)
                              </span>
                            ) : (
                              <span className="text-[12px] text-slate-400">
                                -
                              </span>
                            )}
                          </td>
                          <td className="max-w-[260px] px-3 py-3 text-[12px]">
                            {parsedId.namaResponden && (
                              <p className="font-semibold text-[#142b45] dark:text-slate-200">
                                {parsedId.namaResponden}
                              </p>
                            )}
                            {resp?.pembinaFeedback ? (
                              <p className="line-clamp-2 text-[#087f80] dark:text-teal-400">
                                <strong>BPS:</strong> {resp.pembinaFeedback}
                              </p>
                            ) : parsedId.catatanUmum ? (
                              <p className="line-clamp-2 text-slate-500 dark:text-slate-400">
                                {parsedId.catatanUmum}
                              </p>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {resp && (
                                <a
                                  href={`/dashboard/asesmen/${encodeURIComponent(
                                    currentManagedAssessment.id
                                  )}?mode=review&opdId=${encodeURIComponent(
                                    opd.id
                                  )}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-[7px] bg-[#087f80] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#066667]"
                                >
                                  <MessageSquare className="h-3 w-3" />
                                  <span>Nilai Skor & Reviu</span>
                                  <ExternalLink className="h-3 w-3 opacity-80" />
                                </a>
                              )}

                              {effectiveRole === "SUPERADMIN" && (
                                <a
                                  href={`/dashboard/asesmen/${encodeURIComponent(
                                    currentManagedAssessment.id
                                  )}?opdId=${encodeURIComponent(opd.id)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 rounded-[7px] border border-[#e1e8f0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#142b45] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                  <ClipboardList className="h-3 w-3" />
                                  <span>Isi Form</span>
                                  <ExternalLink className="h-3 w-3 opacity-70" />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end border-t border-[#e1e8f0] bg-[#f8fafc] px-6 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setManagingAssessment(null)}
                className="h-[38px] rounded-[8px] border border-[#e1e8f0] bg-white px-4 text-[12px] font-semibold dark:border-slate-700 dark:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Create New Assessment Builder (Pembina Sektoral BPS & Superadmin) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] bg-[#10345b] px-6 py-4 text-white">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#90dfd7]">
                  KUESIONER ASSESSMENT KESIAPAN OPD · BPS KABUPATEN BERAU
                </span>
                <h3 className="mt-0.5 text-[18px] font-bold text-white">
                  Buat Paket Kuesioner Assessment Baru
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={handleCreateAssessment}
              className="flex-1 overflow-y-auto p-6 space-y-5 text-[13px]"
            >
              {createError && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-800">
                  {createError}
                </div>
              )}

              <div className="rounded-[10px] border border-[#d0e2ff] bg-[#ebf3ff]/60 p-4 dark:border-blue-900 dark:bg-blue-950/30">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-[#10345b] dark:text-blue-300">
                  <Sparkles className="h-4 w-4 text-[#087f80]" />
                  Gunakan Template Resmi Kuesioner Assessment SIGAP BERAU:
                </p>
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {ASSESSMENT_PRESET_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => applyPresetTemplate(tpl.id)}
                      className="rounded-[8px] border border-[#e1e8f0] bg-white p-2.5 text-left transition hover:border-[#1557b0] dark:border-slate-700 dark:bg-slate-900"
                    >
                      <p className="text-[12px] font-bold text-[#142b45] dark:text-white">
                        {tpl.category}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {tpl.questions.length} pertanyaan resmi siap pakai
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Judul Paket Kuesioner
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Kategori Instrumen
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="Kuesioner Kesiapan OPD (7 Aspek)">
                      Kuesioner Kesiapan OPD Lengkap (7 Aspek · 30 Pertanyaan)
                    </option>
                    <option value="Kelembagaan, SDM & Perencanaan">
                      Aspek I–III (Kelembagaan, SDM & Perencanaan)
                    </option>
                    <option value="Metadata, Kualitas & Diseminasi">
                      Aspek IV–VII (Standar Data, Metadata, Kualitas &
                      Diseminasi)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Target Sasaran OPD
                  </label>
                  <select
                    value={newTargetOpdId}
                    onChange={(e) => setNewTargetOpdId(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="ALL">
                      Seluruh OPD Kabupaten Berau ({opds.length} OPD)
                    </option>
                    {opds.map((o) => (
                      <option key={o.id} value={o.id}>
                        Khusus {o.shortName} — {o.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Batas Waktu Pengisian (Deadline)
                  </label>
                  <input
                    type="date"
                    required
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Mode Akses Pengisian Kuesioner
                  </label>
                  <select
                    value={newIsPublic ? "PUBLIC" : "PRIVATE"}
                    onChange={(e) =>
                      setNewIsPublic(e.target.value === "PUBLIC")
                    }
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 font-semibold text-[#087f80] dark:border-slate-700 dark:bg-slate-800 dark:text-teal-300"
                  >
                    <option value="PUBLIC">
                      Umum — Dapat Diisi Tanpa Login Aplikasi
                    </option>
                    <option value="PRIVATE">
                      Internal — Wajib Login Akun Operator OPD
                    </option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-[#142b45] dark:text-white">
                    Deskripsi & Tujuan Kuesioner
                  </label>
                  <textarea
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className="mt-1 w-full rounded-[8px] border border-[#e1e8f0] p-2.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h4 className="text-[14px] font-bold text-[#142b45] dark:text-white">
                    Daftar Butir Pertanyaan ({builderQuestions.length} Soal)
                  </h4>
                  <button
                    type="button"
                    onClick={addCustomQuestion}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#ebf3ff] px-3 py-1.5 text-[12px] font-semibold text-[#1557b0] hover:bg-blue-100 dark:bg-blue-950 dark:text-blue-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Pertanyaan</span>
                  </button>
                </div>

                {builderQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3.5 space-y-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#10345b] dark:text-blue-300">
                        Pertanyaan #{idx + 1}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value=""
                          onChange={(e) => {
                            const orderNum = Number(e.target.value);
                            const presetQ =
                              OFFICIAL_30_INSTRUMEN_QUESTIONS.find(
                                (item) => item.order === orderNum
                              );
                            if (presetQ) {
                              setBuilderQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? {
                                        ...presetQ,
                                        order: idx + 1,
                                      }
                                    : item
                                )
                              );
                            }
                          }}
                          className="h-[32px] max-w-[230px] rounded border border-[#e1e8f0] bg-white px-2 text-[11px] font-semibold text-[#087f80] dark:border-slate-700 dark:bg-slate-900 dark:text-teal-300"
                        >
                          <option value="">
                            Pilih dari 30 Pertanyaan PDF...
                          </option>
                          {OFFICIAL_30_INSTRUMEN_QUESTIONS.map((item) => (
                            <option key={item.order} value={item.order}>
                              No. {item.order} —{" "}
                              {item.questionText.slice(0, 55)}...
                            </option>
                          ))}
                        </select>

                        <select
                          value={q.domainCode}
                          onChange={(e) => {
                            const val = e.target.value;
                            setBuilderQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, domainCode: val } : item
                              )
                            );
                          }}
                          className="h-[32px] max-w-[210px] rounded border border-[#e1e8f0] bg-white px-2 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                        >
                          {SEVEN_ASPECT_SECTIONS.map((asp) => (
                            <option key={asp} value={asp}>
                              {asp}
                            </option>
                          ))}
                        </select>

                        <select
                          value={q.questionType}
                          onChange={(e) => {
                            const val =
                              e.target.value as AssessmentQuestionType;
                            setBuilderQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? {
                                      ...item,
                                      questionType: val,
                                      weight: val === "NUMBER" ? 0 : 1,
                                    }
                                  : item
                              )
                            );
                          }}
                          className="h-[32px] rounded border border-[#e1e8f0] bg-white px-2 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900"
                        >
                          <option value="SCALE_0_3">
                            Pilihan Jawaban + Skor Penilai (0–3)
                          </option>
                          <option value="NUMBER">
                            Jumlah Aktual (Tidak Diberi Skor)
                          </option>
                          <option value="TEXT">Isian Uraian</option>
                        </select>

                        {builderQuestions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeQuestion(idx)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            title="Hapus Pertanyaan"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <input
                      type="text"
                      required
                      value={q.questionText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBuilderQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, questionText: val } : item
                          )
                        );
                      }}
                      placeholder="Tuliskan kalimat pertanyaan kuesioner..."
                      className="h-[38px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[13px] dark:border-slate-700 dark:bg-slate-900"
                    />

                    <input
                      type="text"
                      value={q.helpText}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBuilderQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, helpText: val } : item
                          )
                        );
                      }}
                      placeholder="Pilihan jawaban dipisahkan tanda / (misal: Belum ada / Sebagian / Sudah lengkap)"
                      className="h-[34px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 text-[11px] text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-[40px] rounded-[8px] border border-[#e1e8f0] px-4 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={creatingAssessment}
                  className="h-[40px] rounded-[8px] bg-[#10345b] px-5 font-semibold text-white hover:bg-[#142b45]"
                >
                  {creatingAssessment
                    ? "Menerbitkan Kuesioner..."
                    : "Terbitkan Paket Kuesioner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Pedoman Skala Penilaian (0-3), Kategori Kesiapan & Arah Pembinaan */}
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
                  . Nomor 5, 6, 7, dan 11 (jumlah aktual) tidak diberi skor.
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
