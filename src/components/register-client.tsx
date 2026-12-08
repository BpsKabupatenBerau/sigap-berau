"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  X,
} from "lucide-react";
import gsap from "gsap";
import { ThemeToggle } from "@/components/theme-toggle";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { PasswordStrengthMeter } from "@/components/ui/password-strength";
import type { RegistrationMode } from "@/lib/registration-settings";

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
  const passwordFieldRef = React.useRef<HTMLDivElement | null>(null);
  const confirmFieldRef = React.useRef<HTMLDivElement | null>(null);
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

  function shakeField(el: HTMLElement | null) {
    if (!el) return;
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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!opdName.trim()) {
      setError("Silakan pilih atau tuliskan nama OPD Anda.");
      return;
    }
    if (password.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      setPasswordFocused(true);
      shakeField(passwordFieldRef.current);
      return;
    }
    if (password !== confirmPassword) {
      setError("Konfirmasi kata sandi tidak cocok.");
      shakeField(confirmFieldRef.current);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          jabatan,
          email,
          opdName,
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
              <h2 className="text-[24px] font-bold tracking-tight text-[#142b45] dark:text-white">
                Buat Akun
              </h2>
              <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">
                {registrationMode === "AUTO_APPROVE"
                  ? "Akun langsung aktif setelah pendaftaran selesai."
                  : "Akun akan aktif setelah dikonfirmasi Administrator."}
              </p>

              {error && (
                <div className="mt-4 rounded-[8px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nama lengkap dan gelar"
                    className="mt-1 h-[42px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-jabatan"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Jabatan
                  </label>
                  <input
                    id="reg-jabatan"
                    type="text"
                    required
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Contoh: Pengelola Data Statistik / Pranata Komputer"
                    className="mt-1 h-[42px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@beraukab.go.id"
                    className="mt-1 h-[42px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 text-[13.5px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-opd"
                    className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
                  >
                    Nama OPD / Perangkat Daerah
                  </label>
                  <SearchableSelect
                    id="reg-opd"
                    value={opdName}
                    onChange={setOpdName}
                    options={opdOptions}
                    placeholder="Pilih atau cari nama OPD..."
                    searchPlaceholder="Cari nama atau singkatan OPD..."
                    emptyText="OPD tidak ditemukan. Ketik minimal 2 huruf untuk menambahkan."
                    allowCustom
                    customLabelPrefix="Gunakan"
                    className="mt-1"
                  />
                </div>

                <div ref={passwordFieldRef}>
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
                      required
                      minLength={8}
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      className="h-[42px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 pr-10 text-[13.5px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                    visible={passwordFocused || password.length > 0}
                  />
                </div>

                <div ref={confirmFieldRef}>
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
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi kata sandi"
                      className={`h-[42px] w-full rounded-[8px] border bg-white px-3.5 pr-9 text-[13.5px] text-[#142b45] placeholder:text-slate-400 focus:outline-none focus:ring-2 dark:bg-slate-900 dark:text-white ${
                        confirmPassword.length === 0
                          ? "border-slate-200 focus:border-[#1557b0] focus:ring-[#1557b0]/20 dark:border-slate-700"
                          : password === confirmPassword
                          ? "border-emerald-400 focus:border-emerald-500 focus:ring-emerald-500/20 dark:border-emerald-700"
                          : "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700"
                      }`}
                    />
                    {confirmPassword.length > 0 && (
                      <span className="pointer-events-none absolute right-3 top-3">
                        {password === confirmPassword ? (
                          <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <X className="h-4 w-4 text-rose-500 dark:text-rose-400" />
                        )}
                      </span>
                    )}
                  </div>
                  {confirmPassword.length > 0 && (
                    <p
                      className={`mt-1 text-[11.5px] font-medium ${
                        password === confirmPassword
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {password === confirmPassword
                        ? "Kata sandi cocok"
                        : "Kata sandi belum cocok"}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 flex h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#10345b] px-5 text-[14px] font-semibold text-white transition hover:bg-[#142b45] disabled:opacity-60 dark:bg-[#1557b0] dark:hover:bg-blue-700"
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
