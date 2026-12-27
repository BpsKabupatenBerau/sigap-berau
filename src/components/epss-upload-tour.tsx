"use client";

import * as React from "react";
import gsap from "gsap";
import { X } from "lucide-react";

interface EpssTourStep {
  id: string;
  targetId: string;
  modalStep: boolean;
  title: string;
  description: string;
  placement: "bottom" | "top" | "left" | "right";
}

const EPSS_UPLOAD_STEPS: EpssTourStep[] = [
  {
    id: "open-upload",
    targetId: "epss-first-upload",
    modalStep: false,
    title: "1. Klik Unggah pada indikator",
    description:
      "Cek Rubrik Level 1–5 bila perlu, lalu klik Unggah di sisi kanan indikator.",
    placement: "left",
  },
  {
    id: "modal-level",
    targetId: "epss-modal-level",
    modalStep: true,
    title: "2. Pilih klaim Level 1–5",
    description:
      "Penjelasan kriteria di bawah otomatis menyesuaikan level yang dipilih.",
    placement: "bottom",
  },
  {
    id: "modal-file",
    targetId: "epss-modal-file",
    modalStep: true,
    title: "3. Pilih berkas bukti",
    description: "Unggah dokumen .pdf, .zip, atau .docx (maks. 5 MB).",
    placement: "top",
  },
  {
    id: "modal-submit",
    targetId: "epss-modal-submit",
    modalStep: true,
    title: "4. Simpan bukti",
    description:
      "Tambahkan catatan bila perlu, lalu klik Simpan Bukti untuk diperiksa BPS.",
    placement: "top",
  },
];

export function EpssUploadTour({
  storageKey,
  autoStart,
  replaySignal = 0,
  onPrepareTable,
  onRequestSampleModal,
}: {
  storageKey: string;
  autoStart: boolean;
  replaySignal?: number;
  onPrepareTable: () => void;
  onRequestSampleModal: (open: boolean) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [stepIndex, setStepIndex] = React.useState(0);
  const [direction, setDirection] = React.useState<1 | -1>(1);

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const overlayRef = React.useRef<SVGSVGElement | null>(null);
  const spotlightCutoutRef = React.useRef<SVGRectElement | null>(null);
  const spotlightRingRef = React.useRef<SVGRectElement | null>(null);
  const cardRef = React.useRef<HTMLDivElement | null>(null);
  const progressFillRef = React.useRef<HTMLDivElement | null>(null);
  const bodyWrapRef = React.useRef<HTMLDivElement | null>(null);
  const closingRef = React.useRef(false);
  const hasPositionedCardRef = React.useRef(false);
  const modalOpenedByTourRef = React.useRef(false);

  const currentStep = EPSS_UPLOAD_STEPS[stepIndex] || EPSS_UPLOAD_STEPS[0];

  const startTour = React.useCallback(() => {
    onPrepareTable();
    setStepIndex(0);
    setDirection(1);
    closingRef.current = false;
    hasPositionedCardRef.current = false;
    modalOpenedByTourRef.current = false;
    setOpen(true);
  }, [onPrepareTable]);

  React.useEffect(() => {
    if (!autoStart || typeof window === "undefined") return;
    try {
      if (window.localStorage.getItem(storageKey)) return;
    } catch {
      return;
    }

    let timer: number | null = null;

    const scheduleStart = () => {
      if (document.querySelector('[data-global-tour-open="true"]')) return;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.querySelector('[data-global-tour-open="true"]')) return;
        startTour();
      }, 600);
    };

    scheduleStart();

    const handleGlobalClosed = () => {
      try {
        if (window.localStorage.getItem(storageKey)) return;
      } catch {
        return;
      }
      scheduleStart();
    };

    window.addEventListener("sigap:global-tour-closed", handleGlobalClosed);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener(
        "sigap:global-tour-closed",
        handleGlobalClosed
      );
    };
  }, [autoStart, storageKey, startTour]);

  React.useEffect(() => {
    if (replaySignal <= 0) return;
    startTour();
  }, [replaySignal, startTour]);

  const finishTour = React.useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    try {
      window.localStorage.setItem(storageKey, "done");
    } catch {
      // Ignore storage errors
    }

    const cleanupModal = () => {
      if (modalOpenedByTourRef.current) {
        modalOpenedByTourRef.current = false;
        onRequestSampleModal(false);
      }
    };

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || !cardRef.current || !overlayRef.current) {
      cleanupModal();
      setOpen(false);
      closingRef.current = false;
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        cleanupModal();
        setOpen(false);
        closingRef.current = false;
      },
    });
    tl.to(cardRef.current, {
      scale: 0.96,
      opacity: 0,
      duration: 0.18,
      ease: "power2.in",
    }).to(
      overlayRef.current,
      {
        opacity: 0,
        duration: 0.18,
        ease: "power2.in",
      },
      "<"
    );
  }, [storageKey, onRequestSampleModal]);

  const goNext = React.useCallback(() => {
    if (stepIndex >= EPSS_UPLOAD_STEPS.length - 1) {
      finishTour();
      return;
    }
    setDirection(1);
    setStepIndex((prev) => Math.min(prev + 1, EPSS_UPLOAD_STEPS.length - 1));
  }, [stepIndex, finishTour]);

  const goPrev = React.useCallback(() => {
    if (stepIndex <= 0) return;
    setDirection(-1);
    setStepIndex((prev) => Math.max(prev - 1, 0));
  }, [stepIndex]);

  React.useEffect(() => {
    if (!open) return;
    if (currentStep.modalStep) {
      modalOpenedByTourRef.current = true;
      onRequestSampleModal(true);
    } else if (modalOpenedByTourRef.current) {
      modalOpenedByTourRef.current = false;
      onRequestSampleModal(false);
    }
  }, [open, currentStep.modalStep, onRequestSampleModal]);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        finishTour();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, finishTour, goNext, goPrev]);

  React.useEffect(() => {
    if (!open) return;
    const overlay = overlayRef.current;
    const card = cardRef.current;
    if (!overlay || !card) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set([overlay, card], { opacity: 1, scale: 1 });
      return;
    }

    gsap.fromTo(
      overlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, ease: "power2.out" }
    );
    gsap.fromTo(
      card,
      { opacity: 0, scale: 0.95 },
      { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }
    );
  }, [open]);

  React.useEffect(() => {
    if (!open) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const findVisibleTarget = (targetId: string): HTMLElement | null => {
      const nodes = document.querySelectorAll<HTMLElement>(
        `[data-epss-tour="${targetId}"]`
      );
      for (const node of nodes) {
        const r = node.getBoundingClientRect();
        if (r.width > 4 && r.height > 4) {
          return node;
        }
      }
      return null;
    };

    function updateLayout(instant: boolean) {
      const card = cardRef.current;
      const cutout = spotlightCutoutRef.current;
      const ring = spotlightRingRef.current;
      if (!card || !cutout || !ring) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardRect = card.getBoundingClientRect();
      const cardW = cardRect.width || Math.min(304, vw - 32);
      const cardH = cardRect.height || 136;
      const margin = 16;

      let targetRect: DOMRect | null = null;
      const el = findVisibleTarget(currentStep.targetId);
      if (el) {
        targetRect = el.getBoundingClientRect();
      }

      const dur = instant || prefersReducedMotion ? 0 : 0.42;

      if (targetRect) {
        const pad = 5;
        const sx = Math.max(4, targetRect.left - pad);
        const sy = Math.max(4, targetRect.top - pad);
        const sw = Math.min(vw - sx - 4, targetRect.width + pad * 2);
        const sh = Math.min(vh - sy - 4, targetRect.height + pad * 2);

        if (!hasPositionedCardRef.current) {
          gsap.set([cutout, ring], {
            attr: { x: sx, y: sy, width: sw, height: sh, rx: 9 },
          });
          gsap.set(ring, { opacity: 1 });
        } else {
          gsap.to(cutout, {
            attr: { x: sx, y: sy, width: sw, height: sh, rx: 9 },
            duration: dur,
            ease: "power3.inOut",
          });
          gsap.to(ring, {
            attr: { x: sx, y: sy, width: sw, height: sh, rx: 9 },
            opacity: 1,
            duration: dur,
            ease: "power3.inOut",
          });
        }
      }

      let nextX = (vw - cardW) / 2;
      let nextY = (vh - cardH) / 2;

      if (targetRect) {
        const gap = 14;
        const spaceBelow = vh - targetRect.bottom - gap - margin;
        const spaceAbove = targetRect.top - gap - margin;
        const spaceLeft = targetRect.left - gap - margin;
        const spaceRight = vw - targetRect.right - gap - margin;

        const centerX = targetRect.left + targetRect.width / 2 - cardW / 2;
        const centerY = targetRect.top + targetRect.height / 2 - cardH / 2;

        if (currentStep.placement === "left" && spaceLeft >= cardW) {
          nextX = targetRect.left - cardW - gap;
          nextY = centerY;
        } else if (currentStep.placement === "right" && spaceRight >= cardW) {
          nextX = targetRect.right + gap;
          nextY = centerY;
        } else if (currentStep.placement === "top" && spaceAbove >= cardH) {
          nextX = centerX;
          nextY = targetRect.top - cardH - gap;
        } else if (currentStep.placement === "bottom" && spaceBelow >= cardH) {
          nextX = centerX;
          nextY = targetRect.bottom + gap;
        } else if (spaceBelow >= cardH) {
          nextX = centerX;
          nextY = targetRect.bottom + gap;
        } else if (spaceAbove >= cardH) {
          nextX = centerX;
          nextY = targetRect.top - cardH - gap;
        } else {
          nextX = (vw - cardW) / 2;
          nextY =
            targetRect.top > vh / 2
              ? margin
              : Math.max(margin, vh - cardH - margin);
        }
      }

      nextX = Math.max(margin, Math.min(vw - cardW - margin, nextX));
      nextY = Math.max(margin, Math.min(vh - cardH - margin, nextY));

      if (!hasPositionedCardRef.current || instant || prefersReducedMotion) {
        gsap.set(card, { x: nextX, y: nextY });
        hasPositionedCardRef.current = true;
      } else {
        gsap.to(card, {
          x: nextX,
          y: nextY,
          duration: 0.42,
          ease: "power3.out",
        });
      }
    }

    if (progressFillRef.current) {
      const ratio = (stepIndex + 1) / EPSS_UPLOAD_STEPS.length;
      if (!hasPositionedCardRef.current) {
        gsap.set(progressFillRef.current, {
          scaleX: ratio,
          transformOrigin: "0% 50%",
        });
      } else {
        gsap.to(progressFillRef.current, {
          scaleX: ratio,
          transformOrigin: "0% 50%",
          duration: prefersReducedMotion ? 0 : 0.35,
          ease: "power2.out",
        });
      }
    }

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion && bodyWrapRef.current) {
        gsap.fromTo(
          bodyWrapRef.current,
          { x: direction * 12, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.26,
            ease: "power2.out",
            clearProps: "transform",
          }
        );
      }
    }, rootRef);

    let scrollTimer: number | null = null;
    const initDelay = currentStep.modalStep ? 90 : 30;
    const mountTimer = window.setTimeout(() => {
      const el = findVisibleTarget(currentStep.targetId);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.top < 72 || r.bottom > window.innerHeight - 60) {
          el.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth",
            block: "center",
          });
          scrollTimer = window.setTimeout(() => updateLayout(false), 300);
          return;
        }
      }
      updateLayout(false);
    }, initDelay);

    const handleReposition = () => updateLayout(true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.clearTimeout(mountTimer);
      if (scrollTimer) window.clearTimeout(scrollTimer);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
      ctx.revert();
    };
  }, [open, stepIndex, direction, currentStep]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === EPSS_UPLOAD_STEPS.length - 1;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Unggah Bukti EPSS"
      className="fixed inset-0 z-[80] overflow-hidden"
    >
      {/* Dimmer + GSAP Spotlight */}
      <svg
        ref={overlayRef}
        onClick={finishTour}
        className="fixed inset-0 h-full w-full cursor-pointer"
        aria-hidden="true"
      >
        <defs>
          <mask id="sigap-epss-tour-mask">
            <rect x="0" y="0" width="100%" height="100%" fill="white" />
            <rect
              ref={spotlightCutoutRef}
              x="0"
              y="0"
              width="0"
              height="0"
              rx="9"
              fill="black"
            />
          </mask>
        </defs>

        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="rgba(15, 23, 42, 0.56)"
          mask="url(#sigap-epss-tour-mask)"
        />

        <rect
          ref={spotlightRingRef}
          x="0"
          y="0"
          width="0"
          height="0"
          rx="9"
          fill="none"
          stroke="#90dfd7"
          strokeWidth="2"
          opacity="0"
          className="pointer-events-none"
        />
      </svg>

      {/* Compact Coachmark Card */}
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="fixed left-0 top-0 z-10 w-[calc(100vw-32px)] max-w-[304px] overflow-hidden rounded-[10px] border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="h-[2px] w-full bg-slate-100 dark:bg-slate-800">
          <div
            ref={progressFillRef}
            className="h-full w-full origin-left bg-[#087f80]"
          />
        </div>

        <div className="p-4">
          <div ref={bodyWrapRef}>
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-[14px] font-semibold leading-snug text-[#142b45] dark:text-white">
                {currentStep.title}
              </h3>
              <button
                type="button"
                onClick={finishTour}
                aria-label="Tutup panduan"
                className="-mr-1 -mt-0.5 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <p className="mt-1.5 text-[12.5px] leading-relaxed text-slate-600 dark:text-slate-300">
              {currentStep.description}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-medium tabular-nums text-slate-400">
              {stepIndex + 1} / {EPSS_UPLOAD_STEPS.length}
            </span>

            <div className="flex items-center gap-1.5">
              {isFirst ? (
                <button
                  type="button"
                  onClick={finishTour}
                  className="h-[30px] rounded-[7px] px-2.5 text-[12px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  Lewati
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goPrev}
                  className="h-[30px] rounded-[7px] px-2.5 text-[12px] font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Kembali
                </button>
              )}

              <button
                type="button"
                onClick={goNext}
                className="h-[30px] rounded-[7px] bg-[#10345b] px-3 text-[12px] font-semibold text-white transition hover:bg-[#142b45] dark:bg-[#1557b0] dark:hover:bg-blue-700"
              >
                {isLast ? "Selesai" : "Lanjut"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
