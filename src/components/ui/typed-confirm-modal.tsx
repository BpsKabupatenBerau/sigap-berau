"use client";

import * as React from "react";
import { AlertTriangle, Trash2, X } from "lucide-react";

interface TypedConfirmModalProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmPhrase: string;
  confirmButtonLabel: string;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export function TypedConfirmModal({
  open,
  title,
  description,
  confirmPhrase,
  confirmButtonLabel,
  loading = false,
  error = null,
  onClose,
  onConfirm,
}: TypedConfirmModalProps) {
  const [typed, setTyped] = React.useState("");
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (open) {
      setTyped("");
      const raf = requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onClose]);

  if (!open) return null;

  const isMatched = typed.trim() === confirmPhrase;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isMatched || loading) return;
    onConfirm();
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4"
      onClick={() => {
        if (!loading) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-[18px] w-[18px]" />
            </div>
            <h3 className="text-[15.5px] font-semibold text-[#142b45] dark:text-white">
              {title}
            </h3>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
          {description}
        </div>

        {error && (
          <div className="mt-3 rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-[12px] text-slate-600 dark:text-slate-300">
              Ketik{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] font-semibold text-rose-700 select-all dark:bg-slate-800 dark:text-rose-300">
                {confirmPhrase}
              </code>{" "}
              untuk konfirmasi:
            </label>
            <input
              ref={inputRef}
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={confirmPhrase}
              autoComplete="off"
              spellCheck={false}
              className="mt-1.5 h-[40px] w-full rounded-[8px] border border-slate-200 bg-white px-3 font-mono text-[13px] text-[#142b45] placeholder:text-slate-300 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-600"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="h-[36px] rounded-[8px] px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!isMatched || loading}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-rose-600 px-4 text-[12.5px] font-semibold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{loading ? "Memproses..." : confirmButtonLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
