"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  CalendarDays,
  Library,
  ClipboardCheck,
  ClipboardList,
  Users,
  LogOut,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  UserCheck,
  RotateCcw,
  Menu,
  X,
  UserCog,
  ChevronDown,
  Sun,
  Moon,
  Monitor,
  HelpCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { OnboardingTour } from "@/components/onboarding-tour";
import { ActiveSession, getRoleLabel } from "@/lib/roles";
import { cn, formatDateId } from "@/lib/utils";

export interface NotificationItem {
  id: string;
  type: "EPSS_SUBMISSION" | "ASSESSMENT_SUBMISSION";
  title: string;
  description: string;
  opdShortName: string;
  href: string;
  createdAt: string;
}

interface ImpersonationCandidate {
  id: string;
  name: string;
  email: string;
  role: string;
  opdShortName: string | null;
}

export function DashboardShell({
  session,
  impersonationCandidates,
  notifications = [],
  children,
}: {
  session: ActiveSession;
  impersonationCandidates: ImpersonationCandidate[];
  notifications?: NotificationItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [switchingRole, setSwitchingRole] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [accountOpen, setAccountOpen] = React.useState(false);
  const [tourReplayCount, setTourReplayCount] = React.useState(0);
  const [notifFilter, setNotifFilter] = React.useState<
    "ALL" | "EPSS_SUBMISSION" | "ASSESSMENT_SUBMISSION"
  >("ALL");
  const [readIds, setReadIds] = React.useState<string[]>([]);

  const unreadCount = notifications.filter(
    (n) => !readIds.includes(n.id)
  ).length;

  const filteredNotifications = notifications.filter(
    (n) => notifFilter === "ALL" || n.type === notifFilter
  );

  const { realUser, effectiveUser, isImpersonating } = session;

  // Profile Edit Modal State
  const [showProfileModal, setShowProfileModal] = React.useState(false);
  const [profName, setProfName] = React.useState(effectiveUser.name);
  const [profEmail, setProfEmail] = React.useState(effectiveUser.email);
  const [profNip, setProfNip] = React.useState(effectiveUser.nip || "");
  const [profJabatan, setProfJabatan] = React.useState(
    effectiveUser.jabatan || ""
  );
  const [profPhone, setProfPhone] = React.useState(effectiveUser.phone || "");
  const [profNewPassword, setProfNewPassword] = React.useState("");
  const [savingProfile, setSavingProfile] = React.useState(false);
  const [profileFeedback, setProfileFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  function openProfileModal() {
    setAccountOpen(false);
    setProfName(effectiveUser.name);
    setProfEmail(effectiveUser.email);
    setProfNip(effectiveUser.nip || "");
    setProfJabatan(effectiveUser.jabatan || "");
    setProfPhone(effectiveUser.phone || "");
    setProfNewPassword("");
    setProfileFeedback(null);
    setShowProfileModal(true);
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profName,
          email: profEmail,
          nip: profNip,
          jabatan: profJabatan,
          phone: profPhone,
          newPassword: profNewPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setProfileFeedback({
          type: "error",
          text: data.error || "Gagal memperbarui profil.",
        });
        return;
      }

      setProfileFeedback({
        type: "success",
        text: data.message || "Profil diperbarui.",
      });
      setProfNewPassword("");
      router.refresh();
    } finally {
      setSavingProfile(false);
    }
  }

  const initials = effectiveUser.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

  async function handleLogout() {
    setAccountOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function handleImpersonateChange(targetUserId: string) {
    setSwitchingRole(true);
    try {
      await fetch("/api/auth/impersonate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetUserId }),
      });
      router.refresh();
    } finally {
      setSwitchingRole(false);
    }
  }

  const navItems = [
    {
      href: "/dashboard",
      label: "Beranda",
      tourId: "nav-dashboard",
      icon: LayoutDashboard,
      exact: true,
      show: true,
    },
    {
      href: "/dashboard/pembinaan",
      label: "Jadwal Pembinaan",
      tourId: "nav-pembinaan",
      icon: CalendarDays,
      exact: false,
      show: true,
    },
    {
      href: "/dashboard/materi",
      label: "Materi",
      tourId: "nav-materi",
      icon: Library,
      exact: false,
      show: true,
    },
    {
      href: "/dashboard/asesmen",
      label: "Asesmen",
      tourId: "nav-asesmen",
      icon: ClipboardList,
      exact: false,
      show: true,
    },
    {
      href: "/dashboard/epss",
      label: "Penilaian EPSS",
      tourId: "nav-epss",
      icon: ClipboardCheck,
      exact: false,
      show: true,
    },
    {
      href: "/dashboard/users",
      label: "Pengguna & OPD",
      tourId: "nav-users",
      icon: Users,
      exact: false,
      show: realUser.role === "SUPERADMIN",
    },
  ].filter((item) => item.show);

  return (
    <div className="flex min-h-screen w-full bg-[#f6f8fb] text-[#142b45] dark:bg-slate-950 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Bersih: Hanya Brand + Menu Utama */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-screen shrink-0 flex-col overflow-hidden bg-[#10345b] text-white transition-all duration-200 lg:sticky lg:top-0",
          collapsed ? "w-[72px]" : "w-[240px]",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "flex h-[60px] shrink-0 items-center border-b border-white/10 px-3.5",
            collapsed ? "justify-center" : "justify-between gap-2"
          )}
        >
          <Link
            href="/dashboard"
            className={cn(
              "flex items-center overflow-hidden",
              collapsed ? "justify-center" : "min-w-0 flex-1 gap-2.5"
            )}
            title="SIGAP BERAU"
          >
            <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#10345b] ring-1 ring-[#90dfd7]/50">
              <img
                src="/assets/logo-sigap-emblem.jpg"
                alt="SIGAP BERAU"
                width={32}
                height={32}
                className="h-full w-full scale-110 object-cover"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1 overflow-hidden">
                <p className="truncate text-[14px] font-bold tracking-tight text-white">
                  SIGAP <span className="text-[#90dfd7]">BERAU</span>
                </p>
                <p className="truncate text-[10.5px] text-[#acc5df]">
                  BPS Kab. Berau
                </p>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="hidden shrink-0 items-center justify-center rounded-md p-1.5 text-[#acc5df] hover:bg-white/10 hover:text-white lg:inline-flex"
              title="Ciutkan navigasi"
              aria-label="Ciutkan navigasi"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="shrink-0 rounded-md p-1.5 text-[#acc5df] hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Menu Navigasi Utama */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.exact
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-tour={item.tourId}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    "flex h-[40px] items-center gap-3 rounded-[8px] px-3 text-[13px] font-medium transition-colors",
                    isActive
                      ? "bg-[#1557b0] text-white"
                      : "text-[#bfd3e8] hover:bg-white/10 hover:text-white",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Tombol Perluas saat Sidebar Diciutkan */}
        {collapsed && (
          <div className="hidden shrink-0 border-t border-white/10 p-3 lg:flex lg:justify-center">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#acc5df] hover:bg-white/10 hover:text-white"
              title="Perluas navigasi"
              aria-label="Perluas navigasi"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Banner Impersonasi Superadmin */}
        {isImpersonating && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-400 px-5 py-2 text-[12.5px] font-medium text-slate-950">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 shrink-0" />
              <span>
                Impersonasi aktif: <strong>{effectiveUser.name}</strong> (
                {getRoleLabel(effectiveUser.role)}
                {effectiveUser.opdShortName
                  ? ` · ${effectiveUser.opdShortName}`
                  : ""}
                )
              </span>
            </div>
            <button
              type="button"
              disabled={switchingRole}
              onClick={() => handleImpersonateChange("STOP")}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-950 px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Kembali ke Superadmin</span>
            </button>
          </div>
        )}

        {/* Topbar Ringkas (60px) */}
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-4 sm:px-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-1.5 text-[#142b45] lg:hidden dark:border-slate-700 dark:text-slate-200"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="truncate text-[13.5px] font-semibold text-[#142b45] dark:text-white">
              {effectiveUser.opdName ||
                (effectiveUser.role === "WALIDATA"
                  ? "Walidata Daerah · Kabupaten Berau"
                  : "BPS Kabupaten Berau")}
            </span>
            <Badge
              variant={
                effectiveUser.role === "SUPERADMIN"
                  ? "default"
                  : effectiveUser.role === "PEMBINA_SEKTORAL"
                    ? "teal"
                    : effectiveUser.role === "WALIDATA"
                      ? "warning"
                      : "secondary"
              }
              className="hidden sm:inline-flex"
            >
              {getRoleLabel(effectiveUser.role)}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Switcher Peran Khusus Superadmin */}
            {realUser.role === "SUPERADMIN" && (
              <div className="hidden w-[225px] md:block">
                <SearchableSelect
                  ariaLabel="Pilih peran aktif"
                  disabled={switchingRole}
                  value={isImpersonating ? effectiveUser.id : "STOP"}
                  onChange={handleImpersonateChange}
                  leadingIcon={
                    <UserCheck className="h-3.5 w-3.5 text-[#087f80]" />
                  }
                  searchPlaceholder="Cari pengguna / OPD..."
                  popoverMinWidth={270}
                  triggerClassName="h-[34px] bg-slate-50/80 px-2.5 text-[12px] font-medium dark:bg-slate-800"
                  options={[
                    {
                      value: "STOP",
                      label: "Superadmin (BPS)",
                      description: "Akun utama Superadmin",
                    },
                    ...impersonationCandidates.map((cand) => ({
                      value: cand.id,
                      label:
                        cand.role === "PEMBINA_SEKTORAL"
                          ? `Pembina · ${cand.name}`
                          : cand.role === "WALIDATA"
                          ? `Walidata · ${cand.name}`
                          : `${cand.opdShortName || "OPD"} · ${cand.name}`,
                      description: cand.email,
                      keywords: [
                        cand.name,
                        cand.email,
                        cand.opdShortName || "",
                        cand.role,
                      ],
                    })),
                  ]}
                />
              </div>
            )}

            {/* Tombol Panduan / Ulangi Tutorial */}
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setAccountOpen(false);
                setTourReplayCount((c) => c + 1);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#142b45] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              title="Ulangi panduan aplikasi"
              aria-label="Ulangi panduan aplikasi"
            >
              <HelpCircle className="h-[18px] w-[18px]" />
            </button>

            {/* Notifikasi */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAccountOpen(false);
                  setNotifOpen(!notifOpen);
                }}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-[#142b45] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                title="Notifikasi"
                aria-label="Notifikasi"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#087f80] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                  />
                  <div className="absolute right-0 top-11 z-50 w-[320px] sm:w-[370px] overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                      <span className="text-[13.5px] font-semibold text-[#142b45] dark:text-white">
                        Notifikasi
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setReadIds(notifications.map((n) => n.id))
                          }
                          className="text-[11.5px] font-medium text-[#1557b0] hover:underline dark:text-blue-400"
                        >
                          Tandai dibaca
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 border-b border-slate-100 px-3 py-2 text-[11.5px] dark:border-slate-800">
                      {[
                        { key: "ALL", label: "Semua" },
                        { key: "EPSS_SUBMISSION", label: "EPSS" },
                        { key: "ASSESSMENT_SUBMISSION", label: "Asesmen" },
                      ].map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() =>
                            setNotifFilter(
                              tab.key as
                              | "ALL"
                              | "EPSS_SUBMISSION"
                              | "ASSESSMENT_SUBMISSION"
                            )
                          }
                          className={`rounded-md px-2.5 py-1 font-medium transition ${notifFilter === tab.key
                            ? "bg-slate-100 text-[#142b45] dark:bg-slate-800 dark:text-white"
                            : "text-slate-500 hover:text-[#142b45] dark:text-slate-400"
                            }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-[340px] divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {filteredNotifications.length > 0 ? (
                        filteredNotifications.map((item) => {
                          const isUnread = !readIds.includes(item.id);
                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              onClick={() => {
                                if (!readIds.includes(item.id)) {
                                  setReadIds((prev) => [...prev, item.id]);
                                }
                                setNotifOpen(false);
                              }}
                              className={`block px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${isUnread
                                ? "bg-blue-50/40 dark:bg-blue-950/20"
                                : ""
                                }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                                <span className="font-medium text-slate-600 dark:text-slate-300">
                                  {item.type === "EPSS_SUBMISSION"
                                    ? "EPSS"
                                    : "Asesmen"}
                                </span>
                                <span>{formatDateId(item.createdAt)}</span>
                              </div>
                              <p className="mt-0.5 text-[12.5px] font-medium text-[#142b45] dark:text-white">
                                {item.title}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                                {item.description}
                              </p>
                            </Link>
                          );
                        })
                      ) : (
                        <div className="px-4 py-8 text-center text-[12.5px] text-slate-400">
                          Tidak ada notifikasi.
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Menu Akun Tunggal (Edit Profil, Tema, Keluar) */}
            <div className="relative" data-tour="topbar-account">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  setAccountOpen(!accountOpen);
                }}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex h-9 items-center gap-2 rounded-lg border border-transparent px-1.5 text-left transition hover:border-slate-200 hover:bg-slate-50 dark:hover:border-slate-700 dark:hover:bg-slate-800"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#10345b] text-[11px] font-bold text-white dark:bg-[#1557b0]">
                  {initials}
                </div>
                <span className="hidden max-w-[140px] truncate text-[13px] font-medium text-[#142b45] sm:inline dark:text-slate-100">
                  {effectiveUser.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {accountOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setAccountOpen(false)}
                  />
                  <div
                    role="menu"
                    className="absolute right-0 top-11 z-50 w-[240px] overflow-hidden rounded-[12px] border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="border-b border-slate-100 px-3.5 py-2.5 dark:border-slate-800">
                      <p className="truncate text-[13px] font-semibold text-[#142b45] dark:text-white">
                        {effectiveUser.name}
                      </p>
                      <p className="truncate text-[11.5px] text-slate-500 dark:text-slate-400">
                        {effectiveUser.email}
                      </p>
                    </div>

                    <div className="border-b border-slate-100 p-1.5 dark:border-slate-800">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={openProfileModal}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <UserCog className="h-4 w-4 text-slate-500" />
                        <span>Edit Profil</span>
                      </button>
                    </div>

                    {/* Pengaturan Tema terintegrasi */}
                    <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
                      <p className="mb-1.5 text-[11px] font-medium text-slate-400">
                        Tema
                      </p>
                      <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                        {[
                          { id: "light", label: "Terang", icon: Sun },
                          { id: "dark", label: "Gelap", icon: Moon },
                          { id: "system", label: "Sistem", icon: Monitor },
                        ].map((opt) => {
                          const Icon = opt.icon;
                          const active = theme === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTheme(opt.id)}
                              className={cn(
                                "flex items-center justify-center gap-1 rounded-md py-1 text-[11px] font-medium transition",
                                active
                                  ? "bg-white text-[#142b45] shadow-2xs dark:bg-slate-700 dark:text-white"
                                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
                              )}
                            >
                              <Icon className="h-3 w-3" />
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="p-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 sm:px-7 sm:py-7">{children}</main>

        {/* Footer Minimal */}
        <footer className="border-t border-slate-200/80 bg-white px-4 py-3 text-[11.5px] text-slate-400 sm:px-7 dark:border-slate-800 dark:bg-slate-900">
          © 2026 BPS Kabupaten Berau · SIGAP BERAU
        </footer>
      </div>

      {/* Tutorial Awal Interaktif (GSAP) */}
      <OnboardingTour
        userId={effectiveUser.id}
        userName={effectiveUser.name}
        role={effectiveUser.role}
        replaySignal={tourReplayCount}
      />

      {/* Modal Edit Profil */}
      {showProfileModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 overflow-y-auto"
          onClick={() => setShowProfileModal(false)}
        >
          <div
            className="my-8 w-full max-w-lg rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                Edit Profil
              </h3>
              <button
                type="button"
                onClick={() => setShowProfileModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {profileFeedback && (
              <div
                className={`mt-4 rounded-lg border px-3 py-2.5 text-[12.5px] font-medium ${profileFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
              >
                {profileFeedback.text}
              </div>
            )}

            <form
              onSubmit={handleSaveProfile}
              className="mt-4 space-y-3.5 text-[13px]"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    NIP
                  </label>
                  <input
                    type="text"
                    value={profNip}
                    onChange={(e) => setProfNip(e.target.value)}
                    placeholder="Opsional"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={profEmail}
                    onChange={(e) => setProfEmail(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    placeholder="08..."
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={profJabatan}
                  onChange={(e) => setProfJabatan(e.target.value)}
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Kata Sandi Baru{" "}
                  <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <input
                  type="password"
                  value={profNewPassword}
                  onChange={(e) => setProfNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="h-[36px] rounded-lg px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="h-[36px] rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50"
                >
                  {savingProfile ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
