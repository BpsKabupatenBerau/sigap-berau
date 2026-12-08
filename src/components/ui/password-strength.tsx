"use client";

import * as React from "react";
import gsap from "gsap";
import { Check, Circle } from "lucide-react";

export interface PasswordRuleResult {
  id: string;
  label: string;
  passed: boolean;
  required?: boolean;
}

export function evaluatePassword(password: string) {
  const rules: PasswordRuleResult[] = [
    {
      id: "length",
      label: "Minimal 8 karakter",
      passed: password.length >= 8,
      required: true,
    },
    {
      id: "case",
      label: "Huruf besar & kecil",
      passed: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    {
      id: "number",
      label: "Mengandung angka",
      passed: /\d/.test(password),
    },
    {
      id: "symbol",
      label: "Karakter simbol (!@#)",
      passed: /[^A-Za-z0-9]/.test(password),
    },
  ];

  const passedCount = rules.filter((r) => r.passed).length;
  const hasMinLength = password.length >= 8;

  // Skor 0..4 (jika < 8 karakter, maksimal skor 1)
  const score =
    password.length === 0 ? 0 : hasMinLength ? passedCount : Math.min(1, passedCount || 1);

  const meta =
    score <= 1
      ? {
          label: "Lemah",
          textClass: "text-rose-600 dark:text-rose-400",
          barClass: "bg-rose-500",
        }
      : score === 2
      ? {
          label: "Cukup",
          textClass: "text-amber-600 dark:text-amber-400",
          barClass: "bg-amber-500",
        }
      : score === 3
      ? {
          label: "Kuat",
          textClass: "text-[#087f80] dark:text-teal-400",
          barClass: "bg-[#087f80]",
        }
      : {
          label: "Sangat Kuat",
          textClass: "text-emerald-600 dark:text-emerald-400",
          barClass: "bg-emerald-500",
        };

  return { rules, score, hasMinLength, meta };
}

export function PasswordStrengthMeter({
  password,
  visible,
}: {
  password: string;
  visible: boolean;
}) {
  const { rules, score, meta } = React.useMemo(
    () => evaluatePassword(password),
    [password]
  );

  const wrapRef = React.useRef<HTMLDivElement | null>(null);
  const prevPassedRef = React.useRef<Record<string, boolean>>({});
  const prevScoreRef = React.useRef<number>(0);

  // Smooth reveal when opened
  React.useEffect(() => {
    if (!visible || !wrapRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    gsap.fromTo(
      wrapRef.current,
      { opacity: 0, y: -4 },
      { opacity: 1, y: 0, duration: 0.22, ease: "power2.out", clearProps: "transform" }
    );
  }, [visible]);

  // Tactile GSAP pop on newly-passed rule icons & newly-filled strength bars
  React.useEffect(() => {
    if (!visible || !wrapRef.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    for (const rule of rules) {
      const wasPassed = Boolean(prevPassedRef.current[rule.id]);
      if (rule.passed && !wasPassed && !reduced) {
        const iconEl = wrapRef.current.querySelector<HTMLElement>(
          `[data-pw-rule="${rule.id}"]`
        );
        if (iconEl) {
          gsap.fromTo(
            iconEl,
            { scale: 0.55, rotate: -14 },
            {
              scale: 1,
              rotate: 0,
              duration: 0.34,
              ease: "back.out(2.2)",
              clearProps: "transform",
            }
          );
        }
      }
      prevPassedRef.current[rule.id] = rule.passed;
    }

    if (score > prevScoreRef.current && !reduced) {
      const barEl = wrapRef.current.querySelector<HTMLElement>(
        `[data-pw-bar="${score}"]`
      );
      if (barEl) {
        gsap.fromTo(
          barEl,
          { scaleX: 0.25 },
          {
            scaleX: 1,
            transformOrigin: "0% 50%",
            duration: 0.28,
            ease: "power2.out",
            clearProps: "transform",
          }
        );
      }
    }
    prevScoreRef.current = score;
  }, [rules, score, visible]);

  if (!visible) return null;

  return (
    <div
      ref={wrapRef}
      className="mt-2 rounded-[8px] border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70"
    >
      {/* 4-segment strength bar + label */}
      <div className="flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-4 gap-1.5">
          {[1, 2, 3, 4].map((seg) => {
            const active = score >= seg;
            return (
              <div
                key={seg}
                className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
              >
                <div
                  data-pw-bar={seg}
                  className={`h-full w-full rounded-full transition-colors duration-200 ${
                    active ? meta.barClass : "bg-transparent"
                  }`}
                />
              </div>
            );
          })}
        </div>

        <span className="flex shrink-0 items-center gap-1.5 text-[11px]">
          <span
            className={`font-mono tabular-nums ${
              password.length >= 8
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-slate-400 dark:text-slate-500"
            }`}
          >
            {password.length >= 8 ? `${password.length} kar.` : `${password.length}/8`}
          </span>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <span
            className={`font-semibold ${
              password.length > 0
                ? meta.textClass
                : "text-slate-400 dark:text-slate-500"
            }`}
          >
            {password.length > 0 ? meta.label : "Belum diisi"}
          </span>
        </span>
      </div>

      {/* 2x2 compact live rules checklist */}
      <div className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1">
        {rules.map((rule) => (
          <div
            key={rule.id}
            className={`flex items-center gap-1.5 text-[11.5px] transition-colors ${
              rule.passed
                ? "font-medium text-emerald-700 dark:text-emerald-400"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            <span
              data-pw-rule={rule.id}
              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                rule.passed
                  ? "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                  : "text-slate-300 dark:text-slate-600"
              }`}
            >
              {rule.passed ? (
                <Check className="h-2.5 w-2.5 stroke-[2.75]" />
              ) : (
                <Circle className="h-2 w-2 fill-current" />
              )}
            </span>
            <span className="truncate">{rule.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
