"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import gsap from "gsap";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { PasswordStrengthMeter } from "@/components/ui/password-strength";
import type { RegistrationMode } from "@/lib/registration-settings";

type FieldKey =
  | "name"
  | "jabatan"
  | "email"
  | "opdName"
  | "password"
  | "confirmPassword";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function RegisterClient({
  registrationMode,
  existingOpds,
}: {
  registrationMode: RegistrationMode;
  existingOpds: Array<{ id: string; name: string; shortName: string }>;
}) {
  const [name, setName] = React.useState("");
  const [jabatan, setJabatan] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [opdName, setOpdName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passwordFocused, setPasswordFocused] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);

  const [touched, setTouched] = React.useState<Record<FieldKey, boolean>>({
    name: false,
    jabatan: false,
    email: false,
    opdName: false,
    password: false,
    confirmPassword: false,
  });
  const [submittedOnce, setSubmittedOnce] = React.useState(false);

  const fieldRefs = React.useRef<Record<FieldKey, HTMLDivElement | null>>({
    name: null,
    jabatan: null,
    email: null,
    opdName: null,
    password: null,
    confirmPassword: null,
  });
  const progressBarRef = React.useRef<HTMLDivElement | null>(null);
  const errorBannerRef = React.useRef<HTMLDivElement | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [doneResult, setDoneResult] = React.useState<{
    autoApproved: boolean;
    message: string;
  } | null>(null);

  const opdOptions = React.useMemo(
    () =>
      existingOpds.map((o) => ({
        value: o.name,
        label: o.name,
        description: o.shortName,
        keywords: [o.shortName],
      })),
    [existingOpds]
  );

  // Per-field live validation
  const validation = React.useMemo(() => {
    const errors: Record<FieldKey, string | null> = {
      name:
        name.trim().length === 0
          ? "Nama lengkap wajib diisi."
          : name.trim().length < 3
          ? "Nama lengkap minimal 3 karakter."
          : null,
      jabatan:
        jabatan.trim().length === 0
          ? "Jabatan wajib diisi."
          : jabatan.trim().length < 2
          ? "Jabatan terlalu singkat."
          : null,
      email:
        email.trim().length === 0
          ? "Alamat email wajib diisi."
          : !EMAIL_REGEX.test(email.trim())
          ? "Format alamat email belum valid."
          : null,
      opdName:
        opdName.trim().length === 0
          ? "Pilih atau tuliskan nama OPD Anda."
          : null,
      password:
        password.length === 0
          ? "Kata sandi wajib diisi."
          : password.length < 8
          ? "Kata sandi minimal 8 karakter."
          : null,
      confirmPassword:
        confirmPassword.length === 0
          ? "Konfirmasi kata sandi wajib diisi."
          : confirmPassword !== password
          ? "Konfirmasi kata sandi belum cocok."
          : null,
    };

    const validMap: Record<FieldKey, boolean> = {
      name: errors.name === null,
      jabatan: errors.jabatan === null,
      email: errors.email === null,
      opdName: errors.opdName === null,
      password: errors.password === null,
      confirmPassword: errors.confirmPassword === null,
    };

    const completedCount = Object.values(validMap).filter(Boolean).length;
    return { errors, validMap, completedCount, total: 6 };
  }, [name, jabatan, email, opdName, password, confirmPassword]);

  // Smooth GSAP progress bar tween for overall form readiness
  React.useEffect(() => {
    const bar = progressBarRef.current;
    if (!bar) return;
    const ratio = validation.completedCount / validation.total;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(bar, {
      scaleX: ratio,
      transformOrigin: "0% 50%",
      duration: reduced ? 0 : 0.35,
      ease: "power2.out",
    });
  }, [validation.completedCount, validation.total]);

  // Subtle entrance for server error banner
  React.useEffect(() => {
    if (!error || !errorBannerRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      errorBannerRef.current,
      { opacity: 0, y: -6 },
      { opacity: 1, y: 0, duration: 0.25, ease: "power2.out", clearProps: "transform" }
    );
  }, [error]);

  function markTouched(field: FieldKey) {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }

  function showFieldError(field: FieldKey): string | null {
    if (!touched[field] && !submittedOnce) return null;
    return validation.errors[field];
  }

  function isFieldValid(field: FieldKey): boolean {
    return validation.validMap[field] && (touched[field] || submittedOnce);
  }

  function shakeField(field: FieldKey) {
    const el = fieldRefs.current[field];
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    const focusable = el.querySelector<HTMLElement>("input, button");
    focusable?.focus();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      el,
      { x: 0 },
      {
        keyframes: [{ x: -6 }, { x: 6 }, { x: -4 }, { x: 4 }, { x: 0 }],
        duration: 0.34,
        ease: "power2.out",
        clearProps: "transform",
      }
    );
  }

  function getInputClass(field: FieldKey, extraPadding = "pr-9") {
    const hasErr = Boolean(showFieldError(field));
    const isOk = isFieldValid(field);
    return `h-[42px] w-full rounded-[8px] border bg-white px-3.5 ${extraPadding} text-[13.5px] text-[#142b45] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
      hasErr
        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700"
        : isOk
        ? "border-emerald-400/80 focus:border-[#1557b0] focus:ring-[#1557b0]/20 dark:border-emerald-700/80"
        : "border-slate-200 focus:border-[#1557b0] focus:ring-[#1557b0]/20 dark:border-slate-700"
    }`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmittedOnce(true);

    const order: FieldKey[] = [
      "name",
      "jabatan",
      "email",
      "opdName",
      "password",
      "confirmPassword",
    ];
    const firstInvalid = order.find((k) => validation.errors[k] !== null);
    if (firstInvalid) {
      if (firstInvalid === "password") setPasswordFocused(true);
      shakeField(firstInvalid);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          jabatan: jabatan.trim(),
          email: email.trim(),
          opdName: opdName.trim(),
          password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal mendaftarkan akun.");
        return;
      }

      setDoneResult({
        autoApproved: Boolean(data.autoApproved),
        message:
          data.message ||
          "Pendaftaran berhasil. Silakan tunggu konfirmasi Administrator.",
      });
    } catch {
      setError("Gagal menghubungi peladen. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  const allReady = validation.completedCount === validation.total;

  return (
    <div className="flex min-h-screen w-full flex-col bg-white lg:flex-row dark:bg-slate-950">
      {/* Left Institutional Brand Panel (Desktop) */}
      <aside className="hidden w-[44%] max-w-[540px] flex-col justify-between bg-[#10345b] px-12 py-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-[#10345b] ring-1 ring-[#90dfd7]/60">
            <img
              src="/assets/logo-sigap-emblem.jpg"
              alt="SIGAP BERAU"
              width={40}
              height={40}
              className="h-full w-full scale-110 object-cover"
            />
          </div>
          <div>
            <p className="text-[16px] font-bold tracking-tight text-white">
              SIGAP <span className="text-[#90dfd7]">BERAU</span>
            </p>
            <p className="text-[11.5px] text-[#acc5df]">BPS Kabupaten Berau</p>
          </div>
        </div>

        <div className="max-w-sm space-y-3">
          <h1 className="text-[28px] font-bold leading-[1.25] tracking-tight text-white">
            Pendaftaran Akun Operator OPD
          </h1>
          <p className="text-[14px] leading-relaxed text-[#bfd3e8]">
            Daftarkan akun instansi Anda untuk mengakses penilaian EPSS, materi
            pembinaan, dan kuesioner kesiapan statistik sektoral.
          </p>
        </div>

        <p className="text-[12px] text-[#8faec9]">
          © 2026 Badan Pusat Statistik Kabupaten Berau
        </p>
      </aside>

      {/* Right Register Form Area */}
      <main className="flex flex-1 flex-col justify-between px-6 py-6 sm:px-12 lg:px-16 lg:py-10">
        <div className="flex items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 transition hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke masuk</span>
          </Link>

          <ThemeToggle />
        </div>

        <div className="mx-auto my-8 w-full max-w-[400px]">
          {registrationMode === "CLOSED" ? (
            <div className="rounded-[12px] border border-slate-200 bg-slate-50/70 p-6 text-center dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="mt-3.5 text-[18px] font-semibold text-[#142b45] dark:text-white">
                Pendaftaran Ditutup
              </h2>
              <p className="mt-1.5 text-[13px] text-slate-500 dark:text-slate-400">
                Pendaftaran akun baru sedang ditutup oleh Administrator BPS
                Kabupaten Berau.
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex h-[40px] items-center justify-center rounded-[8px] bg-[#10345b] px-5 text-[13px] font-semibold text-white hover:bg-[#142b45]"
              >
                Kembali ke Halaman Masuk
              </Link>
            </div>
          ) : doneResult ? (
            <div className="rounded-[12px] border border-emerald-200 bg-emerald-50/60 p-6 text-center dark:border-emerald-900 dark:bg-emerald-950/30">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
              <h2 className="mt-3 text-[18px] font-semibold text-[#142b45] dark:text-white">
                {doneResult.autoApproved
                  ? "Akun Berhasil Dibuat"
                  : "Pendaftaran Terkirim"}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 dark:text-slate-300">
                {doneResult.message}
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex h-[40px] items-center justify-center gap-1.5 rounded-[8px] bg-[#10345b] px-5 text-[13px] font-semibold text-white hover:bg-[#142b45]"
              >
                <span>
                  {doneResult.autoApproved
                    ? "Masuk Sekarang"
                    : "Ke Halaman Masuk"}
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <h2 className="text-[24px] font-bold tracking-tight text-[#142b45] dark:text-white">
                    Buat Akun
                  </h2>
                  <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                    {registrationMode === "AUTO_APPROVE"
                      ? "Akun langsung aktif setelah pendaftaran selesai."
                      : "Akun akan aktif setelah dikonfirmasi Administrator."}
                  </p>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                    allReady
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {validation.completedCount}/{validation.total} lengkap
                </span>
              </div>

              {/* Subtle GSAP Readiness Progress Bar */}
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  ref={progressBarRef}
                  className={`h-full w-full origin-left rounded-full transition-colors duration-300 ${
                    allReady
                      ? "bg-emerald-500"
                      : "bg-gradient-to-r from-[#10345b] via-[#1557b0] to-[#087f80]"
                  }`}
                />
              </div>

              {error && (
                <div
                  ref={errorBannerRef}
                  className="mt-4 flex items-start gap-2 rounded-[8px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[12.5px] font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  <span>{error}</span>
                </div>
              )}

              <form
                noValidate
                onSubmit={handleSubmit}
                className="mt-5 space-y-3.5"
              >
                {/* 1. Nama Lengkap */}
                <div
                  ref={(el) => {
                    fieldRefs.current.name = el;
                  }}
                >
                  <label
                    htmlFor="reg-name"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Nama Lengkap
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="reg-name"
                      type="text"
                      value={name}
                      onBlur={() => markTouched("name")}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nama lengkap dan gelar"
                      aria-invalid={Boolean(showFieldError("name"))}
                      className={getInputClass("name")}
                    />
                    {isFieldValid("name") && (
                      <span className="pointer-events-none absolute right-3 top-3 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    )}
                  </div>
                  {showFieldError("name") && (
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{showFieldError("name")}</span>
                    </p>
                  )}
                </div>

                {/* 2. Jabatan */}
                <div
                  ref={(el) => {
                    fieldRefs.current.jabatan = el;
                  }}
                >
                  <label
                    htmlFor="reg-jabatan"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Jabatan
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="reg-jabatan"
                      type="text"
                      value={jabatan}
                      onBlur={() => markTouched("jabatan")}
                      onChange={(e) => setJabatan(e.target.value)}
                      placeholder="Contoh: Pengelola Data Statistik / Pranata Komputer"
                      aria-invalid={Boolean(showFieldError("jabatan"))}
                      className={getInputClass("jabatan")}
                    />
                    {isFieldValid("jabatan") && (
                      <span className="pointer-events-none absolute right-3 top-3 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    )}
                  </div>
                  {showFieldError("jabatan") && (
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{showFieldError("jabatan")}</span>
                    </p>
                  )}
                </div>

                {/* 3. Email */}
                <div
                  ref={(el) => {
                    fieldRefs.current.email = el;
                  }}
                >
                  <label
                    htmlFor="reg-email"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Email
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onBlur={() => markTouched("email")}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@beraukab.go.id"
                      aria-invalid={Boolean(showFieldError("email"))}
                      className={getInputClass("email")}
                    />
                    {isFieldValid("email") && (
                      <span className="pointer-events-none absolute right-3 top-3 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    )}
                  </div>
                  {showFieldError("email") && (
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{showFieldError("email")}</span>
                    </p>
                  )}
                </div>

                {/* 4. Nama OPD */}
                <div
                  ref={(el) => {
                    fieldRefs.current.opdName = el;
                  }}
                >
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="reg-opd"
                      className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                    >
                      Nama OPD / Perangkat Daerah
                    </label>
                    {isFieldValid("opdName") && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                        <span>Terpilih</span>
                      </span>
                    )}
                  </div>
                  <SearchableSelect
                    id="reg-opd"
                    value={opdName}
                    onChange={(val) => {
                      setOpdName(val);
                      markTouched("opdName");
                    }}
                    options={opdOptions}
                    placeholder="Pilih atau cari nama OPD..."
                    searchPlaceholder="Cari nama atau singkatan OPD..."
                    emptyText="OPD tidak ditemukan. Ketik minimal 2 huruf untuk menambahkan."
                    allowCustom
                    customLabelPrefix="Gunakan"
                    className="mt-1"
                    triggerClassName={
                      showFieldError("opdName")
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700"
                        : isFieldValid("opdName")
                        ? "border-emerald-400/80 dark:border-emerald-700/80"
                        : undefined
                    }
                  />
                  {showFieldError("opdName") && (
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{showFieldError("opdName")}</span>
                    </p>
                  )}
                </div>

                {/* 5. Kata Sandi */}
                <div
                  ref={(el) => {
                    fieldRefs.current.password = el;
                  }}
                >
                  <label
                    htmlFor="reg-password"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="reg-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => markTouched("password")}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      aria-invalid={Boolean(showFieldError("password"))}
                      className={getInputClass("password", "pr-10")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label="Tampilkan kata sandi"
                    >
                      {showPassword ? (
                        <Eye className="h-[18px] w-[18px]" />
                      ) : (
                        <EyeOff className="h-[18px] w-[18px]" />
                      )}
                    </button>
                  </div>

                  <PasswordStrengthMeter
                    password={password}
                    visible={
                      passwordFocused ||
                      password.length > 0 ||
                      Boolean(showFieldError("password"))
                    }
                  />
                </div>

                {/* 6. Konfirmasi Kata Sandi */}
                <div
                  ref={(el) => {
                    fieldRefs.current.confirmPassword = el;
                  }}
                >
                  <label
                    htmlFor="reg-confirm"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Konfirmasi Kata Sandi
                  </label>
                  <div className="relative mt-1">
                    <input
                      id="reg-confirm"
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onBlur={() => markTouched("confirmPassword")}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        markTouched("confirmPassword");
                      }}
                      placeholder="Ulangi kata sandi"
                      aria-invalid={Boolean(showFieldError("confirmPassword"))}
                      className={getInputClass("confirmPassword")}
                    />
                    {isFieldValid("confirmPassword") && (
                      <span className="pointer-events-none absolute right-3 top-3 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                    )}
                  </div>
                  {showFieldError("confirmPassword") ? (
                    <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-rose-600 dark:text-rose-400">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      <span>{showFieldError("confirmPassword")}</span>
                    </p>
                  ) : (
                    isFieldValid("confirmPassword") && (
                      <p className="mt-1 flex items-center gap-1 text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                        <span>Kata sandi cocok</span>
                      </p>
                    )
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className={`mt-1 flex h-[44px] w-full items-center justify-center gap-2 rounded-[8px] px-5 text-[14px] font-semibold text-white transition disabled:opacity-60 ${
                    allReady
                      ? "bg-[#087f80] hover:bg-[#066667]"
                      : "bg-[#10345b] hover:bg-[#142b45] dark:bg-[#1557b0] dark:hover:bg-blue-700"
                  }`}
                >
                  <span>{submitting ? "Mendaftarkan..." : "Daftar Akun"}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <p className="mt-5 text-center text-[13px] text-slate-500 dark:text-slate-400">
                Sudah punya akun?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
                >
                  Masuk
                </Link>
              </p>
            </>
          )}
        </div>

        <footer className="text-center text-[11.5px] text-slate-400">
          BPS Kabupaten Berau · Jl. Mangga II Tanjung Redeb · (0554) 21084
        </footer>
      </main>
    </div>
  );
}
