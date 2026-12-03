"use client";

import * as React from "react";
import { FileText, Download, ExternalLink, X } from "lucide-react";
import { formatBytes } from "@/lib/utils";

export interface ViewableDocument {
  id: string;
  originalName: string;
  filePath: string;
  mimeType: string;
  fileSize?: number;
  fileSizeLabel?: string;
  targetLevel?: number;
  pageNumber?: string | null;
  description?: string | null;
  indicatorCode?: string;
  indicatorName?: string;
  opdName?: string;
  subtitle?: string;
}

export function PdfViewerModal({
  document,
  onClose,
}: {
  document: ViewableDocument | null;
  onClose: () => void;
}) {
  React.useEffect(() => {
    if (!document) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [document, onClose]);

  if (!document) return null;

  const isPdf =
    document.mimeType === "application/pdf" ||
    document.filePath.toLowerCase().endsWith(".pdf");

  const sizeText =
    document.fileSizeLabel ||
    (document.fileSize && document.fileSize > 0
      ? formatBytes(document.fileSize)
      : null);

  // Bangun 1 baris metadata sangat ringkas hanya bila ada data relevan
  const metaParts: string[] = [];
  if (document.subtitle) {
    metaParts.push(document.subtitle);
  } else {
    if (document.indicatorCode) metaParts.push(document.indicatorCode);
    if (document.targetLevel) metaParts.push(`Level ${document.targetLevel}`);
    if (document.pageNumber) metaParts.push(`Hal. ${document.pageNumber}`);
  }
  if (sizeText) metaParts.push(sizeText);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Pratinjau ${document.originalName}`}
      onClick={onClose}
    >
      <div
        className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header satu baris ringkas ala Google Drive */}
        <div className="flex h-[56px] shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-[18px] w-[18px] shrink-0 text-[#1557b0] dark:text-blue-400" />
            <div className="min-w-0">
              <h3
                className="truncate text-[14px] font-semibold text-[#142b45] dark:text-white"
                title={document.originalName}
              >
                {document.originalName}
              </h3>
              {metaParts.length > 0 && (
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {metaParts.join(" · ")}
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={document.filePath}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka di tab baru"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tab Baru</span>
            </a>

            <a
              href={document.filePath}
              download={document.originalName}
              title="Unduh berkas"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#10345b] px-3 text-[12px] font-semibold text-white transition hover:bg-[#142b45] dark:bg-[#1557b0]"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Unduh</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              title="Tutup"
              aria-label="Tutup"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Viewer Body */}
        <div className="flex-1 bg-slate-100 dark:bg-slate-950">
          {isPdf ? (
            <iframe
              src={document.filePath}
              title={document.originalName}
              className="h-full w-full border-0"
            />
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-white text-[#1557b0] shadow-xs ring-1 ring-slate-200 dark:bg-slate-900 dark:text-blue-400 dark:ring-slate-800">
                <FileText className="h-7 w-7" />
              </div>
              <p className="mt-4 max-w-md truncate text-[14px] font-semibold text-[#142b45] dark:text-white">
                {document.originalName}
              </p>
              <p className="mt-1 text-[12.5px] text-slate-500 dark:text-slate-400">
                Pratinjau tidak tersedia untuk format ini.
              </p>
              <a
                href={document.filePath}
                download={document.originalName}
                className="mt-4 inline-flex h-[36px] items-center gap-1.5 rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh{sizeText ? ` (${sizeText})` : ""}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
