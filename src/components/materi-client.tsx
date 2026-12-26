"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  FileText,
  FileSpreadsheet,
  Presentation,
  FileArchive,
  Folder,
  Download,
  Eye,
  Plus,
  Trash2,
  X,
  ChevronRight,
  LayoutList,
  LayoutGrid,
  ArrowUpDown,
  Upload,
} from "lucide-react";
import {
  PdfViewerModal,
  ViewableDocument,
} from "@/components/pdf-viewer-modal";

export interface MaterialItem {
  id: string;
  title: string;
  category: string;
  format: string;
  fileSize: string;
  fileUrl: string;
  targetAudience: string;
  domainCode: string | null;
  isFeatured: boolean;
  description: string;
  author: string;
  downloadCount: number;
  publishedLabel: string;
  updatedAt: string | Date;
}

function formatUpdatedAt(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Makassar",
  }).format(date);
}

function formatUpdatedAtTitle(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Makassar",
  }).format(date)} WITA`;
}

export type FolderKey = "Modul Pembinaan" | "Panduan EPSS" | "Regulasi";

interface FolderDefinition {
  key: FolderKey;
  title: string;
  iconColor: string;
}

const FOLDERS: FolderDefinition[] = [
  {
    key: "Modul Pembinaan",
    title: "Modul Pembinaan",
    iconColor: "text-[#1557b0] dark:text-blue-400",
  },
  {
    key: "Panduan EPSS",
    title: "Panduan EPSS",
    iconColor: "text-[#087f80] dark:text-teal-400",
  },
  {
    key: "Regulasi",
    title: "Regulasi",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
];

export function resolveFolderKey(rawCategory: string): FolderKey {
  const lower = (rawCategory || "").toLowerCase();
  if (lower.includes("regulasi") || lower.includes("kebijakan")) {
    return "Regulasi";
  }
  if (lower.includes("panduan")) {
    return "Panduan EPSS";
  }
  return "Modul Pembinaan";
}

function renderFileIcon(fmt: string, sizeClass = "h-[18px] w-[18px]") {
  switch (fmt.toUpperCase()) {
    case "XLSX":
      return <FileSpreadsheet className={`${sizeClass} text-emerald-600`} />;
    case "PPTX":
      return <Presentation className={`${sizeClass} text-amber-600`} />;
    case "ZIP":
      return <FileArchive className={`${sizeClass} text-slate-600`} />;
    case "PDF":
      return <FileText className={`${sizeClass} text-rose-600`} />;
    default:
      return <FileText className={`${sizeClass} text-[#1557b0]`} />;
  }
}

function getFormatTint(fmt: string) {
  switch (fmt.toUpperCase()) {
    case "XLSX":
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300";
    case "PPTX":
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300";
    case "PDF":
      return "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300";
    case "ZIP":
      return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300";
    default:
      return "bg-blue-50 text-[#1557b0] dark:bg-blue-950/50 dark:text-blue-300";
  }
}

export function MateriClient({
  materials,
  canManage,
}: {
  materials: MaterialItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [currentFolder, setCurrentFolder] = React.useState<FolderKey | null>(
    null
  );
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
  const [sortAsc, setSortAsc] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [previewDoc, setPreviewDoc] = React.useState<ViewableDocument | null>(
    null
  );
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  // Upload modal state
  const [title, setTitle] = React.useState("");
  const [folderCategory, setFolderCategory] =
    React.useState<FolderKey>("Modul Pembinaan");
  const [format, setFormat] = React.useState("PDF");
  const [fileSize, setFileSize] = React.useState("1,0 MB");
  const [description, setDescription] = React.useState("");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const folderCounts = React.useMemo(() => {
    const counts: Record<FolderKey, number> = {
      "Modul Pembinaan": 0,
      "Panduan EPSS": 0,
      Regulasi: 0,
    };
    for (const item of materials) {
      counts[resolveFolderKey(item.category)] += 1;
    }
    return counts;
  }, [materials]);

  const displayedMaterials = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = materials.filter((item) => {
      const itemFolder = resolveFolderKey(item.category);
      const matchFolder = currentFolder ? itemFolder === currentFolder : true;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        itemFolder.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q);
      return matchFolder && matchSearch;
    });

    return [...filtered].sort((a, b) =>
      sortAsc
        ? a.title.localeCompare(b.title, "id")
        : b.title.localeCompare(a.title, "id")
    );
  }, [materials, currentFolder, search, sortAsc]);

  function openAddModal() {
    setFolderCategory(currentFolder || "Modul Pembinaan");
    setTitle("");
    setDescription("");
    setSelectedFile(null);
    setFormat("PDF");
    setFileSize("1,0 MB");
    setErrorMsg(null);
    setShowAddModal(true);
  }

  function openMaterialPreview(mat: MaterialItem) {
    setPreviewDoc({
      id: mat.id,
      originalName: `${mat.title}.${mat.format.toLowerCase()}`,
      filePath: mat.fileUrl,
      mimeType:
        mat.format.toUpperCase() === "PDF"
          ? "application/pdf"
          : "application/octet-stream",
      fileSizeLabel: mat.fileSize,
      subtitle: resolveFolderKey(mat.category),
    });
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", folderCategory);
      formData.append("format", format);
      formData.append("fileSize", fileSize);
      formData.append("targetAudience", "Semua OPD");
      formData.append("domainCode", "Semua Domain");
      formData.append("description", description);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const res = await fetch("/api/materi", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Gagal mengunggah berkas.");
        return;
      }

      setShowAddModal(false);
      setTitle("");
      setDescription("");
      setSelectedFile(null);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMaterial(id: string, matTitle: string) {
    if (!window.confirm(`Hapus "${matTitle}"?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/materi?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setDeletingId(null);
    }
  }

  const showFolderGrid = !currentFolder && !search.trim();

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      {/* Toolbar ala Google Drive: Breadcrumb + Search + View Switcher + Unggah */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1 text-[20px] font-semibold tracking-tight text-[#142b45] dark:text-white"
        >
          <button
            type="button"
            onClick={() => {
              setCurrentFolder(null);
              setSearch("");
            }}
            className={`rounded-lg px-2 py-1 transition hover:bg-slate-200/70 dark:hover:bg-slate-800 ${
              currentFolder
                ? "text-slate-500 font-medium dark:text-slate-400"
                : "text-[#142b45] dark:text-white"
            }`}
          >
            Materi
          </button>

          {currentFolder && (
            <>
              <ChevronRight className="h-5 w-5 text-slate-400" />
              <span className="rounded-lg px-2 py-1 text-[#142b45] dark:text-white">
                {currentFolder}
              </span>
            </>
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-2">
          {/* Pencarian */}
          <div className="relative w-full sm:w-[260px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                currentFolder ? `Cari di ${currentFolder}` : "Cari di Materi"
              }
              className="h-[38px] w-full rounded-full border border-[#e1e8f0] bg-white pl-9 pr-8 text-[13px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-2.5 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                aria-label="Hapus pencarian"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Toggle Daftar / Grid */}
          <div className="inline-flex h-[38px] items-center rounded-full border border-[#e1e8f0] bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="Tampilan daftar"
              aria-label="Tampilan daftar"
              className={`inline-flex h-[32px] w-[36px] items-center justify-center rounded-full transition ${
                viewMode === "list"
                  ? "bg-[#ebf3ff] text-[#10345b] dark:bg-slate-800 dark:text-blue-300"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              <LayoutList className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Tampilan grid"
              aria-label="Tampilan grid"
              className={`inline-flex h-[32px] w-[36px] items-center justify-center rounded-full transition ${
                viewMode === "grid"
                  ? "bg-[#ebf3ff] text-[#10345b] dark:bg-slate-800 dark:text-blue-300"
                  : "text-slate-500 hover:text-slate-700 dark:text-slate-400"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-[38px] items-center gap-1.5 rounded-full bg-[#10345b] px-4 text-[13px] font-semibold text-white shadow-xs transition hover:bg-[#142b45] dark:bg-[#1557b0]"
            >
              <Plus className="h-4 w-4" />
              <span>Unggah</span>
            </button>
          )}
        </div>
      </div>

      {/* Bagian Folder (Root View - gaya chip folder Google Drive) */}
      {showFolderGrid && (
        <section className="space-y-2.5">
          <h2 className="px-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
            Folder
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
            {FOLDERS.map((folder) => (
              <button
                key={folder.key}
                type="button"
                onClick={() => setCurrentFolder(folder.key)}
                className="group flex h-[54px] items-center justify-between gap-3 rounded-[10px] border border-[#e1e8f0] bg-white px-4 text-left transition hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/80"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <Folder
                    className={`h-5 w-5 shrink-0 fill-current ${folder.iconColor}`}
                  />
                  <span className="truncate text-[13.5px] font-medium text-[#142b45] dark:text-slate-100">
                    {folder.title}
                  </span>
                </div>
                <span className="shrink-0 text-[12px] text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300">
                  {folderCounts[folder.key]}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Bagian File (Daftar atau Grid ala Google Drive) */}
      <section className="space-y-2.5">
        {showFolderGrid && (
          <h2 className="px-1 text-[12px] font-semibold text-slate-500 dark:text-slate-400">
            File
          </h2>
        )}

        {displayedMaterials.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#e1e8f0] bg-white py-14 text-center dark:border-slate-800 dark:bg-slate-900">
            <Folder className="h-10 w-10 text-slate-300 dark:text-slate-700" />
            <p className="mt-2.5 text-[14px] font-medium text-slate-600 dark:text-slate-300">
              {search.trim() ? "Tidak ditemukan" : "Folder kosong"}
            </p>
            {canManage && !search.trim() && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-3 inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[#e1e8f0] bg-white px-3.5 text-[12px] font-semibold text-[#10345b] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Unggah berkas</span>
              </button>
            )}
          </div>
        ) : viewMode === "list" ? (
          <div className="overflow-hidden rounded-[12px] border border-[#e1e8f0] bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full table-fixed text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#e1e8f0] text-[12px] font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="w-[45%] px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setSortAsc((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 hover:text-[#142b45] dark:hover:text-white"
                      >
                        <span>Nama</span>
                        <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                      </button>
                    </th>
                    {!currentFolder && (
                      <th className="hidden w-[16%] px-3 py-2.5 md:table-cell">
                        Folder
                      </th>
                    )}
                    <th className="hidden w-[16%] px-3 py-2.5 lg:table-cell">
                      Pemilik
                    </th>
                    <th className="hidden w-[12%] px-3 py-2.5 sm:table-cell">
                      Diubah
                    </th>
                    <th className="hidden w-[9%] px-3 py-2.5 sm:table-cell">
                      Ukuran
                    </th>
                    <th className="w-[110px] px-4 py-2.5 text-right">
                      <span className="sr-only">Aksi</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {displayedMaterials.map((item) => {
                    const folderName = resolveFolderKey(item.category);
                    return (
                      <tr
                        key={item.id}
                        onClick={() => openMaterialPreview(item)}
                        className="group cursor-pointer transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="shrink-0">
                              {renderFileIcon(item.format)}
                            </span>
                            <span
                              className="truncate font-medium text-[#142b45] dark:text-slate-100"
                              title={item.title}
                            >
                              {item.title}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${getFormatTint(
                                item.format
                              )}`}
                            >
                              {item.format}
                            </span>
                          </div>
                        </td>

                        {!currentFolder && (
                          <td className="hidden px-3 py-2.5 md:table-cell">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCurrentFolder(folderName);
                              }}
                              className="inline-flex max-w-full items-center gap-1.5 truncate rounded-md px-1.5 py-0.5 text-[12px] text-slate-600 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-700"
                            >
                              <Folder className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate">{folderName}</span>
                            </button>
                          </td>
                        )}

                        <td className="hidden truncate px-3 py-2.5 text-[12.5px] text-slate-500 lg:table-cell dark:text-slate-400">
                          {item.author}
                        </td>

                        <td
                          className="hidden whitespace-nowrap px-3 py-2.5 text-[12.5px] text-slate-500 sm:table-cell dark:text-slate-400"
                          title={formatUpdatedAtTitle(item.updatedAt)}
                        >
                          {formatUpdatedAt(item.updatedAt)}
                        </td>

                        <td className="hidden whitespace-nowrap px-3 py-2.5 text-[12.5px] text-slate-500 sm:table-cell dark:text-slate-400">
                          {item.fileSize}
                        </td>

                        <td
                          className="px-4 py-2 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center justify-end gap-0.5">
                            <button
                              type="button"
                              onClick={() => openMaterialPreview(item)}
                              title="Pratinjau"
                              aria-label="Pratinjau"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-[#10345b] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                            >
                              <Eye className="h-4 w-4" />
                            </button>

                            <a
                              href={item.fileUrl}
                              download={`${item.title}.${item.format.toLowerCase()}`}
                              title="Unduh"
                              aria-label="Unduh"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-[#10345b] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white"
                            >
                              <Download className="h-4 w-4" />
                            </a>

                            {canManage && (
                              <button
                                type="button"
                                disabled={deletingId === item.id}
                                onClick={() =>
                                  handleDeleteMaterial(item.id, item.title)
                                }
                                title="Hapus"
                                aria-label="Hapus"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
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
        ) : (
          /* Tampilan Grid ala Google Drive */
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {displayedMaterials.map((item) => (
              <div
                key={item.id}
                onClick={() => openMaterialPreview(item)}
                className="group flex cursor-pointer flex-col rounded-[12px] border border-[#e1e8f0] bg-white p-3 transition hover:border-slate-300 hover:bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/70"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="shrink-0">
                      {renderFileIcon(item.format, "h-4 w-4")}
                    </span>
                    <span
                      className="truncate text-[13px] font-medium text-[#142b45] dark:text-slate-100"
                      title={item.title}
                    >
                      {item.title}
                    </span>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <a
                      href={item.fileUrl}
                      download={`${item.title}.${item.format.toLowerCase()}`}
                      title="Unduh"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#10345b] dark:hover:bg-slate-700"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    {canManage && (
                      <button
                        type="button"
                        disabled={deletingId === item.id}
                        onClick={() => handleDeleteMaterial(item.id, item.title)}
                        title="Hapus"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex h-[112px] flex-col items-center justify-center rounded-[8px] border border-slate-100 bg-[#f8fafc] dark:border-slate-800 dark:bg-slate-950/60">
                  {renderFileIcon(item.format, "h-9 w-9")}
                  <span
                    className={`mt-2 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${getFormatTint(
                      item.format
                    )}`}
                  >
                    {item.format}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span className="truncate">{item.fileSize}</span>
                  <span
                    className="shrink-0"
                    title={formatUpdatedAtTitle(item.updatedAt)}
                  >
                    {formatUpdatedAt(item.updatedAt)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Modal Unggah Berkas */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-md rounded-[12px] border border-[#e1e8f0] bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between pb-3">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                Unggah Berkas
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleCreateMaterial} className="space-y-3.5 text-[13px]">
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Folder
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {FOLDERS.map((f) => {
                    const selected = folderCategory === f.key;
                    return (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFolderCategory(f.key)}
                        className={`flex items-center justify-center gap-1.5 rounded-[8px] border px-2 py-2 text-[12px] font-medium transition ${
                          selected
                            ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-500 dark:bg-blue-600"
                            : "border-[#e1e8f0] bg-white text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        <Folder className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{f.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Berkas (maks. 5 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.docx,.xlsx,.pptx,.zip"
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    setSelectedFile(f);
                    if (f) {
                      if (!title.trim()) {
                        setTitle(f.name.replace(/\.[^/.]+$/, ""));
                      }
                      const ext = f.name.split(".").pop()?.toUpperCase();
                      if (
                        ext &&
                        ["PDF", "DOCX", "XLSX", "PPTX", "ZIP"].includes(ext)
                      ) {
                        setFormat(ext);
                      }
                      const mb = (f.size / (1024 * 1024))
                        .toFixed(1)
                        .replace(".", ",");
                      setFileSize(`${mb} MB`);
                    }
                  }}
                  className="mt-1 block w-full rounded-[8px] border border-dashed border-slate-300 bg-slate-50/70 p-2 text-[12px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#10345b] file:px-3 file:py-1 file:text-[11px] file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Nama berkas
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nama dokumen"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-[36px] rounded-full px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-[36px] rounded-full bg-[#10345b] px-5 text-[12.5px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50"
                >
                  {saving ? "Mengunggah..." : "Unggah"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Pratinjau */}
      <PdfViewerModal
        document={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
