"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  Info,
  ChartPie,
  Files,
  FileClock,
  ChevronRight,
  ChevronDown,
  Upload,
  FolderOpen,
  Clock3,
  CheckSquare,
  FileText,
  Trash2,
  Eye,
  MessageSquare,
  Award,
  Building2,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Plus,
  BookOpen,
  Pencil,
  Target,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { TypedConfirmModal } from "@/components/ui/typed-confirm-modal";
import { EpssUploadTour } from "@/components/epss-upload-tour";
import {
  PdfViewerModal,
  ViewableDocument,
} from "@/components/pdf-viewer-modal";
import { MATURITY_LEVEL_LABELS } from "@/lib/epss-official-data";
import {
  calculateWeightedGroupIndex,
  getBpsIndicatorScore,
  getIpsPredicate,
  getSelfEvidenceScore,
} from "@/lib/epss-scoring";
import { UserRole } from "@/lib/roles";
import { formatBytes, formatDateId } from "@/lib/utils";

export interface SerializedDocument {
  id: string;
  fileName: string;
  originalName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  targetLevel: number;
  pageNumber: string | null;
  description: string | null;
  uploadedByName?: string | null;
  uploadedByRole?: string | null;
  createdAt: string;
}

export interface SerializedIndicatorExample {
  id: string;
  indicatorId: string;
  title: string;
  fileName: string;
  originalName: string;
  filePath: string;
  mimeType: string;
  fileSize: number;
  description: string | null;
  uploadedByName: string;
  createdAt: string;
}

export interface SerializedComment {
  id: string;
  authorName: string;
  authorRole: string;
  scoreGiven: number | null;
  statusAction: string | null;
  comment: string;
  createdAt: string;
}

export interface SerializedIndicator {
  id: string;
  code: string;
  name: string;
  weight: number;
  totalWeight: number;
  level1Criteria: string;
  level2Criteria: string;
  level3Criteria: string;
  level4Criteria: string;
  level5Criteria: string;
  notes: string | null;
  examples: SerializedIndicatorExample[];
  submission: {
    id: string;
    selfScore: number | null;
    maturityScore: number | null;
    targetLevel: number;
    narrative: string | null;
    pageReference: string | null;
    status: string;
    reviewerNotes: string | null;
    reviewedAt: string | null;
    documents: SerializedDocument[];
    comments: SerializedComment[];
  } | null;
}

export interface SerializedAspect {
  id: string;
  code: string;
  name: string;
  weight: number;
  indicators: SerializedIndicator[];
}

export interface SerializedDomain {
  id: string;
  code: string;
  name: string;
  weight: number;
  description: string | null;
  aspects: SerializedAspect[];
}

export interface OpdProgressSummary {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: string;
  activity1Name: string | null;
  activity2Name: string | null;
  filledCount: number;
  verifiedCount: number;
  waitingCount: number;
  revisionCount: number;
  documentCount: number;
  completionPct: number;
  estimatedIps: string;
  ipsPredicate?: string;
}

export function EpssWorkspaceClient({
  mode,
  effectiveRole,
  isRealSuperadmin = false,
  userOpdId,
  selectedYear,
  periods,
  selectedOpd,
  allOpdSummaries,
  domains,
}: {
  mode: "main" | "penilaian" | "upload";
  effectiveRole: UserRole;
  isRealSuperadmin?: boolean;
  userOpdId: string | null;
  selectedYear: number;
  periods: Array<{
    year: number;
    label: string;
    status: string;
    isActive?: boolean;
  }>;
  selectedOpd: OpdProgressSummary;
  allOpdSummaries: OpdProgressSummary[];
  domains: SerializedDomain[];
}) {
  const router = useRouter();
  const [selectedDomainFilter, setSelectedDomainFilter] =
    React.useState<string>("ALL");
  const [selectedStatusFilter, setSelectedStatusFilter] =
    React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [expandedDomains, setExpandedDomains] = React.useState<
    Record<string, boolean>
  >({
    "1": true,
    "2": true,
    "3": true,
    "4": true,
    "5": true,
  });
  const [expandedAspects, setExpandedAspects] = React.useState<
    Record<string, boolean>
  >(() => {
    const initial: Record<string, boolean> = {};
    for (const dom of domains) {
      for (const asp of dom.aspects) {
        initial[asp.id] = true;
      }
    }
    return initial;
  });

  function expandAllHierarchy() {
    const nextDomains: Record<string, boolean> = {};
    const nextAspects: Record<string, boolean> = {};
    for (const dom of domains) {
      nextDomains[dom.code] = true;
      for (const asp of dom.aspects) {
        nextAspects[asp.id] = true;
      }
    }
    setExpandedDomains(nextDomains);
    setExpandedAspects(nextAspects);
  }

  function collapseToAspects() {
    const nextDomains: Record<string, boolean> = {};
    const nextAspects: Record<string, boolean> = {};
    for (const dom of domains) {
      nextDomains[dom.code] = true;
      for (const asp of dom.aspects) {
        nextAspects[asp.id] = false;
      }
    }
    setExpandedDomains(nextDomains);
    setExpandedAspects(nextAspects);
  }

  function collapseToDomains() {
    const nextDomains: Record<string, boolean> = {};
    const nextAspects: Record<string, boolean> = {};
    for (const dom of domains) {
      nextDomains[dom.code] = false;
      for (const asp of dom.aspects) {
        nextAspects[asp.id] = false;
      }
    }
    setExpandedDomains(nextDomains);
    setExpandedAspects(nextAspects);
  }

  // Hitung tingkatan aktif untuk highlight tombol Lv.1 / Lv.2 / Lv.3
  const allDomainsCollapsed = domains.every((d) => !expandedDomains[d.code]);
  const allDomainsExpanded = domains.every(
    (d) => expandedDomains[d.code] ?? true
  );
  const allAspectsCollapsed = domains.every((d) =>
    d.aspects.every((a) => !expandedAspects[a.id])
  );
  const allAspectsExpanded = domains.every((d) =>
    d.aspects.every((a) => expandedAspects[a.id] ?? true)
  );

  const activeHierarchyLevel: 1 | 2 | 3 | null = allDomainsCollapsed
    ? 1
    : allDomainsExpanded && allAspectsCollapsed
    ? 2
    : allDomainsExpanded && allAspectsExpanded
    ? 3
    : null;

  // Modals state
  const [previewDoc, setPreviewDoc] = React.useState<ViewableDocument | null>(
    null
  );
  const [uploadModalIndicator, setUploadModalIndicator] =
    React.useState<SerializedIndicator | null>(null);
  const [reviewModalIndicator, setReviewModalIndicator] =
    React.useState<SerializedIndicator | null>(null);
  const [rubricModalIndicator, setRubricModalIndicator] =
    React.useState<SerializedIndicator | null>(null);

  // Upload form state
  const [uploadSelfScore, setUploadSelfScore] = React.useState<number>(3);
  const [uploadPageRef, setUploadPageRef] = React.useState<string>("");
  const [uploadNarrative, setUploadNarrative] = React.useState<string>("");
  const [uploadFile, setUploadFile] = React.useState<File | null>(null);
  const [replaceDocId, setReplaceDocId] = React.useState<string>("");
  const [uploadSubmitting, setUploadSubmitting] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = React.useState<string | null>(null);

  // Review form state (Pembina Sektoral / Superadmin)
  const [reviewScore, setReviewScore] = React.useState<number>(3);
  const [reviewStatus, setReviewStatus] =
    React.useState<string>("TERVERIFIKASI");
  const [reviewNotes, setReviewNotes] = React.useState<string>("");
  const [reviewSubmitting, setReviewSubmitting] = React.useState(false);
  const [reviewMessage, setReviewMessage] = React.useState<string | null>(null);

  // Inline quick score state per indicator
  const [inlineSavingId, setInlineSavingId] = React.useState<string | null>(
    null
  );
  const [epssTourReplayCount, setEpssTourReplayCount] = React.useState(0);
  const [showClearOpdModal, setShowClearOpdModal] = React.useState(false);
  const [clearingOpdEpss, setClearingOpdEpss] = React.useState(false);
  const [clearOpdError, setClearOpdError] = React.useState<string | null>(null);
  const [clearOpdNotice, setClearOpdNotice] = React.useState<string | null>(
    null
  );

  // Inline Kegiatan Lokus EPSS edit state (Operator OPD, Walidata, Pembina, Superadmin)
  const [editingLocus, setEditingLocus] = React.useState(false);
  const [locusActivity, setLocusActivity] = React.useState(
    selectedOpd.activity1Name || ""
  );
  const [savingLocus, setSavingLocus] = React.useState(false);
  const [locusFeedback, setLocusFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    setLocusActivity(selectedOpd.activity1Name || "");
    setEditingLocus(false);
    setLocusFeedback(null);
  }, [selectedOpd.id, selectedOpd.activity1Name]);

  // Indicator Example File modal state (Pembina Sektoral & Superadmin)
  const [exampleModalIndicator, setExampleModalIndicator] =
    React.useState<SerializedIndicator | null>(null);
  const [exampleTitle, setExampleTitle] = React.useState("");
  const [exampleDesc, setExampleDesc] = React.useState("");
  const [exampleFile, setExampleFile] = React.useState<File | null>(null);
  const [uploadingExample, setUploadingExample] = React.useState(false);
  const [deletingExampleId, setDeletingExampleId] = React.useState<
    string | null
  >(null);
  const [exampleFeedback, setExampleFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const firstIndicator = React.useMemo(
    () => domains[0]?.aspects[0]?.indicators[0] ?? null,
    [domains]
  );

  const canUpload =
    effectiveRole === "SUPERADMIN" ||
    effectiveRole === "WALIDATA" ||
    (effectiveRole === "OPERATOR_OPD" && userOpdId === selectedOpd.id);

  const canReview =
    effectiveRole === "PEMBINA_SEKTORAL" || effectiveRole === "SUPERADMIN";

  const canSelectOpd =
    effectiveRole === "SUPERADMIN" ||
    effectiveRole === "PEMBINA_SEKTORAL" ||
    effectiveRole === "WALIDATA";

  const canEditLocus = canUpload || canReview;

  async function handleSaveLocus(e: React.FormEvent) {
    e.preventDefault();
    if (!locusActivity.trim()) {
      setLocusFeedback({
        type: "error",
        text: "Nama kegiatan lokus EPSS wajib diisi.",
      });
      return;
    }

    setSavingLocus(true);
    setLocusFeedback(null);
    try {
      const res = await fetch("/api/opd", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_LOCUS",
          opdId: selectedOpd.id,
          activity1Name: locusActivity.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLocusFeedback({
          type: "error",
          text: data.error || "Gagal menyimpan kegiatan lokus EPSS.",
        });
        return;
      }

      setEditingLocus(false);
      setLocusFeedback({
        type: "success",
        text: data.message || "Kegiatan lokus EPSS berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setLocusFeedback({
        type: "error",
        text: "Gagal menghubungi peladen. Periksa koneksi Anda.",
      });
    } finally {
      setSavingLocus(false);
    }
  }

  const handlePrepareEpssTourTable = React.useCallback(() => {
    setSelectedDomainFilter("ALL");
    setSelectedStatusFilter("ALL");
    setSearchQuery("");
    const firstDomain = domains[0];
    const firstAspect = firstDomain?.aspects[0];
    if (firstDomain) {
      setExpandedDomains((prev) => ({ ...prev, [firstDomain.code]: true }));
    }
    if (firstAspect) {
      setExpandedAspects((prev) => ({ ...prev, [firstAspect.id]: true }));
    }
  }, [domains]);

  const handleRequestSampleModal = React.useCallback(
    (shouldOpen: boolean) => {
      if (shouldOpen) {
        if (!firstIndicator) return;
        setUploadModalIndicator(firstIndicator);
        setUploadSelfScore(firstIndicator.submission?.selfScore || 3);
        setUploadPageRef(firstIndicator.submission?.pageReference || "");
        setUploadNarrative(firstIndicator.submission?.narrative || "");
        setUploadFile(null);
        setReplaceDocId("");
        setUploadError(null);
        setUploadSuccess(null);
      } else {
        setUploadModalIndicator(null);
      }
    },
    [firstIndicator]
  );

  const basePath = "/dashboard/epss";

  function handleYearChange(newYear: number) {
    router.push(`${basePath}?opdId=${selectedOpd.id}&year=${newYear}`);
  }

  function handleOpdChange(newOpdId: string) {
    if (effectiveRole === "OPERATOR_OPD") return;
    router.push(`${basePath}?opdId=${newOpdId}&year=${selectedYear}`);
  }

  function openUploadModal(ind: SerializedIndicator) {
    setUploadModalIndicator(ind);
    setUploadSelfScore(ind.submission?.selfScore || 3);
    setUploadPageRef(ind.submission?.pageReference || "");
    setUploadNarrative(ind.submission?.narrative || "");
    setUploadFile(null);
    setReplaceDocId("");
    setUploadError(null);
    setUploadSuccess(null);
  }

  function openReviewModal(ind: SerializedIndicator) {
    setReviewModalIndicator(ind);
    setReviewScore(
      ind.submission?.maturityScore || ind.submission?.selfScore || 3
    );
    setReviewStatus(
      ind.submission?.status === "REVISI" ? "REVISI" : "TERVERIFIKASI"
    );
    setReviewNotes(ind.submission?.reviewerNotes || "");
    setReviewMessage(null);
  }

  async function handleUploadSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadModalIndicator) return;

    setUploadError(null);
    setUploadSuccess(null);

    if (uploadFile) {
      const maxBytes = 5 * 1024 * 1024;
      if (uploadFile.size > maxBytes) {
        setUploadError(
          `Ukuran berkas (${formatBytes(
            uploadFile.size
          )}) melebihi batas maksimum 5 MB per berkas.`
        );
        return;
      }
      const lower = uploadFile.name.toLowerCase();
      if (
        !lower.endsWith(".pdf") &&
        !lower.endsWith(".zip") &&
        !lower.endsWith(".docx")
      ) {
        setUploadError(
          "Format berkas tidak diizinkan. Gunakan hanya berkas .pdf, .zip, atau .docx."
        );
        return;
      }
    }

    setUploadSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("indicatorId", uploadModalIndicator.id);
      formData.append("opdId", selectedOpd.id);
      formData.append("periodYear", String(selectedYear));
      formData.append("selfScore", String(uploadSelfScore));
      formData.append("targetLevel", String(uploadSelfScore));
      formData.append("pageReference", uploadPageRef);
      formData.append("narrative", uploadNarrative);
      if (replaceDocId) {
        formData.append("replaceDocumentId", replaceDocId);
      }
      if (uploadFile) {
        formData.append("file", uploadFile);
      }

      const res = await fetch("/api/epss/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || "Gagal mengunggah bukti dukung.");
        setUploadSubmitting(false);
        return;
      }

      setUploadSuccess(data.message);
      setUploadFile(null);
      router.refresh();
      setTimeout(() => {
        setUploadModalIndicator(null);
      }, 900);
    } catch {
      setUploadError("Terjadi kesalahan jaringan saat mengunggah berkas.");
    } finally {
      setUploadSubmitting(false);
    }
  }

  async function handleDeleteDocument(docId: string) {
    const res = await fetch(`/api/epss/upload?documentId=${docId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      router.refresh();
      setUploadModalIndicator(null);
    }
  }

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewModalIndicator) return;

    setReviewSubmitting(true);
    setReviewMessage(null);
    try {
      const res = await fetch("/api/epss/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opdId: selectedOpd.id,
          indicatorId: reviewModalIndicator.id,
          periodYear: selectedYear,
          maturityScore: reviewScore,
          status: reviewStatus,
          reviewerNotes: reviewNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReviewMessage(data.message);
        router.refresh();
        setTimeout(() => {
          setReviewModalIndicator(null);
        }, 800);
      }
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function handleInlineQuickScore(
    indicatorId: string,
    newScore: number
  ) {
    setInlineSavingId(indicatorId);
    try {
      await fetch("/api/epss/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          opdId: selectedOpd.id,
          indicatorId,
          periodYear: selectedYear,
          maturityScore: newScore,
          status: "TERVERIFIKASI",
          reviewerNotes: `Skor Tingkat Kematangan Level ${newScore} ditetapkan oleh Pembina Sektoral BPS.`,
        }),
      });
      router.refresh();
    } finally {
      setInlineSavingId(null);
    }
  }

  async function handleClearOpdEpss() {
    setClearingOpdEpss(true);
    setClearOpdError(null);
    try {
      const res = await fetch(
        `/api/epss/upload?action=clear-opd&opdId=${encodeURIComponent(
          selectedOpd.id
        )}&periodYear=${encodeURIComponent(String(selectedYear))}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setClearOpdError(data.error || "Gagal mengosongkan isian EPSS OPD.");
        return;
      }
      setShowClearOpdModal(false);
      setClearOpdNotice(
        data.message || `Isian EPSS ${selectedOpd.shortName} berhasil dikosongkan.`
      );
      router.refresh();
    } catch {
      setClearOpdError("Gagal menghubungi peladen. Periksa koneksi Anda.");
    } finally {
      setClearingOpdEpss(false);
    }
  }

  function openIndicatorExampleModal(ind: SerializedIndicator) {
    setExampleModalIndicator(ind);
    setExampleTitle("");
    setExampleDesc("");
    setExampleFile(null);
    setExampleFeedback(null);
  }

  async function handleUploadIndicatorExample(e: React.FormEvent) {
    e.preventDefault();
    if (!exampleModalIndicator) return;

    if (!exampleFile) {
      setExampleFeedback({
        type: "error",
        text: "Pilih berkas contoh (.pdf, .docx, .xlsx, .pptx, .zip) terlebih dahulu.",
      });
      return;
    }

    if (exampleFile.size > 10 * 1024 * 1024) {
      setExampleFeedback({
        type: "error",
        text: `Ukuran berkas (${formatBytes(
          exampleFile.size
        )}) melebihi batas maksimum 10 MB.`,
      });
      return;
    }

    setUploadingExample(true);
    setExampleFeedback(null);
    try {
      const formData = new FormData();
      formData.append("indicatorId", exampleModalIndicator.id);
      formData.append("title", exampleTitle);
      formData.append("description", exampleDesc);
      formData.append("file", exampleFile);

      const res = await fetch("/api/epss/examples", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setExampleFeedback({
          type: "error",
          text: data.error || "Gagal mengunggah contoh file indikator.",
        });
        return;
      }

      setExampleFeedback({
        type: "success",
        text:
          data.message ||
          "Contoh file bukti berhasil ditambahkan untuk semua OPD.",
      });
      setExampleFile(null);
      router.refresh();
      setTimeout(() => {
        setExampleModalIndicator(null);
        setExampleFeedback(null);
      }, 850);
    } catch {
      setExampleFeedback({
        type: "error",
        text: "Terjadi gangguan jaringan saat mengunggah berkas contoh.",
      });
    } finally {
      setUploadingExample(false);
    }
  }

  async function handleDeleteIndicatorExample(ex: SerializedIndicatorExample) {
    if (
      !window.confirm(
        `Hapus contoh file "${ex.title}" dari indikator ini? Perubahan berlaku untuk semua OPD.`
      )
    ) {
      return;
    }
    setDeletingExampleId(ex.id);
    try {
      const res = await fetch(
        `/api/epss/examples?id=${encodeURIComponent(ex.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        window.alert(data.error || "Gagal menghapus contoh file.");
      }
    } finally {
      setDeletingExampleId(null);
    }
  }

  function handleExportCsv() {
    const rows: string[] = [
      "Kode Domain,Nama Domain,Kode Aspek,Nama Aspek,Kode Indikator,Nama Indikator,Bobot IPS (%),Status,Skor Mandiri OPD,Skor Kematangan BPS,Jumlah Bukti,Catatan Pembina",
    ];
    for (const dom of domains) {
      for (const asp of dom.aspects) {
        for (const ind of asp.indicators) {
          const sub = ind.submission;
          rows.push(
            `"${dom.code}","${dom.name}","${asp.code}","${asp.name}","${
              ind.code
            }","${ind.name.replace(/"/g, '""')}","${ind.totalWeight}","${
              sub?.status || "BELUM_DIISI"
            }","${sub?.selfScore || "-"}","${sub?.maturityScore || "-"}","${
              sub?.documents.length || 0
            }","${(sub?.reviewerNotes || "").replace(/"/g, '""')}"`
          );
        }
      }
    }
    const blob = new Blob([rows.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap_EPSS_${selectedOpd.shortName.replace(
      /\s+/g,
      "_"
    )}_${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Compute domain-level summary rows for Figma 4:3744 ("Tabel kebutuhan bukti")
  const domainSummaryRows = domains.map((dom) => {
    const allInds = dom.aspects.flatMap((a) => a.indicators);
    const totalInds = allInds.length;
    const filledInds = allInds.filter(
      (i) => i.submission && i.submission.status !== "BELUM_DIISI"
    ).length;
    const verifiedInds = allInds.filter(
      (i) => i.submission?.status === "TERVERIFIKASI"
    ).length;
    const docsCount = allInds.reduce(
      (acc, i) => acc + (i.submission?.documents.length || 0),
      0
    );
    const pct = totalInds > 0 ? Math.round((filledInds / totalInds) * 100) : 0;
    const firstInd = allInds[0];
    const firstDoc = allInds.flatMap((i) => i.submission?.documents || [])[0];

    return {
      domain: dom,
      totalInds,
      filledInds,
      verifiedInds,
      docsCount,
      pct,
      firstInd,
      firstDoc,
    };
  });

  const filteredDomainTree = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return domains
      .filter(
        (dom) => selectedDomainFilter === "ALL" || dom.code === selectedDomainFilter
      )
      .map((dom) => {
        const filteredAspects = dom.aspects
          .map((asp) => {
            const indicators = asp.indicators.filter((ind) => {
              const status = ind.submission?.status || "BELUM_DIISI";
              const matchStatus =
                selectedStatusFilter === "ALL" || status === selectedStatusFilter;
              const matchQuery =
                !q ||
                ind.code.includes(q) ||
                ind.name.toLowerCase().includes(q) ||
                asp.name.toLowerCase().includes(q);
              return matchStatus && matchQuery;
            });

            const allAspIndicators = asp.indicators;
            const aspTotal = allAspIndicators.length;
            const aspFilled = allAspIndicators.filter(
              (i) => i.submission && i.submission.status !== "BELUM_DIISI"
            ).length;
            const aspVerified = allAspIndicators.filter(
              (i) => i.submission?.status === "TERVERIFIKASI"
            ).length;
            const aspDocs = allAspIndicators.reduce(
              (acc, i) => acc + (i.submission?.documents.length || 0),
              0
            );
            const avgAspSelf = calculateWeightedGroupIndex(
              allAspIndicators.map((i) => ({
                totalWeight: i.totalWeight,
                score: getSelfEvidenceScore(
                  i.submission
                    ? {
                        selfScore: i.submission.selfScore,
                        maturityScore: i.submission.maturityScore,
                        status: i.submission.status,
                        documentsCount: i.submission.documents.length,
                      }
                    : null
                ),
              })),
              2
            );
            const avgAspBps = calculateWeightedGroupIndex(
              allAspIndicators.map((i) => ({
                totalWeight: i.totalWeight,
                score: getBpsIndicatorScore(
                  i.submission
                    ? {
                        selfScore: i.submission.selfScore,
                        maturityScore: i.submission.maturityScore,
                        status: i.submission.status,
                        documentsCount: i.submission.documents.length,
                      }
                    : null
                ),
              })),
              2
            );

            return {
              ...asp,
              indicators,
              aspTotal,
              aspFilled,
              aspVerified,
              aspDocs,
              avgAspSelf,
              avgAspBps,
            };
          })
          .filter((asp) => asp.indicators.length > 0);

        const allDomInds = dom.aspects.flatMap((a) => a.indicators);
        const domFilledCount = allDomInds.filter(
          (i) => i.submission && i.submission.status !== "BELUM_DIISI"
        ).length;
        const domVerifiedCount = allDomInds.filter(
          (i) => i.submission?.status === "TERVERIFIKASI"
        ).length;
        const domDocsCount = allDomInds.reduce(
          (acc, i) => acc + (i.submission?.documents.length || 0),
          0
        );
        const avgDomSelf = calculateWeightedGroupIndex(
          allDomInds.map((i) => ({
            totalWeight: i.totalWeight,
            score: getSelfEvidenceScore(
              i.submission
                ? {
                    selfScore: i.submission.selfScore,
                    maturityScore: i.submission.maturityScore,
                    status: i.submission.status,
                    documentsCount: i.submission.documents.length,
                  }
                : null
            ),
          })),
          2
        );
        const avgDomBps = calculateWeightedGroupIndex(
          allDomInds.map((i) => ({
            totalWeight: i.totalWeight,
            score: getBpsIndicatorScore(
              i.submission
                ? {
                    selfScore: i.submission.selfScore,
                    maturityScore: i.submission.maturityScore,
                    status: i.submission.status,
                    documentsCount: i.submission.documents.length,
                  }
                : null
            ),
          })),
          2
        );

        return {
          dom,
          filteredAspects,
          allDomInds,
          domFilledCount,
          domVerifiedCount,
          domDocsCount,
          avgDomSelf,
          avgDomBps,
        };
      })
      .filter((entry) => entry.filteredAspects.length > 0);
  }, [domains, selectedDomainFilter, selectedStatusFilter, searchQuery]);

  function renderStatusBadge(status?: string) {
    const cls =
      "justify-center whitespace-normal px-2 py-0.5 text-center text-[10.5px] leading-tight";
    switch (status) {
      case "TERVERIFIKASI":
        return (
          <Badge variant="success" className={cls}>
            Terverifikasi
          </Badge>
        );
      case "MENUNGGU_PERIKSA":
        return (
          <Badge variant="warning" className={cls}>
            Menunggu Periksa
          </Badge>
        );
      case "REVISI":
        return (
          <Badge variant="destructive" className={cls}>
            Perlu Revisi
          </Badge>
        );
      case "DRAF":
        return (
          <Badge variant="secondary" className={cls}>
            Draf Mandiri
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className={cls}>
            Belum Diisi
          </Badge>
        );
    }
  }

  return (
    <div className="mx-auto max-w-[1360px] space-y-5">
      {/* Header 1 Baris: Judul + Periode + Ekspor */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            Penilaian EPSS
          </h1>
          <p className="mt-0.5 truncate text-[12px] text-slate-500 dark:text-slate-400">
            {selectedOpd.name} · Periode {selectedYear}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchableSelect
            ariaLabel="Pilih periode EPSS"
            value={String(selectedYear)}
            onChange={(val) => handleYearChange(Number(val))}
            searchPlaceholder="Cari periode..."
            className="w-[175px]"
            triggerClassName="h-[36px] px-3 text-[12.5px] font-medium"
            popoverMinWidth={210}
            options={periods.map((p) => ({
              value: String(p.year),
              label: p.isActive
                ? `Periode ${p.year} (Aktif)`
                : `Periode ${p.year}`,
              description: p.status === "SELESAI" ? "Arsip selesai" : p.label,
            }))}
          />

          {isRealSuperadmin && (
            <Link
              href="/dashboard/users?tab=periods"
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#142b45] transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              title="Kelola daftar periode & tetapkan periode EPSS aktif"
            >
              <span>Atur Periode</span>
            </Link>
          )}

          {canUpload && firstIndicator && (
            <button
              type="button"
              onClick={() => setEpssTourReplayCount((c) => c + 1)}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-[#087f80]/30 bg-teal-50/70 px-3 text-[12.5px] font-medium text-[#087f80] transition hover:bg-teal-50 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950/70"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Panduan Unggah</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Ekspor CSV</span>
          </button>

          {effectiveRole === "SUPERADMIN" && (
            <button
              type="button"
              disabled={
                selectedOpd.filledCount === 0 && selectedOpd.documentCount === 0
              }
              onClick={() => {
                setClearOpdError(null);
                setShowClearOpdModal(true);
              }}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-rose-200 bg-rose-50/80 px-3 text-[12.5px] font-medium text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              title={`Kosongkan seluruh isian EPSS ${selectedOpd.shortName}`}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Kosongkan EPSS</span>
            </button>
          )}
        </div>
      </div>

      {clearOpdNotice && (
        <div className="flex items-center justify-between gap-2 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{clearOpdNotice}</span>
          <button
            type="button"
            onClick={() => setClearOpdNotice(null)}
            className="rounded p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Pemilih OPD Ringkas (Searchable Select untuk Pembina, Superadmin & Walidata) */}
      {canSelectOpd && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <div className="w-full sm:w-[360px]">
              <SearchableSelect
                ariaLabel="Pilih OPD sasaran EPSS"
                value={selectedOpd.id}
                onChange={handleOpdChange}
                leadingIcon={<Building2 className="h-4 w-4 text-[#1557b0]" />}
                placeholder="Pilih atau cari OPD..."
                searchPlaceholder="Cari nama, singkatan, atau kode OPD..."
                triggerClassName="h-[38px] px-3 text-[13px] font-semibold"
                popoverMinWidth={360}
                options={allOpdSummaries.map((opd) => ({
                  value: opd.id,
                  label: `${opd.shortName} · IPS ${opd.estimatedIps}`,
                  description: `${opd.name} (${opd.filledCount}/38 terisi · ${
                    opd.verifiedCount
                  } selesai${
                    opd.waitingCount > 0 ? ` · ${opd.waitingCount} antre` : ""
                  })`,
                  keywords: [opd.name, opd.shortName, opd.code],
                }))}
              />
            </div>

            {effectiveRole === "WALIDATA" && (
              <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11.5px] font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                Mode Walidata · Dapat melengkapi bukti dukung untuk OPD terpilih
              </span>
            )}
          </div>

          <span className="text-[12px] text-slate-400">
            {allOpdSummaries.length} OPD terdaftar
          </span>
        </div>
      )}

      {/* Kartu Ringkas Kegiatan Lokus Penilaian EPSS (1 Nama Kegiatan per OPD) */}
      <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900">
        {!editingLocus ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#10345b] dark:text-blue-300">
                <Target className="h-3.5 w-3.5 text-[#087f80]" />
                <span>Kegiatan Lokus yang Dinilai EPSS</span>
              </div>

              {selectedOpd.activity1Name ? (
                <p className="text-[13.5px] font-semibold text-[#142b45] dark:text-slate-100">
                  {selectedOpd.activity1Name}
                </p>
              ) : (
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400">
                  Belum ada nama kegiatan lokus EPSS yang dimasukkan untuk{" "}
                  <span className="font-medium text-[#142b45] dark:text-slate-200">
                    {selectedOpd.shortName}
                  </span>
                  .
                </p>
              )}

              {locusFeedback && (
                <p
                  className={`text-[12px] font-medium ${
                    locusFeedback.type === "success"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {locusFeedback.text}
                </p>
              )}
            </div>

            {canEditLocus && (
              <button
                type="button"
                onClick={() => {
                  setLocusActivity(selectedOpd.activity1Name || "");
                  setLocusFeedback(null);
                  setEditingLocus(true);
                }}
                className={`inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-[8px] px-3 text-[12px] font-semibold transition ${
                  selectedOpd.activity1Name
                    ? "border border-slate-200 bg-white text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    : "bg-[#087f80] text-white hover:bg-[#066667]"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>
                  {selectedOpd.activity1Name
                    ? "Ubah Kegiatan"
                    : "Isi Kegiatan Lokus"}
                </span>
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSaveLocus} className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#10345b] dark:text-blue-300">
                <Target className="h-3.5 w-3.5 text-[#087f80]" />
                <span>
                  Atur Nama Kegiatan Lokus EPSS · {selectedOpd.shortName}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingLocus(false);
                  setLocusFeedback(null);
                }}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup edit lokus"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {locusFeedback && locusFeedback.type === "error" && (
              <p className="text-[12px] font-medium text-rose-600 dark:text-rose-400">
                {locusFeedback.text}
              </p>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="epss-locus-activity"
                  className="block text-[12px] font-medium text-slate-600 dark:text-slate-300"
                >
                  Nama Kegiatan Lokus
                </label>
                <input
                  id="epss-locus-activity"
                  type="text"
                  required
                  value={locusActivity}
                  onChange={(e) => setLocusActivity(e.target.value)}
                  placeholder="Contoh: Kompilasi Data Profil Kesehatan Kab. Berau"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 bg-white px-3 text-[13px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={savingLocus}
                  onClick={() => {
                    setEditingLocus(false);
                    setLocusFeedback(null);
                  }}
                  className="h-[38px] rounded-[8px] px-3.5 text-[12px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingLocus}
                  className="h-[38px] rounded-[8px] bg-[#10345b] px-4 text-[12px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50 dark:bg-[#1557b0]"
                >
                  {savingLocus ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* Strip Metrik Ringkas (4 Angka Utama OPD Aktif) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900"
          title="Dihitung berbobot terhadap seluruh 38 indikator EPSS (total bobot 100%). Indikator tanpa bukti dukung bernilai 0."
        >
          {(() => {
            const numericIps = Number(
              selectedOpd.estimatedIps.replace(",", ".")
            );
            const pred = getIpsPredicate(
              Number.isFinite(numericIps) ? numericIps : 0
            );
            return (
              <>
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="text-slate-500 dark:text-slate-400">
                    Estimasi IPS
                  </span>
                  <span className={`font-semibold ${pred.textClass}`}>
                    {selectedOpd.ipsPredicate || pred.label}
                  </span>
                </div>
                <p className="mt-1 text-[22px] font-semibold text-[#10345b] dark:text-blue-300">
                  {selectedOpd.estimatedIps}
                </p>
              </>
            );
          })()}
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500 dark:text-slate-400">Kelengkapan</span>
            <span className="text-slate-400">{selectedOpd.filledCount}/38</span>
          </div>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {selectedOpd.completionPct}%
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500 dark:text-slate-400">Terverifikasi</span>
            {selectedOpd.waitingCount > 0 && (
              <span className="text-amber-600 dark:text-amber-400">
                {selectedOpd.waitingCount} antre
              </span>
            )}
          </div>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {selectedOpd.verifiedCount}/38
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            Berkas Bukti
          </p>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {selectedOpd.documentCount}
          </p>
        </div>
      </div>

      {/* Tabel Bertingkat (Domain ▸ Aspek ▸ Indikator) */}
      <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
        {/* Bilah Kontrol Atas */}
        <div
          data-epss-tour="epss-controls"
          className="border-b border-slate-200/90 p-3.5 dark:border-slate-800"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari indikator..."
                  className="h-[34px] w-[200px] rounded-[8px] border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-[12.5px] focus:border-[#1557b0] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <SearchableSelect
                ariaLabel="Filter status indikator"
                value={selectedStatusFilter}
                onChange={setSelectedStatusFilter}
                searchPlaceholder="Cari status..."
                className="w-[175px]"
                triggerClassName="h-[34px] bg-slate-50/70 px-2.5 text-[12.5px] font-medium dark:bg-slate-800"
                popoverMinWidth={190}
                options={[
                  { value: "ALL", label: "Semua Status" },
                  { value: "TERVERIFIKASI", label: "Terverifikasi" },
                  { value: "MENUNGGU_PERIKSA", label: "Menunggu Periksa" },
                  { value: "REVISI", label: "Perlu Revisi" },
                  { value: "BELUM_DIISI", label: "Belum Diisi" },
                ]}
              />
            </div>

            {/* Kontrol Buka/Tutup Tingkatan Hierarki */}
            <div className="inline-flex items-center rounded-[8px] border border-slate-200 bg-slate-50 p-0.5 text-[11.5px] font-medium dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={collapseToDomains}
                className={`rounded-[6px] px-2.5 py-1 transition ${
                  activeHierarchyLevel === 1
                    ? "bg-white text-[#142b45] shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-[#142b45] dark:text-slate-400"
                }`}
              >
                Domain
              </button>
              <button
                type="button"
                onClick={collapseToAspects}
                className={`rounded-[6px] px-2.5 py-1 transition ${
                  activeHierarchyLevel === 2
                    ? "bg-white text-[#142b45] shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-[#142b45] dark:text-slate-400"
                }`}
              >
                Aspek
              </button>
              <button
                type="button"
                onClick={expandAllHierarchy}
                className={`rounded-[6px] px-2.5 py-1 transition ${
                  activeHierarchyLevel === 3
                    ? "bg-white text-[#142b45] shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 hover:text-[#142b45] dark:text-slate-400"
                }`}
              >
                Indikator
              </button>
            </div>
          </div>

          {/* Pill Tabs Filter Cepat Domain */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedDomainFilter("ALL")}
              className={`inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 text-[11.5px] font-medium transition ${
                selectedDomainFilter === "ALL"
                  ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-600 dark:bg-blue-600"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              <span>Semua</span>
              <span className="opacity-75">{selectedOpd.filledCount}/38</span>
            </button>

            {domainSummaryRows.map((row) => {
              const isActive = selectedDomainFilter === row.domain.code;
              return (
                <button
                  key={row.domain.id}
                  type="button"
                  onClick={() => setSelectedDomainFilter(row.domain.code)}
                  className={`inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 text-left text-[11.5px] font-medium transition ${
                    isActive
                      ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-600 dark:bg-blue-600"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  <span>
                    D{row.domain.code}: {row.domain.name}
                  </span>
                  <span className="opacity-75">
                    {row.filledInds}/{row.totalInds}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tampilan Tabel Desktop/Laptop (≥ 1024px): table-fixed tanpa scroll samping */}
        <div className="hidden lg:block">
          <table className="w-full table-fixed border-collapse text-left text-[12.5px]">
            <thead>
              {/* Baris Header 1: Pengelompokan Kolom Utama */}
              <tr className="border-b border-white/15 bg-[#10345b] text-[10.5px] font-bold uppercase tracking-wider text-white">
                <th
                  rowSpan={2}
                  className="border-r border-white/15 px-3.5 py-2.5 align-middle"
                >
                  Hierarki Evaluasi EPSS (Domain ▸ Aspek ▸ Indikator)
                </th>
                <th
                  rowSpan={2}
                  className="hidden w-[60px] border-r border-white/15 px-2 py-2.5 text-center align-middle xl:table-cell"
                >
                  Bobot
                </th>
                <th
                  colSpan={2}
                  className="border-b border-r border-white/15 bg-[#142b45] px-2.5 py-1.5 text-center"
                >
                  Pemenuhan Bukti Dukung OPD
                </th>
                <th
                  rowSpan={2}
                  className="w-[152px] border-r border-white/15 bg-[#087f80] px-2.5 py-2.5 text-center align-middle xl:w-[168px]"
                >
                  Tingkat Kematangan
                </th>
                <th
                  rowSpan={2}
                  className="w-[88px] px-2.5 py-2.5 text-center align-middle xl:w-[98px]"
                >
                  Aksi
                </th>
              </tr>

              {/* Baris Header 2: Sub-Kolom Bukti Dukung */}
              <tr className="border-b border-[#cbd5e1] bg-[#f1f5f9] text-[10.5px] font-bold uppercase tracking-wider text-[#142b45] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <th className="w-[148px] border-r border-[#e1e8f0] px-2.5 py-1.5 dark:border-slate-700 xl:w-[190px] 2xl:w-[225px]">
                  Berkas Dokumen
                </th>
                <th className="w-[100px] border-r border-[#e1e8f0] px-2 py-1.5 text-center dark:border-slate-700 xl:w-[114px]">
                  Status
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
              {filteredDomainTree.map(
                ({
                  dom,
                  filteredAspects,
                  allDomInds,
                  domFilledCount,
                  domVerifiedCount,
                  domDocsCount,
                  avgDomSelf,
                  avgDomBps,
                }) => {
                  const isDomainExpanded = expandedDomains[dom.code] ?? true;

                  return (
                    <React.Fragment key={dom.id}>
                      {/* TINGKAT 1: BARIS DOMAIN */}
                      <tr
                        onClick={() =>
                          setExpandedDomains((prev) => ({
                            ...prev,
                            [dom.code]: !isDomainExpanded,
                          }))
                        }
                        className="cursor-pointer bg-[#10345b]/95 text-white transition hover:bg-[#10345b] dark:bg-slate-800 dark:hover:bg-slate-750"
                      >
                        <td className="border-r border-white/10 px-3.5 py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isDomainExpanded ? (
                              <ChevronDown className="h-4 w-4 shrink-0 text-[#90dfd7]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 shrink-0 text-[#90dfd7]" />
                            )}
                            <span className="rounded bg-[#087f80] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                              DOMAIN {dom.code}
                            </span>
                            <span className="text-[12.5px] font-bold">
                              {dom.name}
                            </span>
                            <span className="text-[11px] text-[#acc5df]">
                              ({dom.aspects.length} Aspek · {allDomInds.length}{" "}
                              Ind.)
                            </span>
                            <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#90dfd7] xl:hidden">
                              {dom.weight}%
                            </span>
                          </div>
                        </td>
                        <td className="hidden border-r border-white/10 px-2 py-2.5 text-center font-mono text-[11.5px] font-bold text-[#90dfd7] xl:table-cell">
                          {dom.weight}%
                        </td>
                        <td className="border-r border-white/10 px-2.5 py-2.5 text-[11.5px] text-[#acc5df]">
                          <span className="font-semibold text-white">
                            {domDocsCount}
                          </span>{" "}
                          berkas ({domFilledCount}/{allDomInds.length})
                        </td>
                        <td className="border-r border-white/10 px-2 py-2.5 text-center">
                          <span className="inline-block rounded-full bg-white/15 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                            {domVerifiedCount}/{allDomInds.length} Verif.
                          </span>
                        </td>
                        <td className="border-r border-white/10 px-2.5 py-2.5 font-mono text-[11px]">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[#acc5df]">
                              Mandiri:{" "}
                              <strong className="text-white">
                                {avgDomSelf}
                              </strong>
                            </span>
                            <span className="font-bold text-[#90dfd7]">
                              BPS: {avgDomBps}
                            </span>
                          </div>
                        </td>
                        <td className="px-2.5 py-2.5 text-center text-[11px] font-medium text-[#acc5df]">
                          {isDomainExpanded ? "Tutup ▴" : "Buka ▾"}
                        </td>
                      </tr>

                      {/* TINGKAT 2: BARIS ASPEK */}
                      {isDomainExpanded &&
                        filteredAspects.map((asp) => {
                          const isAspectExpanded =
                            expandedAspects[asp.id] ?? true;

                          return (
                            <React.Fragment key={asp.id}>
                              <tr
                                onClick={() =>
                                  setExpandedAspects((prev) => ({
                                    ...prev,
                                    [asp.id]: !isAspectExpanded,
                                  }))
                                }
                                className="cursor-pointer bg-[#ebf3ff]/75 text-[#10345b] transition hover:bg-[#dbeafe]/80 dark:bg-slate-800/70 dark:text-blue-200 dark:hover:bg-slate-800"
                              >
                                <td className="border-r border-[#e1e8f0] py-2 pl-4 pr-3 dark:border-slate-700 xl:pl-6">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {isAspectExpanded ? (
                                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#1557b0] dark:text-blue-400" />
                                    ) : (
                                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#1557b0] dark:text-blue-400" />
                                    )}
                                    <span className="rounded bg-[#1557b0]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#1557b0] dark:bg-blue-900/60 dark:text-blue-300">
                                      Aspek {asp.code}
                                    </span>
                                    <span className="text-[12px] font-bold">
                                      {asp.name}
                                    </span>
                                    <span className="text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                                      ({asp.aspTotal})
                                    </span>
                                    <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300 xl:hidden">
                                      {asp.weight}%
                                    </span>
                                  </div>
                                </td>
                                <td className="hidden border-r border-[#e1e8f0] px-2 py-2 text-center font-mono text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300 xl:table-cell">
                                  {asp.weight}%
                                </td>
                                <td className="border-r border-[#e1e8f0] px-2.5 py-2 text-[11px] text-slate-600 dark:border-slate-700 dark:text-slate-300">
                                  {asp.aspDocs} berkas ({asp.aspFilled}/
                                  {asp.aspTotal})
                                </td>
                                <td className="border-r border-[#e1e8f0] px-2 py-2 text-center text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300">
                                  {asp.aspVerified}/{asp.aspTotal} selesai
                                </td>
                                <td className="border-r border-[#e1e8f0] px-2.5 py-2 font-mono text-[10.5px] dark:border-slate-700">
                                  <div className="flex flex-col gap-0.5">
                                    <span className="text-slate-600 dark:text-slate-300">
                                      Mandiri:{" "}
                                      <strong>{asp.avgAspSelf}</strong>
                                    </span>
                                    <span className="font-semibold text-[#087f80] dark:text-teal-400">
                                      BPS: {asp.avgAspBps}
                                    </span>
                                  </div>
                                </td>
                                <td className="px-2.5 py-2 text-center text-[11px] font-medium text-[#1557b0] dark:text-blue-400">
                                  {isAspectExpanded ? "Tutup" : "Buka"}
                                </td>
                              </tr>

                              {/* TINGKAT 3: BARIS INDIKATOR */}
                              {isAspectExpanded &&
                                asp.indicators.map((ind) => {
                                  const sub = ind.submission;
                                  const docs = sub?.documents || [];
                                  const officialScore = sub?.maturityScore;
                                  const selfScore = sub?.selfScore;

                                  return (
                                    <tr
                                      key={ind.id}
                                      className="align-middle bg-white hover:bg-slate-50/90 dark:bg-slate-900 dark:hover:bg-slate-800/40"
                                    >
                                      {/* Kolom 1: Indikator dengan Konektor Pohon Bertingkat */}
                                      <td className="border-r border-[#e1e8f0] py-2.5 pl-6 pr-3 dark:border-slate-800 xl:pl-8">
                                        <div className="flex items-start gap-2">
                                          <span
                                            className="mt-0.5 shrink-0 select-none font-mono text-[11px] text-slate-300 dark:text-slate-600"
                                            aria-hidden="true"
                                          >
                                            └─
                                          </span>
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                              <span className="rounded bg-[#10345b]/10 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#10345b] dark:bg-blue-950 dark:text-blue-300">
                                                {ind.code}
                                              </span>
                                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400 xl:hidden">
                                                {ind.totalWeight.toFixed(2)}%
                                              </span>
                                              <span className="break-words font-semibold text-[#142b45] dark:text-white">
                                                {ind.name}
                                              </span>
                                            </div>

                                            <div className="mt-1 flex flex-wrap items-center gap-2">
                                              <button
                                                type="button"
                                                data-epss-tour={
                                                  ind.id === firstIndicator?.id
                                                    ? "epss-first-rubric"
                                                    : undefined
                                                }
                                                onClick={() =>
                                                  setRubricModalIndicator(ind)
                                                }
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087f80] hover:underline dark:text-teal-400"
                                              >
                                                <Info className="h-3 w-3" />
                                                <span>Rubrik 1–5</span>
                                              </button>

                                              {canReview && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    openIndicatorExampleModal(ind)
                                                  }
                                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
                                                  title="Tambah contoh file bukti (tampil sama untuk semua OPD)"
                                                >
                                                  <Plus className="h-3 w-3" />
                                                  <span>Contoh File</span>
                                                </button>
                                              )}

                                              {sub?.reviewerNotes && (
                                                <span
                                                  title={sub.reviewerNotes}
                                                  className="inline-flex max-w-full items-center gap-1 truncate rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
                                                >
                                                  <MessageSquare className="h-2.5 w-2.5 shrink-0" />
                                                  <span className="truncate">
                                                    Pembina: {sub.reviewerNotes}
                                                  </span>
                                                </span>
                                              )}

                                              {sub?.narrative &&
                                                !sub?.reviewerNotes && (
                                                  <span
                                                    title={sub.narrative}
                                                    className="inline-flex max-w-full items-center gap-1 truncate text-[11px] text-slate-500 dark:text-slate-400"
                                                  >
                                                    <FileText className="h-3 w-3 shrink-0 text-slate-400" />
                                                    <span className="truncate">
                                                      {sub.narrative}
                                                    </span>
                                                  </span>
                                                )}
                                            </div>

                                            {/* Contoh File Bukti per Indikator (seragam untuk seluruh OPD) */}
                                            {ind.examples.length > 0 && (
                                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                {ind.examples.map((ex) => {
                                                  const isPdf =
                                                    ex.mimeType ===
                                                      "application/pdf" ||
                                                    ex.originalName
                                                      .toLowerCase()
                                                      .endsWith(".pdf");
                                                  return (
                                                    <div
                                                      key={ex.id}
                                                      className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-teal-200/80 bg-teal-50/60 px-2 py-0.5 text-[10.5px] dark:border-teal-900/60 dark:bg-teal-950/30"
                                                      title={
                                                        ex.description ||
                                                        `Contoh file: ${ex.originalName} (${formatBytes(
                                                          ex.fileSize
                                                        )})`
                                                      }
                                                    >
                                                      <BookOpen className="h-3 w-3 shrink-0 text-[#087f80] dark:text-teal-400" />
                                                      {isPdf ? (
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            setPreviewDoc({
                                                              id: ex.id,
                                                              originalName:
                                                                ex.originalName,
                                                              filePath:
                                                                ex.filePath,
                                                              mimeType:
                                                                ex.mimeType,
                                                              fileSize:
                                                                ex.fileSize,
                                                              targetLevel: 0,
                                                              pageNumber: null,
                                                              description:
                                                                ex.description,
                                                              indicatorCode:
                                                                ind.code,
                                                              indicatorName: `Contoh: ${ex.title}`,
                                                              opdName:
                                                                "Contoh Bukti Dukung (Seluruh OPD)",
                                                            })
                                                          }
                                                          className="min-w-0 truncate font-medium text-[#087f80] hover:underline dark:text-teal-300"
                                                        >
                                                          Contoh: {ex.title}
                                                        </button>
                                                      ) : (
                                                        <a
                                                          href={ex.filePath}
                                                          download={
                                                            ex.originalName
                                                          }
                                                          className="min-w-0 truncate font-medium text-[#087f80] hover:underline dark:text-teal-300"
                                                        >
                                                          Contoh: {ex.title}
                                                        </a>
                                                      )}
                                                      <a
                                                        href={ex.filePath}
                                                        download={
                                                          ex.originalName
                                                        }
                                                        className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                                        title={`Unduh ${ex.originalName} (${formatBytes(
                                                          ex.fileSize
                                                        )})`}
                                                      >
                                                        <Download className="h-3 w-3" />
                                                      </a>
                                                      {canReview && (
                                                        <button
                                                          type="button"
                                                          disabled={
                                                            deletingExampleId ===
                                                            ex.id
                                                          }
                                                          onClick={() =>
                                                            handleDeleteIndicatorExample(
                                                              ex
                                                            )
                                                          }
                                                          className="shrink-0 text-rose-400 hover:text-rose-600 disabled:opacity-40"
                                                          title="Hapus contoh file"
                                                        >
                                                          <Trash2 className="h-3 w-3" />
                                                        </button>
                                                      )}
                                                    </div>
                                                  );
                                                })}
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      </td>

                                      {/* Kolom 2: Bobot Indikator (xl+) */}
                                      <td className="hidden border-r border-[#e1e8f0] px-2 py-2.5 text-center font-mono text-[11px] text-slate-500 dark:border-slate-800 xl:table-cell">
                                        {ind.totalWeight.toFixed(2)}%
                                      </td>

                                      {/* Kolom 3: Berkas Dokumen */}
                                      <td className="border-r border-[#e1e8f0] px-2.5 py-2.5 dark:border-slate-800">
                                        {docs.length > 0 ? (
                                          <div className="space-y-1">
                                            {docs.map((doc) => (
                                              <div
                                                key={doc.id}
                                                className="flex min-w-0 items-center justify-between gap-1 rounded-[6px] border border-[#e1e8f0] bg-[#f8fafc] px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
                                              >
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setPreviewDoc({
                                                      id: doc.id,
                                                      originalName:
                                                        doc.originalName,
                                                      filePath: doc.filePath,
                                                      mimeType: doc.mimeType,
                                                      fileSize: doc.fileSize,
                                                      targetLevel:
                                                        doc.targetLevel,
                                                      pageNumber:
                                                        doc.pageNumber,
                                                      description:
                                                        doc.description,
                                                      indicatorCode: ind.code,
                                                      indicatorName: ind.name,
                                                      opdName: selectedOpd.name,
                                                    })
                                                  }
                                                  className="flex min-w-0 flex-1 items-center gap-1 text-left text-[11px] font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
                                                  title={`Pratinjau: ${doc.originalName}${
                                                    doc.uploadedByRole ===
                                                    "WALIDATA"
                                                      ? ` · Diunggah Walidata (${doc.uploadedByName || "Walidata"})`
                                                      : ""
                                                  }`}
                                                >
                                                  <Eye className="h-3 w-3 shrink-0" />
                                                  <span className="truncate">
                                                    {doc.originalName}
                                                  </span>
                                                </button>
                                                <div className="flex shrink-0 items-center gap-1">
                                                  {doc.uploadedByRole ===
                                                    "WALIDATA" && (
                                                    <span
                                                      title={`Diunggah oleh Walidata (${doc.uploadedByName || "Walidata"})`}
                                                      className="rounded bg-amber-100 px-1 py-0.5 text-[9px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                                                    >
                                                      WD
                                                    </span>
                                                  )}
                                                  <a
                                                    href={doc.filePath}
                                                    download={doc.originalName}
                                                    className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                                    title={`Unduh (${formatBytes(
                                                      doc.fileSize
                                                    )})`}
                                                  >
                                                    <Download className="h-3 w-3" />
                                                  </a>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <span className="text-[11px] text-slate-400">
                                            Belum ada berkas
                                          </span>
                                        )}
                                      </td>

                                      {/* Kolom 4: Status Verifikasi */}
                                      <td className="border-r border-[#e1e8f0] px-2 py-2.5 text-center dark:border-slate-800">
                                        {renderStatusBadge(sub?.status)}
                                      </td>

                                      {/* Kolom 5: Tingkat Kematangan (Mandiri OPD + Skor Akhir BPS) */}
                                      <td className="border-r border-[#e1e8f0] px-2.5 py-2.5 dark:border-slate-800">
                                        <div className="flex flex-col gap-1.5">
                                          <div className="flex items-center justify-between gap-1 text-[10.5px]">
                                            <span className="text-slate-400">
                                              Mandiri:
                                            </span>
                                            {selfScore ? (
                                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#142b45] dark:bg-slate-800 dark:text-white">
                                                Lvl {selfScore}
                                              </span>
                                            ) : (
                                              <span className="text-slate-400">
                                                -
                                              </span>
                                            )}
                                          </div>

                                          {officialScore ? (
                                            <span
                                              title={
                                                MATURITY_LEVEL_LABELS[
                                                  officialScore
                                                ]?.name
                                              }
                                              className={`inline-flex max-w-full items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-bold ${
                                                MATURITY_LEVEL_LABELS[
                                                  officialScore
                                                ]?.badgeClass || ""
                                              }`}
                                            >
                                              <Award className="h-3 w-3 shrink-0" />
                                              <span className="truncate">
                                                {
                                                  MATURITY_LEVEL_LABELS[
                                                    officialScore
                                                  ]?.name
                                                }
                                              </span>
                                            </span>
                                          ) : (
                                            <span className="text-[10.5px] text-slate-400">
                                              BPS: Belum dinilai
                                            </span>
                                          )}

                                          {canReview && (
                                            <div className="flex items-center gap-1">
                                              {[1, 2, 3, 4, 5].map((lvl) => (
                                                <button
                                                  key={lvl}
                                                  type="button"
                                                  disabled={
                                                    inlineSavingId === ind.id
                                                  }
                                                  onClick={() =>
                                                    handleInlineQuickScore(
                                                      ind.id,
                                                      lvl
                                                    )
                                                  }
                                                  className={`h-5 w-5 rounded text-[10px] font-bold transition ${
                                                    officialScore === lvl
                                                      ? "bg-[#087f80] text-white"
                                                      : "border border-[#e1e8f0] bg-white text-slate-600 hover:border-[#087f80] hover:text-[#087f80] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                  }`}
                                                  title={`Tetapkan Skor BPS Level ${lvl}`}
                                                >
                                                  {lvl}
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </td>

                                      {/* Kolom 6: Aksi (Selalu Terlihat Tanpa Scroll Samping) */}
                                      <td className="px-2 py-2.5">
                                        <div className="flex flex-col items-stretch gap-1.5">
                                          {canUpload && (
                                            <button
                                              type="button"
                                              data-epss-tour={
                                                ind.id === firstIndicator?.id
                                                  ? "epss-first-upload"
                                                  : undefined
                                              }
                                              onClick={() =>
                                                openUploadModal(ind)
                                              }
                                              className={`inline-flex items-center justify-center gap-1 rounded-[6px] px-2 py-1.5 text-[11px] font-semibold transition ${
                                                docs.length > 0
                                                  ? "border border-[#e1e8f0] bg-white text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                                  : "bg-[#10345b] text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                                              }`}
                                            >
                                              <Upload className="h-3 w-3 shrink-0" />
                                              <span>
                                                {docs.length > 0
                                                  ? "Ubah"
                                                  : "Unggah"}
                                              </span>
                                            </button>
                                          )}

                                          {canReview && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openReviewModal(ind)
                                              }
                                              className="inline-flex items-center justify-center gap-1 rounded-[6px] bg-[#087f80] px-2 py-1.5 text-[11px] font-semibold text-white hover:bg-[#066667]"
                                            >
                                              <MessageSquare className="h-3 w-3 shrink-0" />
                                              <span>Nilai</span>
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                            </React.Fragment>
                          );
                        })}
                    </React.Fragment>
                  );
                }
              )}
            </tbody>
          </table>
        </div>

        {/* Tampilan Responsif Tablet & Mobile (< 1024px): Kartu Bertingkat Tanpa Scroll Samping */}
        <div className="divide-y divide-[#e1e8f0] dark:divide-slate-800 lg:hidden">
          {filteredDomainTree.map(
            ({
              dom,
              filteredAspects,
              allDomInds,
              domFilledCount,
              domVerifiedCount,
              domDocsCount,
              avgDomSelf,
              avgDomBps,
            }) => {
              const isDomainExpanded = expandedDomains[dom.code] ?? true;

              return (
                <div key={dom.id}>
                  {/* Header Domain */}
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedDomains((prev) => ({
                        ...prev,
                        [dom.code]: !isDomainExpanded,
                      }))
                    }
                    className="flex w-full items-start justify-between gap-2 bg-[#10345b]/95 px-3.5 py-3 text-left text-white transition hover:bg-[#10345b] dark:bg-slate-800"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isDomainExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#90dfd7]" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0 text-[#90dfd7]" />
                        )}
                        <span className="rounded bg-[#087f80] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          DOMAIN {dom.code}
                        </span>
                        <span className="text-[12.5px] font-bold">
                          {dom.name}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pl-5 text-[11px] text-[#acc5df]">
                        <span>Bobot {dom.weight}%</span>
                        <span>
                          {domDocsCount} berkas ({domFilledCount}/
                          {allDomInds.length})
                        </span>
                        <span>
                          {domVerifiedCount}/{allDomInds.length} verif.
                        </span>
                        <span>
                          Mandiri: <strong className="text-white">{avgDomSelf}</strong> ·{" "}
                          <strong className="text-[#90dfd7]">BPS: {avgDomBps}</strong>
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 pt-0.5 text-[11px] font-medium text-[#acc5df]">
                      {isDomainExpanded ? "Tutup ▴" : "Buka ▾"}
                    </span>
                  </button>

                  {isDomainExpanded && (
                    <div className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
                      {filteredAspects.map((asp) => {
                        const isAspectExpanded =
                          expandedAspects[asp.id] ?? true;

                        return (
                          <div key={asp.id}>
                            {/* Header Aspek */}
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedAspects((prev) => ({
                                  ...prev,
                                  [asp.id]: !isAspectExpanded,
                                }))
                              }
                              className="flex w-full items-center justify-between gap-2 bg-[#ebf3ff]/75 px-3.5 py-2.5 text-left text-[#10345b] transition hover:bg-[#dbeafe]/80 dark:bg-slate-800/70 dark:text-blue-200"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {isAspectExpanded ? (
                                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#1557b0] dark:text-blue-400" />
                                  ) : (
                                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#1557b0] dark:text-blue-400" />
                                  )}
                                  <span className="rounded bg-[#1557b0]/15 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#1557b0] dark:bg-blue-900/60 dark:text-blue-300">
                                    Aspek {asp.code}
                                  </span>
                                  <span className="text-[12px] font-bold">
                                    {asp.name}
                                  </span>
                                </div>
                                <p className="mt-0.5 pl-5 text-[11px] text-slate-500 dark:text-slate-400">
                                  {asp.aspDocs} berkas · {asp.aspVerified}/
                                  {asp.aspTotal} selesai · Mandiri{" "}
                                  {asp.avgAspSelf} · BPS {asp.avgAspBps}
                                </p>
                              </div>
                              <span className="shrink-0 text-[11px] font-medium text-[#1557b0] dark:text-blue-400">
                                {isAspectExpanded ? "Tutup" : "Buka"}
                              </span>
                            </button>

                            {/* Daftar Indikator */}
                            {isAspectExpanded && (
                              <div className="divide-y divide-[#e1e8f0] bg-white dark:divide-slate-800 dark:bg-slate-900">
                                {asp.indicators.map((ind) => {
                                  const sub = ind.submission;
                                  const docs = sub?.documents || [];
                                  const officialScore = sub?.maturityScore;
                                  const selfScore = sub?.selfScore;

                                  return (
                                    <div
                                      key={ind.id}
                                      className="space-y-2.5 px-3.5 py-3"
                                    >
                                      {/* Baris Atas: Kode + Nama Indikator + Aksi Langsung Terlihat */}
                                      <div className="flex items-start justify-between gap-2.5">
                                        <div className="min-w-0 flex-1">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <span className="rounded bg-[#10345b]/10 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-[#10345b] dark:bg-blue-950 dark:text-blue-300">
                                              {ind.code}
                                            </span>
                                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                              {ind.totalWeight.toFixed(2)}%
                                            </span>
                                            {renderStatusBadge(sub?.status)}
                                          </div>
                                          <p className="mt-1 text-[13px] font-semibold text-[#142b45] dark:text-white">
                                            {ind.name}
                                          </p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-1.5">
                                          {canUpload && (
                                            <button
                                              type="button"
                                              data-epss-tour={
                                                ind.id === firstIndicator?.id
                                                  ? "epss-first-upload"
                                                  : undefined
                                              }
                                              onClick={() =>
                                                openUploadModal(ind)
                                              }
                                              className={`inline-flex items-center gap-1 rounded-[6px] px-2.5 py-1.5 text-[11px] font-semibold transition ${
                                                docs.length > 0
                                                  ? "border border-[#e1e8f0] bg-white text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                                  : "bg-[#10345b] text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                                              }`}
                                            >
                                              <Upload className="h-3 w-3" />
                                              <span>
                                                {docs.length > 0
                                                  ? "Ubah"
                                                  : "Unggah"}
                                              </span>
                                            </button>
                                          )}

                                          {canReview && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                openReviewModal(ind)
                                              }
                                              className="inline-flex items-center gap-1 rounded-[6px] bg-[#087f80] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#066667]"
                                            >
                                              <MessageSquare className="h-3 w-3" />
                                              <span>Nilai</span>
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {/* Tautan Rubrik, Contoh File & Catatan */}
                                      <div className="flex flex-wrap items-center gap-2.5">
                                        <button
                                          type="button"
                                          data-epss-tour={
                                            ind.id === firstIndicator?.id
                                              ? "epss-first-rubric"
                                              : undefined
                                          }
                                          onClick={() =>
                                            setRubricModalIndicator(ind)
                                          }
                                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#087f80] hover:underline dark:text-teal-400"
                                        >
                                          <Info className="h-3 w-3" />
                                          <span>Rubrik Level 1–5</span>
                                        </button>

                                        {canReview && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              openIndicatorExampleModal(ind)
                                            }
                                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
                                          >
                                            <Plus className="h-3 w-3" />
                                            <span>Contoh File</span>
                                          </button>
                                        )}

                                        {sub?.reviewerNotes && (
                                          <span
                                            title={sub.reviewerNotes}
                                            className="inline-flex max-w-full items-center gap-1 truncate rounded border border-teal-200 bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300"
                                          >
                                            <MessageSquare className="h-2.5 w-2.5 shrink-0" />
                                            <span className="truncate">
                                              Pembina: {sub.reviewerNotes}
                                            </span>
                                          </span>
                                        )}
                                      </div>

                                      {ind.examples.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-1.5">
                                          {ind.examples.map((ex) => {
                                            const isPdf =
                                              ex.mimeType ===
                                                "application/pdf" ||
                                              ex.originalName
                                                .toLowerCase()
                                                .endsWith(".pdf");
                                            return (
                                              <div
                                                key={ex.id}
                                                className="inline-flex max-w-full items-center gap-1.5 rounded-[6px] border border-teal-200/80 bg-teal-50/60 px-2 py-0.5 text-[11px] dark:border-teal-900/60 dark:bg-teal-950/30"
                                              >
                                                <BookOpen className="h-3 w-3 shrink-0 text-[#087f80] dark:text-teal-400" />
                                                {isPdf ? (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setPreviewDoc({
                                                        id: ex.id,
                                                        originalName:
                                                          ex.originalName,
                                                        filePath: ex.filePath,
                                                        mimeType: ex.mimeType,
                                                        fileSize: ex.fileSize,
                                                        targetLevel: 0,
                                                        pageNumber: null,
                                                        description:
                                                          ex.description,
                                                        indicatorCode: ind.code,
                                                        indicatorName: `Contoh: ${ex.title}`,
                                                        opdName:
                                                          "Contoh Bukti Dukung (Seluruh OPD)",
                                                      })
                                                    }
                                                    className="min-w-0 truncate font-medium text-[#087f80] hover:underline dark:text-teal-300"
                                                  >
                                                    Contoh: {ex.title}
                                                  </button>
                                                ) : (
                                                  <a
                                                    href={ex.filePath}
                                                    download={ex.originalName}
                                                    className="min-w-0 truncate font-medium text-[#087f80] hover:underline dark:text-teal-300"
                                                  >
                                                    Contoh: {ex.title}
                                                  </a>
                                                )}
                                                <a
                                                  href={ex.filePath}
                                                  download={ex.originalName}
                                                  className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                                >
                                                  <Download className="h-3 w-3" />
                                                </a>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}

                                      {/* Grid Ringkas: Berkas Dokumen & Tingkat Kematangan */}
                                      <div className="grid grid-cols-1 gap-2 rounded-[8px] border border-slate-100 bg-slate-50/70 p-2.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-800/40">
                                        <div className="min-w-0 space-y-1">
                                          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                                            Berkas Dokumen
                                          </p>
                                          {docs.length > 0 ? (
                                            docs.map((doc) => (
                                              <div
                                                key={doc.id}
                                                className="flex min-w-0 items-center justify-between gap-1.5 rounded-[6px] border border-[#e1e8f0] bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-800"
                                              >
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setPreviewDoc({
                                                      id: doc.id,
                                                      originalName:
                                                        doc.originalName,
                                                      filePath: doc.filePath,
                                                      mimeType: doc.mimeType,
                                                      fileSize: doc.fileSize,
                                                      targetLevel:
                                                        doc.targetLevel,
                                                      pageNumber:
                                                        doc.pageNumber,
                                                      description:
                                                        doc.description,
                                                      indicatorCode: ind.code,
                                                      indicatorName: ind.name,
                                                      opdName: selectedOpd.name,
                                                    })
                                                  }
                                                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11px] font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
                                                >
                                                  <Eye className="h-3 w-3 shrink-0" />
                                                  <span className="truncate">
                                                    {doc.originalName}
                                                  </span>
                                                </button>
                                                <div className="flex shrink-0 items-center gap-1">
                                                  {doc.uploadedByRole ===
                                                    "WALIDATA" && (
                                                    <span className="rounded bg-amber-100 px-1 py-0.5 text-[9.5px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                                      Walidata
                                                    </span>
                                                  )}
                                                  <a
                                                    href={doc.filePath}
                                                    download={doc.originalName}
                                                    className="shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                                                  >
                                                    <Download className="h-3 w-3" />
                                                  </a>
                                                </div>
                                              </div>
                                            ))
                                          ) : (
                                            <p className="text-[11px] text-slate-400">
                                              Belum ada berkas
                                            </p>
                                          )}
                                        </div>

                                        <div className="space-y-1.5">
                                          <p className="text-[10.5px] font-semibold uppercase tracking-wide text-slate-400">
                                            Tingkat Kematangan
                                          </p>
                                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                            <span className="text-slate-500 dark:text-slate-400">
                                              Mandiri:{" "}
                                              <strong className="font-mono text-[#142b45] dark:text-white">
                                                {selfScore
                                                  ? `Lvl ${selfScore}`
                                                  : "-"}
                                              </strong>
                                            </span>
                                            {officialScore ? (
                                              <span
                                                className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10.5px] font-bold ${
                                                  MATURITY_LEVEL_LABELS[
                                                    officialScore
                                                  ]?.badgeClass || ""
                                                }`}
                                              >
                                                <Award className="h-3 w-3" />
                                                <span>
                                                  {
                                                    MATURITY_LEVEL_LABELS[
                                                      officialScore
                                                    ]?.name
                                                  }
                                                </span>
                                              </span>
                                            ) : (
                                              <span className="text-slate-400">
                                                BPS: Belum dinilai
                                              </span>
                                            )}
                                          </div>

                                          {canReview && (
                                            <div className="flex items-center gap-1">
                                              {[1, 2, 3, 4, 5].map((lvl) => (
                                                <button
                                                  key={lvl}
                                                  type="button"
                                                  disabled={
                                                    inlineSavingId === ind.id
                                                  }
                                                  onClick={() =>
                                                    handleInlineQuickScore(
                                                      ind.id,
                                                      lvl
                                                    )
                                                  }
                                                  className={`h-6 w-6 rounded text-[11px] font-bold transition ${
                                                    officialScore === lvl
                                                      ? "bg-[#087f80] text-white"
                                                      : "border border-[#e1e8f0] bg-white text-slate-600 hover:border-[#087f80] hover:text-[#087f80] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                                  }`}
                                                  title={`Tetapkan Skor BPS Level ${lvl}`}
                                                >
                                                  {lvl}
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Modal 1: Form Ringkas Pengisian & Unggah Bukti Dukung (Operator OPD & Superadmin) */}
      {uploadModalIndicator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-xl rounded-[12px] border border-[#e1e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                  Indikator {uploadModalIndicator.code} · {selectedOpd.shortName}
                  {effectiveRole === "WALIDATA" && (
                    <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                      Diunggah oleh Walidata
                    </span>
                  )}
                </p>
                <h3 className="mt-0.5 text-[16px] font-semibold text-[#142b45] dark:text-white">
                  {uploadModalIndicator.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalIndicator(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {uploadError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {uploadSuccess && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{uploadSuccess}</span>
              </div>
            )}

            {/* Daftar Berkas Terunggah Saat Ini */}
            {uploadModalIndicator.submission &&
              uploadModalIndicator.submission.documents.length > 0 && (
                <div className="mt-4 rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3 dark:border-slate-800 dark:bg-slate-800/50">
                  <p className="text-[12px] font-bold text-[#142b45] dark:text-white">
                    Berkas Bukti Saat Ini:
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {uploadModalIndicator.submission.documents.map((d) => (
                      <div
                        key={d.id}
                        className="flex items-center justify-between gap-2 rounded border border-[#e1e8f0] bg-white px-3 py-1.5 text-[12px] dark:border-slate-700 dark:bg-slate-900"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <FileText className="h-4 w-4 shrink-0 text-[#1557b0]" />
                          <span
                            className="truncate font-semibold"
                            title={d.originalName}
                          >
                            {d.originalName}
                          </span>
                          <span className="shrink-0 text-slate-400">
                            ({formatBytes(d.fileSize)})
                          </span>
                          {d.uploadedByRole === "WALIDATA" && (
                            <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                              Walidata
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setReplaceDocId(
                                replaceDocId === d.id ? "" : d.id
                              )
                            }
                            className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                              replaceDocId === d.id
                                ? "bg-amber-500 text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {replaceDocId === d.id ? "Akan Diganti" : "Ganti"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDocument(d.id)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            title="Hapus Dokumen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            <form
              onSubmit={handleUploadSubmit}
              className="mt-4 space-y-4 text-[13px]"
            >
              {/* Level Mandiri 1-5 & Penjelasan Kriteria */}
              <div data-epss-tour="epss-modal-level" className="space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Klaim Tingkat Kematangan (Level 1–5)
                </label>
                <div className="mt-1.5 grid grid-cols-5 gap-2">
                  {[
                    { lvl: 1, label: "Rintisan" },
                    { lvl: 2, label: "Terkelola" },
                    { lvl: 3, label: "Terdefinisi" },
                    { lvl: 4, label: "Terpadu" },
                    { lvl: 5, label: "Optimum" },
                  ].map((item) => (
                    <button
                      key={item.lvl}
                      type="button"
                      onClick={() => setUploadSelfScore(item.lvl)}
                      className={`flex flex-col items-center rounded-[8px] border p-2 text-center transition ${
                        uploadSelfScore === item.lvl
                          ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-600 dark:bg-blue-600"
                          : "border-slate-200 bg-white text-[#142b45] hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      }`}
                    >
                      <span className="text-[13.5px] font-semibold">
                        Level {item.lvl}
                      </span>
                      <span
                        className={`text-[10px] ${
                          uploadSelfScore === item.lvl
                            ? "text-[#90dfd7]"
                            : "text-slate-500"
                        }`}
                      >
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Penjelasan & Kriteria Penilaian EPSS sesuai Level yang Dipilih */}
              {(() => {
                const levelCriteriaMap: Record<
                  number,
                  { title: string; text: string }
                > = {
                  1: {
                    title: "Level 1 — Rintisan",
                    text: uploadModalIndicator.level1Criteria,
                  },
                  2: {
                    title: "Level 2 — Terkelola",
                    text: uploadModalIndicator.level2Criteria,
                  },
                  3: {
                    title: "Level 3 — Terdefinisi",
                    text: uploadModalIndicator.level3Criteria,
                  },
                  4: {
                    title: "Level 4 — Terpadu dan Terukur",
                    text: uploadModalIndicator.level4Criteria,
                  },
                  5: {
                    title: "Level 5 — Optimum",
                    text: uploadModalIndicator.level5Criteria,
                  },
                };
                const selectedCriteria =
                  levelCriteriaMap[uploadSelfScore] || levelCriteriaMap[3];

                return (
                  <div className="rounded-[8px] border border-slate-200 bg-slate-50/90 p-3.5 text-[12px] dark:border-slate-800 dark:bg-slate-800/60">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#10345b] dark:text-blue-300">
                        Penjelasan Kriteria {selectedCriteria.title}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setRubricModalIndicator(uploadModalIndicator)
                        }
                        className="shrink-0 text-[11.5px] font-medium text-[#087f80] hover:underline dark:text-teal-400"
                      >
                        Lihat semua level (1–5)
                      </button>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-700 dark:text-slate-300">
                      {selectedCriteria.text}
                    </p>
                    {uploadModalIndicator.notes && (
                      <div className="mt-2.5 border-t border-slate-200/80 pt-2 text-[11.5px] leading-relaxed text-slate-600 dark:border-slate-700 dark:text-slate-300">
                        <span className="font-semibold text-[#142b45] dark:text-slate-200">
                          Penjelasan Indikator:{" "}
                        </span>
                        <span className="whitespace-pre-line">
                          {uploadModalIndicator.notes}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })()}
              </div>

              {/* Contoh File dari Pembina BPS untuk Indikator Ini */}
              {uploadModalIndicator.examples.length > 0 && (
                <div className="rounded-[8px] border border-teal-200/80 bg-teal-50/50 p-3 dark:border-teal-900/60 dark:bg-teal-950/30">
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[#087f80] dark:text-teal-300">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Contoh File Bukti dari Pembina BPS</span>
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {uploadModalIndicator.examples.map((ex) => {
                      const isPdf =
                        ex.mimeType === "application/pdf" ||
                        ex.originalName.toLowerCase().endsWith(".pdf");
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-2 rounded-[6px] border border-teal-200/70 bg-white px-2.5 py-1.5 text-[12px] dark:border-teal-900/50 dark:bg-slate-900"
                        >
                          <div className="min-w-0 flex-1">
                            {isPdf ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setPreviewDoc({
                                    id: ex.id,
                                    originalName: ex.originalName,
                                    filePath: ex.filePath,
                                    mimeType: ex.mimeType,
                                    fileSize: ex.fileSize,
                                    targetLevel: 0,
                                    pageNumber: null,
                                    description: ex.description,
                                    indicatorCode: uploadModalIndicator.code,
                                    indicatorName: `Contoh: ${ex.title}`,
                                    opdName: "Contoh Bukti Dukung (Seluruh OPD)",
                                  })
                                }
                                className="flex max-w-full items-center gap-1.5 text-left font-medium text-[#087f80] hover:underline dark:text-teal-300"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{ex.title}</span>
                              </button>
                            ) : (
                              <a
                                href={ex.filePath}
                                download={ex.originalName}
                                className="flex max-w-full items-center gap-1.5 font-medium text-[#087f80] hover:underline dark:text-teal-300"
                              >
                                <FileText className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">{ex.title}</span>
                              </a>
                            )}
                            {ex.description && (
                              <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {ex.description}
                              </p>
                            )}
                          </div>
                          <a
                            href={ex.filePath}
                            download={ex.originalName}
                            className="inline-flex h-[26px] shrink-0 items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Download className="h-3 w-3" />
                            <span>Unduh</span>
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Unggah Berkas Bukti */}
              <div data-epss-tour="epss-modal-file">
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Berkas Bukti (.pdf, .zip, .docx · maks. 5 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.zip,.docx,application/pdf,application/zip,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1.5 block w-full rounded-[8px] border border-dashed border-slate-300 bg-slate-50/70 p-2 text-[12px] file:mr-3 file:rounded-md file:border-0 file:bg-[#10345b] file:px-3 file:py-1.5 file:text-[11.5px] file:font-semibold file:text-white hover:file:bg-[#142b45] dark:border-slate-700 dark:bg-slate-800/60"
                />
                {replaceDocId && (
                  <p className="mt-1 text-[11px] font-medium text-amber-600">
                    Berkas baru akan menggantikan dokumen yang dipilih.
                  </p>
                )}
              </div>

              {/* Keterangan (Opsional) & Tombol Simpan */}
              <div data-epss-tour="epss-modal-submit" className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Keterangan{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <textarea
                  rows={2}
                  value={uploadNarrative}
                  onChange={(e) => setUploadNarrative(e.target.value)}
                  placeholder="Catatan atau nomor halaman rujukan"
                  className="mt-1.5 w-full rounded-[8px] border border-slate-200 p-2.5 text-[12.5px] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setUploadModalIndicator(null)}
                  className="h-[38px] rounded-[8px] border border-[#e1e8f0] px-4 text-[12px] font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadSubmitting}
                  className="inline-flex h-[38px] items-center gap-2 rounded-[8px] bg-[#10345b] px-5 text-[12px] font-semibold text-white hover:bg-[#142b45]"
                >
                  <Upload className="h-4 w-4" />
                  <span>
                    {uploadSubmitting
                      ? "Menyimpan..."
                      : "Simpan Bukti"}
                  </span>
                </button>
              </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Pembina Sektoral Scoring (Scale 1-5) & Review Feedback */}
      {reviewModalIndicator && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 sm:items-center">
          <div className="my-4 w-full max-w-2xl min-w-0 overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-white p-5 shadow-2xl sm:my-8 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] pb-4 dark:border-slate-800">
              <div className="min-w-0 flex-1">
                <Badge variant="teal">
                  Evaluasi Pembina BPS · Indikator {reviewModalIndicator.code}
                </Badge>
                <h3 className="mt-1.5 break-words text-[18px] font-bold text-[#142b45] dark:text-white">
                  {reviewModalIndicator.name}
                </h3>
                <p className="break-words text-[12px] text-slate-500">
                  Instansi: <strong>{selectedOpd.name}</strong> · Periode{" "}
                  {selectedYear}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalIndicator(null)}
                className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewMessage && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[13px] font-medium text-emerald-800">
                {reviewMessage}
              </div>
            )}

            {/* Quick Evidence Preview inside Review Modal */}
            <div className="mt-4 overflow-hidden rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3.5 text-[12px] dark:border-slate-800 dark:bg-slate-800/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#142b45] dark:text-white">
                  Bukti Dukung & Klaim Mandiri OPD (Level{" "}
                  {reviewModalIndicator.submission?.selfScore || "-"})
                </span>
                <span className="text-[11px] text-slate-400">
                  {reviewModalIndicator.submission?.documents.length || 0} berkas
                </span>
              </div>

              {reviewModalIndicator.submission &&
                reviewModalIndicator.submission.documents.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {reviewModalIndicator.submission.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex w-full max-w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-[7px] border border-[#e1e8f0] bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewDoc({
                              id: doc.id,
                              originalName: doc.originalName,
                              filePath: doc.filePath,
                              mimeType: doc.mimeType,
                              fileSize: doc.fileSize,
                              targetLevel: doc.targetLevel,
                              pageNumber: doc.pageNumber,
                              description: doc.description,
                              indicatorCode: reviewModalIndicator.code,
                              indicatorName: reviewModalIndicator.name,
                              opdName: selectedOpd.name,
                            })
                          }
                          title={`Buka pratinjau: ${doc.originalName}`}
                          className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden text-left font-semibold text-[#10345b] hover:text-[#1557b0] hover:underline dark:text-blue-300"
                        >
                          <Eye className="h-3.5 w-3.5 shrink-0 text-[#087f80]" />
                          <span className="block min-w-0 flex-1 truncate">
                            {doc.originalName}
                          </span>
                        </button>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {doc.uploadedByRole === "WALIDATA" && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                              Walidata
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            {formatBytes(doc.fileSize)}
                          </span>
                          <a
                            href={doc.filePath}
                            download={doc.originalName}
                            title={`Unduh ${doc.originalName}`}
                            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              <p className="mt-2.5 break-words whitespace-pre-line text-slate-600 dark:text-slate-300">
                {reviewModalIndicator.submission?.narrative ||
                  "Operator OPD belum menuliskan narasi penjelasan bukti dukung."}
              </p>
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-4 space-y-4 text-[13px]"
            >
              <div>
                <label className="block font-bold text-[#142b45] dark:text-white">
                  Tetapkan Skor Tingkat Kematangan (Skala 1–5)
                </label>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-5">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setReviewScore(lvl)}
                      className={`flex flex-col items-center rounded-[8px] border p-2.5 text-center transition ${
                        reviewScore === lvl
                          ? "border-[#087f80] bg-[#087f80] text-white shadow-xs"
                          : "border-[#e1e8f0] bg-white text-[#142b45] hover:border-[#087f80] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      }`}
                    >
                      <span className="text-[16px] font-bold">Level {lvl}</span>
                      <span
                        className={`mt-0.5 text-[10px] ${
                          reviewScore === lvl
                            ? "text-[#90dfd7]"
                            : "text-slate-500"
                        }`}
                      >
                        {lvl === 1
                          ? "Rintisan"
                          : lvl === 2
                          ? "Terkelola"
                          : lvl === 3
                          ? "Terdefinisi"
                          : lvl === 4
                          ? "Terpadu"
                          : "Optimum"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#142b45] dark:text-white">
                  Status Keputusan Pemeriksaan
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReviewStatus("TERVERIFIKASI")}
                    className={`rounded-[8px] border px-4 py-2 text-[12px] font-semibold ${
                      reviewStatus === "TERVERIFIKASI"
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "border-[#e1e8f0] bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    ✓ Terverifikasi (Bukti Sesuai)
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewStatus("REVISI")}
                    className={`rounded-[8px] border px-4 py-2 text-[12px] font-semibold ${
                      reviewStatus === "REVISI"
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-[#e1e8f0] bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    }`}
                  >
                    ! Minta Revisi / Lengkapi Bukti
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#142b45] dark:text-white">
                  Catatan Reviu & Umpan Balik Pembina Sektoral BPS
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Tuliskan evaluasi kelengkapan bukti dukung, kesesuaian dengan 2 kegiatan statistik, atau saran perbaikan bagi Operator OPD..."
                  className="mt-1.5 w-full rounded-[8px] border border-[#e1e8f0] p-3 text-[13px] dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              {/* History of Review Comments */}
              {reviewModalIndicator.submission &&
                reviewModalIndicator.submission.comments.length > 0 && (
                  <div className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3 text-[12px] dark:border-slate-800 dark:bg-slate-800/40">
                    <p className="font-bold text-slate-700 dark:text-slate-200">
                      Riwayat Catatan Pemeriksaan:
                    </p>
                    <div className="mt-2 space-y-2">
                      {reviewModalIndicator.submission.comments.map((c) => (
                        <div
                          key={c.id}
                          className="rounded border border-[#e1e8f0] bg-white p-2 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="font-semibold text-[#10345b] dark:text-blue-300">
                              {c.authorName} (Level {c.scoreGiven})
                            </span>
                            <span>{formatDateId(c.createdAt)}</span>
                          </div>
                          <p className="mt-1 break-words text-slate-700 dark:text-slate-300">
                            {c.comment}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              <div className="flex justify-end gap-2 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setReviewModalIndicator(null)}
                  className="h-[40px] rounded-[8px] border border-[#e1e8f0] px-4 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="h-[40px] rounded-[8px] bg-[#087f80] px-5 font-semibold text-white hover:bg-[#066667]"
                >
                  {reviewSubmitting
                    ? "Menyimpan Penilaian..."
                    : "Simpan Skor & Catatan Reviu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Official EPSS Rubric Criteria (Level 1 to Level 5 from Petunjuk Teknis Penilaian EPSS.docx) */}
      {rubricModalIndicator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-3xl rounded-[12px] border border-[#e1e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3 border-b border-[#e1e8f0] pb-4 dark:border-slate-800">
              <div>
                <Badge variant="default">
                  Rubrik Resmi Juknis EPSS · Indikator{" "}
                  {rubricModalIndicator.code}
                </Badge>
                <h3 className="mt-1.5 text-[18px] font-bold text-[#142b45] dark:text-white">
                  {rubricModalIndicator.name}
                </h3>
                <p className="text-[12px] text-slate-500">
                  Bobot dalam Aspek: {rubricModalIndicator.weight}% · Bobot
                  Total IPS: {rubricModalIndicator.totalWeight.toFixed(2)}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRubricModalIndicator(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-[13px]">
              {[
                {
                  lvl: 1,
                  title: "Level 1 — Rintisan",
                  text: rubricModalIndicator.level1Criteria,
                },
                {
                  lvl: 2,
                  title: "Level 2 — Terkelola",
                  text: rubricModalIndicator.level2Criteria,
                },
                {
                  lvl: 3,
                  title: "Level 3 — Terdefinisi",
                  text: rubricModalIndicator.level3Criteria,
                },
                {
                  lvl: 4,
                  title: "Level 4 — Terpadu dan Terukur",
                  text: rubricModalIndicator.level4Criteria,
                },
                {
                  lvl: 5,
                  title: "Level 5 — Optimum",
                  text: rubricModalIndicator.level5Criteria,
                },
              ].map((item) => (
                <div
                  key={item.lvl}
                  className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3.5 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <p className="font-bold text-[#10345b] dark:text-blue-300">
                    {item.title}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-slate-700 dark:text-slate-300">
                    {item.text}
                  </p>
                </div>
              ))}

              {rubricModalIndicator.notes && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-[12px] text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  <strong>Catatan Petunjuk Teknis EPSS:</strong>{" "}
                  {rubricModalIndicator.notes}
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setRubricModalIndicator(null)}
                className="h-[40px] rounded-[8px] bg-[#10345b] px-5 text-[13px] font-semibold text-white"
              >
                Tutup Rubrik
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Built-in PDF Viewer Modal */}
      <PdfViewerModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />

      {/* Modal Tambah Contoh File Bukti per Indikator (Pembina Sektoral & Superadmin) */}
      {exampleModalIndicator && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 overflow-y-auto"
          onClick={() => setExampleModalIndicator(null)}
        >
          <div
            className="my-8 w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#087f80] dark:text-teal-400">
                  Indikator {exampleModalIndicator.code}
                </p>
                <h3 className="mt-0.5 text-[15.5px] font-semibold text-[#142b45] dark:text-white">
                  Tambah Contoh File Bukti
                </h3>
                <p className="mt-0.5 line-clamp-2 text-[12px] text-slate-500 dark:text-slate-400">
                  {exampleModalIndicator.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExampleModalIndicator(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 text-[12px] text-slate-500 dark:text-slate-400">
              Contoh file ini akan tampil pada isian Indikator{" "}
              <strong>{exampleModalIndicator.code}</strong> secara seragam untuk
              seluruh OPD dan Walidata.
            </p>

            {exampleFeedback && (
              <div
                className={`mt-3 rounded-[8px] border px-3 py-2 text-[12px] font-medium ${
                  exampleFeedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                }`}
              >
                {exampleFeedback.text}
              </div>
            )}

            <form
              onSubmit={handleUploadIndicatorExample}
              className="mt-4 space-y-3.5 text-[13px]"
            >
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Judul Contoh File{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <input
                  type="text"
                  value={exampleTitle}
                  onChange={(e) => setExampleTitle(e.target.value)}
                  placeholder="Contoh: Format Bukti Standar Data"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 text-[13px] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Berkas (.pdf, .docx, .xlsx, .pptx, .zip · maks. 10 MB)
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf,.docx,.xlsx,.pptx,.zip"
                  onChange={(e) => setExampleFile(e.target.files?.[0] || null)}
                  className="mt-1 block w-full rounded-[8px] border border-dashed border-slate-300 bg-slate-50/70 p-2 text-[12px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#10345b] file:px-3 file:py-1.5 file:text-[11.5px] file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Catatan Singkat{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <textarea
                  rows={2}
                  value={exampleDesc}
                  onChange={(e) => setExampleDesc(e.target.value)}
                  placeholder="Keterangan singkat acuan dokumen untuk indikator ini..."
                  className="mt-1 w-full rounded-[8px] border border-slate-200 p-2.5 text-[12.5px] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setExampleModalIndicator(null)}
                  className="h-[36px] rounded-[8px] px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={uploadingExample || !exampleFile}
                  className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#087f80] px-4 text-[12.5px] font-semibold text-white hover:bg-[#066667] disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingExample ? "Mengunggah..." : "Simpan Contoh"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Mengetik: Kosongkan Isian EPSS Satu OPD (Superadmin) */}
      <TypedConfirmModal
        open={showClearOpdModal}
        title={`Kosongkan Isian EPSS (${selectedOpd.shortName})`}
        description={
          <p>
            Seluruh isian EPSS <strong>{selectedOpd.name}</strong> pada Periode{" "}
            <strong>{selectedYear}</strong> ({selectedOpd.filledCount} indikator
            terisi, {selectedOpd.documentCount} berkas bukti, skor, dan catatan
            reviu) akan dihapus permanen. Data OPD lain tidak terpengaruh.
          </p>
        }
        confirmPhrase={`KOSONGKAN ${selectedOpd.shortName.toUpperCase()}`}
        confirmButtonLabel="Kosongkan EPSS"
        loading={clearingOpdEpss}
        error={clearOpdError}
        onClose={() => setShowClearOpdModal(false)}
        onConfirm={handleClearOpdEpss}
      />

      {/* Tutorial GSAP Cara Unggah Bukti EPSS (Otomatis untuk Operator OPD) */}
      {canUpload && firstIndicator && (
        <EpssUploadTour
          storageKey={`sigap_berau_epss_upload_tour_v1_${selectedOpd.id}_${effectiveRole}`}
          autoStart={effectiveRole === "OPERATOR_OPD"}
          replaySignal={epssTourReplayCount}
          onPrepareTable={handlePrepareEpssTourTable}
          onRequestSampleModal={handleRequestSampleModal}
        />
      )}
    </div>
  );
}

