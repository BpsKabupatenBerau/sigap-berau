"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  X,
  ArrowLeft,
  Search,
  BookOpen,
  FileDown,
  ExternalLink,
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
  OFFICIAL_KUESIONER_PDF_URL,
  READINESS_CATEGORIES,
  SCALE_0_3_DEFINITIONS,
} from "@/lib/asesmen-presets";

export function PublicAsesmenClient({
  opds,
  assessments,
  canManagePublic = false,
}: {
  opds: OpdSimple[];
  assessments: SerializedAssessment[];
  canManagePublic?: boolean;
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [showPedomanModal, setShowPedomanModal] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [localPublicMap, setLocalPublicMap] = React.useState<
    Record<string, boolean>
  >(() => {
    const map: Record<string, boolean> = {};
    for (const a of assessments) {
      map[a.id] = a.isPublic ?? true;
    }
    return map;
  });

  React.useEffect(() => {
    const map: Record<string, boolean> = {};
    for (const a of assessments) {
      map[a.id] = a.isPublic ?? true;
    }
    setLocalPublicMap(map);
  }, [assessments]);

  async function handleTogglePublic(item: SerializedAssessment) {
    const currentVal = localPublicMap[item.id] ?? item.isPublic ?? true;
    const nextVal = !currentVal;
    setLocalPublicMap((prev) => ({ ...prev, [item.id]: nextVal }));
    setTogglingId(item.id);
    try {
      const res = await fetch("/api/asesmen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "TOGGLE_PUBLIC",
          assessmentId: item.id,
          isPublic: nextVal,
        }),
      });
      if (!res.ok) {
        setLocalPublicMap((prev) => ({ ...prev, [item.id]: currentVal }));
      } else {
        router.refresh();
      }
    } finally {
      setTogglingId(null);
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

  const visiblePublicCount = assessments.filter(
    (a) => localPublicMap[a.id] ?? a.isPublic ?? true
  ).length;

  return (
    <div className="min-h-screen bg-[#f6f8fb] text-[#142b45] dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar Publik Ringkas */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white px-4 py-3 sm:px-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/logo-sigap-emblem.jpg"
              alt="SIGAP BERAU"
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover"
            />
            <span className="text-[15px] font-bold tracking-tight text-[#10345b] dark:text-white">
              SIGAP <span className="text-[#087f80]">BERAU</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={OFFICIAL_KUESIONER_PDF_URL}
              download="Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf"
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <FileDown className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">PDF</span>
            </a>
            <button
              type="button"
              onClick={() => setShowPedomanModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <BookOpen className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Pedoman</span>
            </button>
            <ThemeToggle />
            <Link
              href={canManagePublic ? "/dashboard/asesmen" : "/login"}
              className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#10345b] px-3 text-[12px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{canManagePublic ? "Dashboard" : "Masuk"}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1040px] space-y-5 px-4 py-7 sm:px-8">
        {/* Header 1 Baris + Pencarian */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-[20px] font-semibold tracking-tight text-[#142b45] dark:text-white">
              Asesmen Kesiapan OPD
            </h1>
            <p className="mt-0.5 text-[12.5px] text-slate-500 dark:text-slate-400">
              {visiblePublicCount} kuesioner tersedia tanpa login · {opds.length} OPD
            </p>
          </div>

          <div className="relative w-full sm:w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari kuesioner..."
              className="h-[36px] w-full rounded-[8px] border border-slate-200 bg-white pl-9 pr-3 text-[13px] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
        </div>

        {/* Assessment Cards Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((item) => {
              const isPublicVisible =
                localPublicMap[item.id] ?? item.isPublic ?? true;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-[12px] border bg-white p-5 transition dark:bg-slate-900 ${
                    isPublicVisible
                      ? "border-slate-200/90 hover:border-slate-300 dark:border-slate-800"
                      : "border-dashed border-slate-300 opacity-75 dark:border-slate-700"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="truncate font-medium text-slate-500 dark:text-slate-400">
                        {item.category}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{formatDateId(item.dueDate)}</span>
                      </span>
                    </div>

                    <h2 className="mt-2.5 text-[16px] font-semibold text-[#142b45] dark:text-white">
                      {item.title}
                    </h2>

                    <p className="mt-1.5 text-[12.5px] text-slate-500 dark:text-slate-400">
                      {item.questions.length} butir ·{" "}
                      {item.targetOpdShortName || "Seluruh OPD"}
                    </p>

                    {canManagePublic && (
                      <div className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                        <span className="text-[12px] font-medium text-[#142b45] dark:text-slate-200">
                          Tampil tanpa login
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isPublicVisible}
                          disabled={togglingId === item.id}
                          onClick={() => handleTogglePublic(item)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:opacity-60 ${
                            isPublicVisible
                              ? "bg-[#087f80]"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                              isPublicVisible
                                ? "translate-x-4.5"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-end border-t border-slate-100 pt-3.5 dark:border-slate-800">
                    <a
                      href={`/asesmen-publik/${item.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                    >
                      <span>Buka Form</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[12px] border border-slate-200/90 bg-white p-10 text-center text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Belum ada kuesioner tersedia.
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
