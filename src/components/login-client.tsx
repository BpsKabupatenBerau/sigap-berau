"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Check, ArrowRight, ClipboardList } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export function LoginClient({
  registrationOpen = true,
}: {
  registrationOpen?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Email atau kata sandi salah.");
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Gagal menghubungi peladen. Periksa koneksi Anda.");
      setLoading(false);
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
            Portal Pembinaan Statistik Sektoral Kabupaten Berau
          </h1>
          <p className="text-[14px] leading-relaxed text-[#bfd3e8]">
            Penilaian EPSS, jadwal pembinaan, materi rujukan, dan asesmen
            kesiapan perangkat daerah dalam satu sistem terpadu.
          </p>
        </div>

        <p className="text-[12px] text-[#8faec9]">
          © 2026 Badan Pusat Statistik Kabupaten Berau
        </p>
      </aside>

      {/* Right Login Form Area */}
      <main className="flex flex-1 flex-col justify-between px-6 py-6 sm:px-12 lg:px-16 lg:py-10">
        <div className="flex items-center justify-between">
          {/* Logo tampil di sini hanya pada layar mobile saat panel kiri disembunyikan */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="h-8 w-8 overflow-hidden rounded-full bg-[#10345b]">
              <img
                src="/assets/logo-sigap-emblem.jpg"
                alt="SIGAP BERAU"
                width={32}
                height={32}
                className="h-full w-full scale-110 object-cover"
              />
            </div>
            <span className="text-[15px] font-bold tracking-tight text-[#10345b] dark:text-white">
              SIGAP <span className="text-[#087f80]">BERAU</span>
            </span>
          </div>

          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-[380px]">
          <h2 className="text-[24px] font-bold tracking-tight text-[#142b45] dark:text-white">
            Masuk
          </h2>
          <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">
            Masuk menggunakan akun instansi Anda.
          </p>

          {error && (
            <div className="mt-4 rounded-[8px] border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                suppressHydrationWarning
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@beraukab.go.id"
                className="mt-1.5 h-[44px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 text-[14px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-[13px] font-medium text-[#142b45] dark:text-slate-200"
              >
                Kata Sandi
              </label>
              <div className="relative mt-1.5">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  suppressHydrationWarning
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="h-[44px] w-full rounded-[8px] border border-slate-200 bg-white px-3.5 pr-10 text-[14px] text-[#142b45] placeholder:text-slate-400 focus:border-[#1557b0] focus:outline-none focus:ring-2 focus:ring-[#1557b0]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Tampilkan kata sandi"
                >
                  {showPassword ? (
                    <Eye className="h-[18px] w-[18px]" />
                  ) : (
                    <EyeOff className="h-[18px] w-[18px]" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-0.5 text-[13px]">
              <button
                type="button"
                onClick={() => setRememberMe(!rememberMe)}
                className="flex items-center gap-2 text-slate-600 dark:text-slate-300"
              >
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                    rememberMe
                      ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-500 dark:bg-blue-600"
                      : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                  }`}
                >
                  {rememberMe && <Check className="h-3 w-3" />}
                </span>
                <span>Ingat sesi ini</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-[44px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#10345b] px-5 text-[14px] font-semibold text-white transition hover:bg-[#142b45] disabled:opacity-60 dark:bg-[#1557b0] dark:hover:bg-blue-700"
            >
              <span>{loading ? "Memverifikasi..." : "Masuk"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {registrationOpen && (
            <p className="mt-4 text-center text-[13px] text-slate-500 dark:text-slate-400">
              Belum punya akun?{" "}
              <Link
                href="/register"
                className="font-semibold text-[#1557b0] hover:underline dark:text-blue-400"
              >
                Buat akun baru
              </Link>
            </p>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
            <Link
              href="/asesmen-publik"
              className="flex h-[42px] w-full items-center justify-between rounded-[8px] border border-slate-200 bg-slate-50/80 px-3.5 text-[13px] font-medium text-[#142b45] transition hover:border-[#087f80]/50 hover:bg-teal-50/40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <span className="inline-flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-[#087f80]" />
                <span>Asesmen Kesiapan OPD (Tanpa Login)</span>
              </span>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </div>

        <footer className="text-center text-[11.5px] text-slate-400">
          BPS Kabupaten Berau · Jl. Mangga II Tanjung Redeb · (0554) 21084
        </footer>
      </main>
    </div>
  );
}
