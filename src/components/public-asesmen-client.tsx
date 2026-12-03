"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Clock,
  Globe,
  X,
  ArrowLeft,
  Search,
  BookOpen,
  FileDown,
  ExternalLink,
  Eye,
  EyeOff,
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
              href={canManagePublic ? "/dashboard/asesmen" : "/login"}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] border border-[#e1e8f0] bg-white px-3.5 text-[12px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {canManagePublic ? "Kembali ke Dashboard" : "Halaman Login"}
              </span>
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
                Kumpulan Asesmen Kesiapan Statistik Sektoral (Tanpa Login)
              </h1>
              <p className="text-[13px] leading-relaxed text-[#acc5df]">
                Pilih kartu kuesioner di bawah ini untuk membuka formulir
                lengkap pada <strong>tab baru</strong> tanpa perlu login ke
                aplikasi. Mencakup {opds.length} Perangkat Daerah Kabupaten
                Berau.
              </p>
            </div>

            <div className="rounded-[10px] border border-white/15 bg-white/10 px-4 py-3 text-center">
              <p className="text-[11px] font-semibold text-[#90dfd7]">
                DITAMPILKAN UNTUK UMUM
              </p>
              <p className="mt-0.5 text-[26px] font-extrabold text-white">
                {visiblePublicCount} Paket
              </p>
            </div>
          </div>
        </div>

        {/* Info Banner Mode Pengelola (Khusus Pembina/Superadmin yang sedang login) */}
        {canManagePublic && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-teal-200 bg-teal-50/80 px-4 py-3 text-[12.5px] text-teal-950 dark:border-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
            <span className="flex items-center gap-2 font-medium">
              <Eye className="h-4 w-4 text-[#087f80]" />
              <span>
                <strong>Mode Pengelola Pembina/Admin Aktif:</strong> Anda dapat
                menggunakan <strong>Toggle Tampilkan / Sembunyikan</strong> pada
                setiap kartu di bawah untuk mengatur kuesioner mana saja yang
                tampil bagi pengunjung tanpa login.
              </span>
            </span>
          </div>
        )}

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
            Menampilkan <strong>{filtered.length}</strong> paket kuesioner
          </span>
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
                  className={`flex flex-col justify-between rounded-[12px] border bg-white p-5 shadow-xs transition dark:bg-slate-900 ${
                    isPublicVisible
                      ? "border-[#e1e8f0] hover:border-[#1557b0]/50 dark:border-slate-800"
                      : "border-dashed border-slate-300 bg-slate-50/70 opacity-85 dark:border-slate-700 dark:bg-slate-900/60"
                  }`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isPublicVisible ? (
                          <Badge
                            variant="success"
                            className="inline-flex items-center gap-1"
                          >
                            <Globe className="h-3 w-3" />
                            <span>Ditampilkan (Tanpa Login)</span>
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="inline-flex items-center gap-1 text-slate-500"
                          >
                            <EyeOff className="h-3 w-3" />
                            <span>Disembunyikan dari Umum</span>
                          </Badge>
                        )}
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

                    {/* Toggle Tampilkan / Sembunyikan di Halaman Tanpa Login (Khusus Admin/Pembina) */}
                    {canManagePublic && (
                      <div className="mt-3.5 flex items-center justify-between gap-3 rounded-lg border border-[#e1e8f0] bg-[#f8fafc] px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                        <span className="text-[12px] font-semibold text-[#142b45] dark:text-slate-200">
                          Tampilkan di halaman tanpa login
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isPublicVisible}
                          disabled={togglingId === item.id}
                          onClick={() => handleTogglePublic(item)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none disabled:opacity-60 ${
                            isPublicVisible
                              ? "bg-[#087f80]"
                              : "bg-slate-300 dark:bg-slate-600"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                              isPublicVisible
                                ? "translate-x-6"
                                : "translate-x-1"
                            }`}
                          />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#e1e8f0] pt-3.5 dark:border-slate-800">
                    <span className="text-[12px] font-medium text-emerald-700 dark:text-emerald-400">
                      ✓ Terbuka di Tab Baru
                    </span>
                    <a
                      href={`/asesmen-publik/${item.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-[38px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-4 text-[12px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
                    >
                      <span>Buka Form Kuesioner</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#e1e8f0] bg-white p-10 text-center text-[13px] text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Belum ada paket kuesioner yang ditampilkan untuk akses umum tanpa
            login saat ini.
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
