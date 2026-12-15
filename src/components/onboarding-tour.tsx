"use client";

import * as React from "react";
import gsap from "gsap";
import { X } from "lucide-react";
import { UserRole } from "@/lib/roles";

interface TourStep {
  id: string;
  targetId: string;
  title: string;
  description: string;
  placement: "right" | "bottom";
}

function buildStepsForRole(role: UserRole): TourStep[] {
  const epssDesc =
    role === "OPERATOR_OPD"
      ? "Unggah bukti dukung 38 indikator dan klaim level mandiri 1–5."
      : role === "WALIDATA"
      ? "Pilih OPD mana saja untuk melengkapi bukti dukung lintas instansi."
      : "Tinjau bukti dukung OPD dan tetapkan skor kematangan 1–5.";

  const asesmenDesc =
    role === "OPERATOR_OPD" || role === "WALIDATA"
      ? "Isi atau pantau kuesioner kesiapan statistik OPD pada tab khusus."
      : "Kelola kuesioner asesmen dan atur akses publik tanpa login.";

  const steps: TourStep[] = [
    {
      id: "dashboard",
      targetId: "nav-dashboard",
      title: "Beranda",
      description: "Ringkasan progres EPSS dan jadwal pembinaan terdekat.",
      placement: "right",
    },
    {
      id: "epss",
      targetId: "nav-epss",
      title: "Penilaian EPSS",
      description: epssDesc,
      placement: "right",
    },
    {
      id: "asesmen",
      targetId: "nav-asesmen",
      title: "Asesmen Kesiapan",
      description: asesmenDesc,
      placement: "right",
    },
  ];

  if (role === "SUPERADMIN") {
    steps.push({
      id: "users",
      targetId: "nav-users",
      title: "Pengguna & OPD",
      description: "Kelola akun, konfirmasi pendaftar baru, dan impor daftar OPD.",
      placement: "right",
    });
  }

  steps.push({
    id: "account",
    targetId: "topbar-account",
    title: "Akun & Bantuan",
    description: "Edit profil, ganti tema, atau klik ? untuk mengulang panduan.",
    placement: "bottom",
  });

  return steps;
}

export function OnboardingTour({
  userId,
  role,
  replaySignal = 0,
}: {
  userId: string;
  userName?: string;
  role: UserRole;
  replaySignal?: number;
}) {
  const steps = React.useMemo(() => buildStepsForRole(role), [role]);
  const storageKey = `sigap_berau_gsap_tour_v2_${userId}_${role}`;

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

  const currentStep = steps[stepIndex] || steps[0];

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      if (!window.localStorage.getItem(storageKey)) {
        const timer = window.setTimeout(() => {
          setStepIndex(0);
          setDirection(1);
          closingRef.current = false;
          hasPositionedCardRef.current = false;
          setOpen(true);
        }, 500);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  React.useEffect(() => {
    if (replaySignal <= 0) return;
    setStepIndex(0);
    setDirection(1);
    closingRef.current = false;
    hasPositionedCardRef.current = false;
    setOpen(true);
  }, [replaySignal]);

  const finishTour = React.useCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    try {
      window.localStorage.setItem(storageKey, "done");
    } catch {
      // Ignore storage errors
    }

    const notifyClosed = () => {
      window.dispatchEvent(new CustomEvent("sigap:global-tour-closed"));
    };

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || !cardRef.current || !overlayRef.current) {
      setOpen(false);
      closingRef.current = false;
      notifyClosed();
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setOpen(false);
        closingRef.current = false;
        notifyClosed();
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
  }, [storageKey]);

  const goNext = React.useCallback(() => {
    if (stepIndex >= steps.length - 1) {
      finishTour();
      return;
    }
    setDirection(1);
    setStepIndex((prev) => Math.min(prev + 1, steps.length - 1));
  }, [stepIndex, steps.length, finishTour]);

  const goPrev = React.useCallback(() => {
    if (stepIndex <= 0) return;
    setDirection(-1);
    setStepIndex((prev) => Math.max(prev - 1, 0));
  }, [stepIndex]);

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
      const el = document.querySelector<HTMLElement>(
        `[data-tour="${currentStep.targetId}"]`
      );
      if (el) {
        const r = el.getBoundingClientRect();
        if (
          r.width > 4 &&
          r.height > 4 &&
          r.right > 4 &&
          r.left < vw - 4 &&
          r.bottom > 4 &&
          r.top < vh - 4
        ) {
          targetRect = r;
        }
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
      } else {
        const cx = vw / 2;
        const cy = vh / 2;
        gsap.set([cutout, ring], {
          attr: { x: cx, y: cy, width: 0, height: 0, rx: 9 },
        });
        gsap.set(ring, { opacity: 0 });
      }

      let nextX = (vw - cardW) / 2;
      let nextY = (vh - cardH) / 2;

      if (targetRect && vw >= 640) {
        const gap = 14;
        if (currentStep.placement === "right") {
          nextX = targetRect.right + gap;
          nextY = targetRect.top + targetRect.height / 2 - cardH / 2;
        } else {
          nextX = targetRect.right - cardW;
          nextY = targetRect.bottom + gap;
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
      const ratio = (stepIndex + 1) / steps.length;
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

    const rafId = requestAnimationFrame(() => updateLayout(false));
    const handleResize = () => updateLayout(true);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      ctx.revert();
    };
  }, [open, stepIndex, direction, currentStep, steps.length]);

  if (!open) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      ref={rootRef}
      data-global-tour-open="true"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Aplikasi SIGAP BERAU"
      className="fixed inset-0 z-[70] overflow-hidden"
    >
      {/* Dimmer + GSAP Spotlight */}
      <svg
        ref={overlayRef}
        onClick={finishTour}
        className="fixed inset-0 h-full w-full cursor-pointer"
        aria-hidden="true"
      >
        <defs>
          <mask id="sigap-tour-spotlight-mask">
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
          mask="url(#sigap-tour-spotlight-mask)"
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
              {stepIndex + 1} / {steps.length}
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
