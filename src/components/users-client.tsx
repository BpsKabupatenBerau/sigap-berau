"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  UserCheck,
  Search,
  X,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
  Download,
  Upload,
  KeyRound,
  Trash2,
  Building2,
  Pencil,
  Plus,
  Check,
  Clock,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Calendar,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { TypedConfirmModal } from "@/components/ui/typed-confirm-modal";
import { UserRole, getRoleLabel } from "@/lib/roles";
import { formatDateId } from "@/lib/utils";
import type { RegistrationMode } from "@/lib/registration-settings";

export interface ManagedUserItem {
  id: string;
  name: string;
  email: string;
  nip: string | null;
  role: UserRole;
  jabatan: string | null;
  phone: string | null;
  isActive: boolean;
  approvalStatus: string;
  requestedOpdName: string | null;
  createdAt: string;
  opdId: string | null;
  opdName: string | null;
  opdShortName: string | null;
}

export interface ManagedOpdItem {
  id: string;
  code: string;
  name: string;
  shortName: string;
  category: string;
  activity1Name: string | null;
  activity2Name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  _count: {
    users: number;
    submissions: number;
    assessmentResponses: number;
  };
}

export interface ManagedPeriodItem {
  id: string;
  year: number;
  label: string;
  stage: string;
  status: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
  description: string | null;
  submissionCount: number;
}

export function UsersClient({
  users,
  opds,
  periods,
  initialTab = "users",
  initialRegistrationMode,
  realUserId,
  activeEffectiveUserId,
  isImpersonating,
}: {
  users: ManagedUserItem[];
  opds: ManagedOpdItem[];
  periods: ManagedPeriodItem[];
  initialTab?: "users" | "pending" | "opds" | "periods";
  initialRegistrationMode: RegistrationMode;
  realUserId: string;
  activeEffectiveUserId: string;
  isImpersonating: boolean;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<
    "users" | "pending" | "opds" | "periods"
  >(initialTab);

  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [registrationMode, setRegistrationMode] =
    React.useState<RegistrationMode>(initialRegistrationMode);
  const [updatingMode, setUpdatingMode] = React.useState(false);
  const [modeNotice, setModeNotice] = React.useState<string | null>(null);
  const [pendingOpdMap, setPendingOpdMap] = React.useState<
    Record<string, string>
  >({});
  const [processingPendingId, setProcessingPendingId] = React.useState<
    string | null
  >(null);
  const [approvingAll, setApprovingAll] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [opdSearch, setOpdSearch] = React.useState("");
  const [opdSortKey, setOpdSortKey] = React.useState<
    "code" | "name" | "shortName" | "activity" | "users"
  >("code");
  const [opdSortDir, setOpdSortDir] = React.useState<"asc" | "desc">("asc");
  const [showCreateModal, setShowCreateModal] = React.useState(false);

  // OPD create/edit modal state
  const [showOpdModal, setShowOpdModal] = React.useState(false);
  const [editingOpdId, setEditingOpdId] = React.useState<string | null>(null);
  const [opdFormCode, setOpdFormCode] = React.useState("");
  const [opdFormName, setOpdFormName] = React.useState("");
  const [opdFormShortName, setOpdFormShortName] = React.useState("");
  const [opdFormCategory, setOpdFormCategory] = React.useState("Dinas Daerah");
  const [opdFormActivity1, setOpdFormActivity1] = React.useState("");
  const [opdFormActivity2, setOpdFormActivity2] = React.useState("");
  const [opdFormEmail, setOpdFormEmail] = React.useState("");
  const [opdFormPhone, setOpdFormPhone] = React.useState("");
  const [opdFormAddress, setOpdFormAddress] = React.useState("");
  const [savingOpd, setSavingOpd] = React.useState(false);
  const [deletingOpdId, setDeletingOpdId] = React.useState<string | null>(null);
  const [opdFeedback, setOpdFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Excel import modal state (Pengguna)
  const [showExcelModal, setShowExcelModal] = React.useState(false);
  const [excelFile, setExcelFile] = React.useState<File | null>(null);
  const [importingExcel, setImportingExcel] = React.useState(false);
  const [excelFeedback, setExcelFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Excel import modal state (OPD)
  const [showOpdExcelModal, setShowOpdExcelModal] = React.useState(false);
  const [opdExcelFile, setOpdExcelFile] = React.useState<File | null>(null);
  const [importingOpdExcel, setImportingOpdExcel] = React.useState(false);
  const [opdExcelFeedback, setOpdExcelFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Reset Password modal state
  const [resetTargetUser, setResetTargetUser] =
    React.useState<ManagedUserItem | null>(null);
  const [newResetPassword, setNewResetPassword] = React.useState("sigap2026");
  const [resettingPassword, setResettingPassword] = React.useState(false);
  const [resetFeedback, setResetFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Delete & checklist bulk-delete state
  const [selectedUserIds, setSelectedUserIds] = React.useState<string[]>([]);
  const [usersToDelete, setUsersToDelete] = React.useState<ManagedUserItem[]>(
    []
  );
  const [deletingUsers, setDeletingUsers] = React.useState(false);
  const [deleteUsersError, setDeleteUsersError] = React.useState<string | null>(
    null
  );

  // EPSS Period management state
  const [showPeriodModal, setShowPeriodModal] = React.useState(false);
  const [editingPeriodId, setEditingPeriodId] = React.useState<string | null>(
    null
  );
  const [periodFormYear, setPeriodFormYear] = React.useState("");
  const [periodFormLabel, setPeriodFormLabel] = React.useState("");
  const [periodFormStage, setPeriodFormStage] = React.useState("");
  const [periodFormStatus, setPeriodFormStatus] = React.useState("PERSIAPAN");
  const [periodFormStartDate, setPeriodFormStartDate] = React.useState("");
  const [periodFormEndDate, setPeriodFormEndDate] = React.useState("");
  const [periodFormIsActive, setPeriodFormIsActive] = React.useState(false);
  const [savingPeriod, setSavingPeriod] = React.useState(false);
  const [activatingPeriodId, setActivatingPeriodId] = React.useState<
    string | null
  >(null);
  const [deletingPeriodId, setDeletingPeriodId] = React.useState<string | null>(
    null
  );
  const [periodFeedback, setPeriodFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activePeriod = React.useMemo(
    () => periods.find((p) => p.isActive) || null,
    [periods]
  );

  function openCreatePeriodModal() {
    const maxYear =
      periods.length > 0 ? Math.max(...periods.map((p) => p.year)) : 2026;
    const nextYear = maxYear + 1;
    setEditingPeriodId(null);
    setPeriodFormYear(String(nextYear));
    setPeriodFormLabel(`EPSS ${nextYear} — Penilaian Mandiri & Bukti Dukung`);
    setPeriodFormStage("Tahap Persiapan & Unggah Bukti Dukung");
    setPeriodFormStatus("PERSIAPAN");
    setPeriodFormStartDate(`${nextYear}-01-15`);
    setPeriodFormEndDate(`${nextYear}-11-30`);
    setPeriodFormIsActive(false);
    setPeriodFeedback(null);
    setShowPeriodModal(true);
  }

  function openEditPeriodModal(period: ManagedPeriodItem) {
    setEditingPeriodId(period.id);
    setPeriodFormYear(String(period.year));
    setPeriodFormLabel(period.label);
    setPeriodFormStage(period.stage);
    setPeriodFormStatus(period.status);
    setPeriodFormStartDate(period.startDate.slice(0, 10));
    setPeriodFormEndDate(period.endDate.slice(0, 10));
    setPeriodFormIsActive(period.isActive);
    setPeriodFeedback(null);
    setShowPeriodModal(true);
  }

  async function handleSavePeriod(e: React.FormEvent) {
    e.preventDefault();
    setSavingPeriod(true);
    setPeriodFeedback(null);
    try {
      const res = await fetch("/api/epss/periods", {
        method: editingPeriodId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingPeriodId || undefined,
          year: Number(periodFormYear),
          label: periodFormLabel,
          stage: periodFormStage,
          status: periodFormStatus,
          startDate: periodFormStartDate,
          endDate: periodFormEndDate,
          isActive: periodFormIsActive,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPeriodFeedback({
          type: "error",
          text: data.error || "Gagal menyimpan periode EPSS.",
        });
        return;
      }
      setShowPeriodModal(false);
      setPeriodFeedback({
        type: "success",
        text: data.message || "Periode EPSS berhasil disimpan.",
      });
      router.refresh();
    } catch {
      setPeriodFeedback({
        type: "error",
        text: "Gagal menghubungi server.",
      });
    } finally {
      setSavingPeriod(false);
    }
  }

  async function handleSetActivePeriod(period: ManagedPeriodItem) {
    setActivatingPeriodId(period.id);
    setPeriodFeedback(null);
    try {
      const res = await fetch("/api/epss/periods", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: period.id,
          action: "SET_ACTIVE",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPeriodFeedback({
          type: "error",
          text: data.error || "Gagal mengaktifkan periode EPSS.",
        });
        return;
      }
      setPeriodFeedback({
        type: "success",
        text:
          data.message || `Periode ${period.year} ditetapkan sebagai aktif.`,
      });
      router.refresh();
    } finally {
      setActivatingPeriodId(null);
    }
  }

  async function handleDeletePeriod(period: ManagedPeriodItem) {
    if (!window.confirm(`Hapus Periode EPSS ${period.year}?`)) return;
    setDeletingPeriodId(period.id);
    setPeriodFeedback(null);
    try {
      const res = await fetch(
        `/api/epss/periods?id=${encodeURIComponent(period.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPeriodFeedback({
          type: "error",
          text: data.error || "Gagal menghapus periode EPSS.",
        });
        return;
      }
      setPeriodFeedback({
        type: "success",
        text: data.message || `Periode ${period.year} berhasil dihapus.`,
      });
      router.refresh();
    } finally {
      setDeletingPeriodId(null);
    }
  }

  // Create form state
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [nip, setNip] = React.useState("");
  const [password, setPassword] = React.useState("sigap2026");
  const [role, setRole] = React.useState<UserRole>("OPERATOR_OPD");
  const [jabatan, setJabatan] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [opdId, setOpdId] = React.useState(opds[0]?.id || "");
  const [createNewOpd, setCreateNewOpd] = React.useState(false);
  const [newOpdName, setNewOpdName] = React.useState("");
  const [newOpdShortName, setNewOpdShortName] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  const pendingUsers = users.filter((u) => u.approvalStatus === "PENDING");
  const approvedUsers = users.filter((u) => u.approvalStatus !== "PENDING");

  const filtered = approvedUsers.filter((u) => {
    const matchSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      (u.nip || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.opdName || "BPS Kabupaten Berau")
        .toLowerCase()
        .includes(search.toLowerCase());
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  async function handleChangeRegistrationMode(nextMode: RegistrationMode) {
    if (nextMode === registrationMode || updatingMode) return;
    const prevMode = registrationMode;
    setRegistrationMode(nextMode);
    setUpdatingMode(true);
    setModeNotice(null);
    try {
      const res = await fetch("/api/users/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "SET_MODE", mode: nextMode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRegistrationMode(prevMode);
        setModeNotice(data.error || "Gagal memperbarui mode pendaftaran.");
        return;
      }
      setModeNotice(data.message || "Mode pendaftaran diperbarui.");
      router.refresh();
    } finally {
      setUpdatingMode(false);
    }
  }

  async function handleApproveOne(user: ManagedUserItem) {
    setProcessingPendingId(user.id);
    setModeNotice(null);
    try {
      const chosenOpdId =
        pendingOpdMap[user.id] ?? user.opdId ?? "AUTO_CREATE";
      const res = await fetch("/api/users/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPROVE_ONE",
          userId: user.id,
          opdId: chosenOpdId,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        window.alert(data.error || "Gagal menyetujui pendaftar.");
        return;
      }
      setModeNotice(data.message || `Akun ${user.name} disetujui.`);
      router.refresh();
    } finally {
      setProcessingPendingId(null);
    }
  }

  async function handleApproveAll() {
    if (pendingUsers.length === 0) return;
    if (
      !window.confirm(
        `Setujui dan aktifkan seluruh ${pendingUsers.length} akun yang menunggu konfirmasi?`
      )
    ) {
      return;
    }
    setApprovingAll(true);
    setModeNotice(null);
    try {
      const res = await fetch("/api/users/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "APPROVE_ALL" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        window.alert(data.error || "Gagal menyetujui semua pendaftar.");
        return;
      }
      setModeNotice(data.message || "Semua pendaftaran disetujui.");
      router.refresh();
    } finally {
      setApprovingAll(false);
    }
  }

  async function handleRejectOne(user: ManagedUserItem) {
    if (!window.confirm(`Tolak dan hapus pendaftaran "${user.name}" (${user.email})?`)) {
      return;
    }
    setProcessingPendingId(user.id);
    setModeNotice(null);
    try {
      const res = await fetch("/api/users/registrations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "REJECT_ONE", userId: user.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        window.alert(data.error || "Gagal menolak pendaftar.");
        return;
      }
      setModeNotice(data.message || `Pendaftaran ${user.name} ditolak.`);
      router.refresh();
    } finally {
      setProcessingPendingId(null);
    }
  }

  async function handleImpersonate(targetUserId: string) {
    const res = await fetch("/api/auth/impersonate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId }),
    });
    if (res.ok) {
      router.push("/dashboard/epss");
      router.refresh();
    }
  }

  async function handleToggleActive(user: ManagedUserItem) {
    await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user.id,
        isActive: !user.isActive,
      }),
    });
    router.refresh();
  }

  const deletableVisibleUsers = filtered.filter((u) => u.id !== realUserId);
  const allVisibleSelected =
    deletableVisibleUsers.length > 0 &&
    deletableVisibleUsers.every((u) => selectedUserIds.includes(u.id));

  function toggleSelectUser(userId: string) {
    if (userId === realUserId) return;
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  }

  function toggleSelectAllVisible() {
    if (allVisibleSelected) {
      const visibleSet = new Set(deletableVisibleUsers.map((u) => u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const next = new Set(selectedUserIds);
      for (const u of deletableVisibleUsers) {
        next.add(u.id);
      }
      setSelectedUserIds(Array.from(next));
    }
  }

  function openSingleDeleteUser(user: ManagedUserItem) {
    setDeleteUsersError(null);
    setUsersToDelete([user]);
  }

  function openBulkDeleteUsers() {
    const targets = approvedUsers.filter(
      (u) => selectedUserIds.includes(u.id) && u.id !== realUserId
    );
    if (targets.length === 0) return;
    setDeleteUsersError(null);
    setUsersToDelete(targets);
  }

  async function handleConfirmDeleteUsers() {
    if (usersToDelete.length === 0) return;
    setDeletingUsers(true);
    setDeleteUsersError(null);
    try {
      const ids = usersToDelete.map((u) => u.id);
      const res =
        ids.length === 1
          ? await fetch(`/api/users?userId=${encodeURIComponent(ids[0])}`, {
              method: "DELETE",
            })
          : await fetch("/api/users", {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ userIds: ids }),
            });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteUsersError(data.error || "Gagal menghapus akun pengguna.");
        return;
      }

      const deletedSet = new Set(ids);
      setSelectedUserIds((prev) => prev.filter((id) => !deletedSet.has(id)));
      setUsersToDelete([]);
      setModeNotice(
        data.message || `${ids.length} akun pengguna berhasil dihapus.`
      );
      router.refresh();
    } catch {
      setDeleteUsersError("Gagal menghubungi peladen. Periksa koneksi Anda.");
    } finally {
      setDeletingUsers(false);
    }
  }

  async function handleResetPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTargetUser) return;

    if (!newResetPassword || newResetPassword.trim().length < 6) {
      setResetFeedback({
        type: "error",
        text: "Kata sandi baru minimal harus 6 karakter.",
      });
      return;
    }

    setResettingPassword(true);
    setResetFeedback(null);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: resetTargetUser.id,
          resetPassword: newResetPassword.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResetFeedback({
          type: "error",
          text: data.error || "Gagal mereset kata sandi pengguna.",
        });
        return;
      }

      setResetFeedback({
        type: "success",
        text: `Kata sandi untuk ${resetTargetUser.name} berhasil direset menjadi "${newResetPassword.trim()}".`,
      });
      router.refresh();
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleImportExcelSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!excelFile) {
      setExcelFeedback({
        type: "error",
        text: "Pilih berkas Excel (.xlsx / .xls / .csv) terlebih dahulu.",
      });
      return;
    }

    setImportingExcel(true);
    setExcelFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", excelFile);

      const res = await fetch("/api/users", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setExcelFeedback({
          type: "error",
          text: data.error || "Gagal mengimpor akun pengguna dari Excel.",
        });
        return;
      }

      setExcelFeedback({
        type: "success",
        text:
          data.message ||
          "Seluruh akun pengguna dari berkas Excel berhasil diimpor!",
      });
      setExcelFile(null);
      router.refresh();
    } finally {
      setImportingExcel(false);
    }
  }

  async function handleImportOpdExcelSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!opdExcelFile) {
      setOpdExcelFeedback({
        type: "error",
        text: "Pilih berkas Excel (.xlsx / .xls / .csv) terlebih dahulu.",
      });
      return;
    }

    setImportingOpdExcel(true);
    setOpdExcelFeedback(null);
    try {
      const formData = new FormData();
      formData.append("file", opdExcelFile);

      const res = await fetch("/api/opd", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setOpdExcelFeedback({
          type: "error",
          text: data.error || "Gagal mengimpor daftar OPD dari Excel.",
        });
        return;
      }

      setOpdExcelFeedback({
        type: "success",
        text: data.message || "Daftar OPD dari berkas Excel berhasil diimpor.",
      });
      setOpdExcelFile(null);
      router.refresh();
    } finally {
      setImportingOpdExcel(false);
    }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          nip,
          password,
          role,
          jabatan,
          phone,
          opdId: createNewOpd ? null : opdId,
          newOpdName: createNewOpd ? newOpdName : null,
          newOpdShortName: createNewOpd ? newOpdShortName : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat akun pengguna.");
        setSubmitting(false);
        return;
      }

      setMessage(`Akun ${data.user.name} berhasil ditambahkan.`);
      setName("");
      setEmail("");
      setNip("");
      setJabatan("");
      setPhone("");
      setNewOpdName("");
      setNewOpdShortName("");
      router.refresh();
      setTimeout(() => {
        setShowCreateModal(false);
        setMessage(null);
      }, 900);
    } finally {
      setSubmitting(false);
    }
  }

  function handleOpdSort(
    key: "code" | "name" | "shortName" | "activity" | "users"
  ) {
    if (opdSortKey === key) {
      setOpdSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setOpdSortKey(key);
      setOpdSortDir(key === "users" ? "desc" : "asc");
    }
  }

  function renderOpdSortIcon(
    key: "code" | "name" | "shortName" | "activity" | "users"
  ) {
    if (opdSortKey !== key) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-45" />;
    }
    return opdSortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#1557b0] dark:text-blue-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#1557b0] dark:text-blue-400" />
    );
  }

  const filteredOpds = React.useMemo(() => {
    const q = opdSearch.trim().toLowerCase();
    const list = opds.filter((o) => {
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.shortName.toLowerCase().includes(q) ||
        o.code.toLowerCase().includes(q) ||
        o.category.toLowerCase().includes(q)
      );
    });

    const dir = opdSortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (opdSortKey === "users") {
        const diff = a._count.users - b._count.users;
        if (diff !== 0) return diff * dir;
        return a.name.localeCompare(b.name, "id", { sensitivity: "base" });
      }
      const valA =
        opdSortKey === "code"
          ? a.code
          : opdSortKey === "name"
          ? a.name
          : opdSortKey === "shortName"
          ? a.shortName
          : a.activity1Name || a.activity2Name || "";
      const valB =
        opdSortKey === "code"
          ? b.code
          : opdSortKey === "name"
          ? b.name
          : opdSortKey === "shortName"
          ? b.shortName
          : b.activity1Name || b.activity2Name || "";

      if (opdSortKey === "activity") {
        if (!valA && valB) return 1;
        if (valA && !valB) return -1;
      }

      return (
        valA.localeCompare(valB, "id", {
          numeric: true,
          sensitivity: "base",
        }) * dir
      );
    });
  }, [opds, opdSearch, opdSortKey, opdSortDir]);

  function openCreateOpdModal() {
    setEditingOpdId(null);
    setOpdFormCode("");
    setOpdFormName("");
    setOpdFormShortName("");
    setOpdFormCategory("Dinas Daerah");
    setOpdFormActivity1("");
    setOpdFormActivity2("");
    setOpdFormEmail("");
    setOpdFormPhone("");
    setOpdFormAddress("");
    setOpdFeedback(null);
    setShowOpdModal(true);
  }

  function openEditOpdModal(opd: ManagedOpdItem) {
    setEditingOpdId(opd.id);
    setOpdFormCode(opd.code);
    setOpdFormName(opd.name);
    setOpdFormShortName(opd.shortName);
    setOpdFormCategory(opd.category || "Dinas Daerah");
    setOpdFormActivity1(opd.activity1Name || "");
    setOpdFormActivity2(opd.activity2Name || "");
    setOpdFormEmail(opd.email || "");
    setOpdFormPhone(opd.phone || "");
    setOpdFormAddress(opd.address || "");
    setOpdFeedback(null);
    setShowOpdModal(true);
  }

  async function handleSaveOpd(e: React.FormEvent) {
    e.preventDefault();
    setSavingOpd(true);
    setOpdFeedback(null);
    try {
      const method = editingOpdId ? "PATCH" : "POST";
      const res = await fetch("/api/opd", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingOpdId,
          code: opdFormCode,
          name: opdFormName,
          shortName: opdFormShortName,
          category: opdFormCategory,
          activity1Name: opdFormActivity1,
          activity2Name: opdFormActivity2,
          email: opdFormEmail,
          phone: opdFormPhone,
          address: opdFormAddress,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOpdFeedback({
          type: "error",
          text: data.error || "Gagal menyimpan data OPD.",
        });
        return;
      }

      setOpdFeedback({
        type: "success",
        text: data.message || "Data OPD berhasil disimpan.",
      });
      router.refresh();
      setTimeout(() => {
        setShowOpdModal(false);
        setOpdFeedback(null);
      }, 700);
    } finally {
      setSavingOpd(false);
    }
  }

  async function handleDeleteOpd(opd: ManagedOpdItem) {
    if (!window.confirm(`Hapus OPD "${opd.name}" (${opd.shortName})?`)) {
      return;
    }
    setDeletingOpdId(opd.id);
    try {
      const res = await fetch(`/api/opd?id=${encodeURIComponent(opd.id)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        window.alert(data.error || "Gagal menghapus OPD.");
        return;
      }
      router.refresh();
    } finally {
      setDeletingOpdId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1160px] space-y-5">
      {/* Header 1 Baris + Tab Switcher Pengguna / Menunggu / Daftar OPD */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[20px] font-semibold tracking-tight text-[#142b45] dark:text-white">
            Pengguna & OPD
          </h1>

          <div className="inline-flex rounded-[8px] border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`rounded-[6px] px-3 py-1 text-[12.5px] font-medium transition ${
                activeTab === "users"
                  ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                  : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Pengguna ({approvedUsers.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("pending")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1 text-[12.5px] font-medium transition ${
                activeTab === "pending"
                  ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                  : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span>Menunggu</span>
              {pendingUsers.length > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10.5px] font-bold ${
                    activeTab === "pending"
                      ? "bg-white/20 text-white"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                  }`}
                >
                  {pendingUsers.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("opds")}
              className={`rounded-[6px] px-3 py-1 text-[12.5px] font-medium transition ${
                activeTab === "opds"
                  ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                  : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              Daftar OPD ({opds.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("periods")}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1 text-[12.5px] font-medium transition ${
                activeTab === "periods"
                  ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                  : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span>Periode EPSS ({periods.length})</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === "users" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setExcelFile(null);
                  setExcelFeedback(null);
                  setShowExcelModal(true);
                }}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                <span>Impor Excel</span>
              </button>

              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Pengguna</span>
              </button>
            </>
          ) : activeTab === "pending" ? (
            pendingUsers.length > 0 && (
              <button
                type="button"
                disabled={approvingAll}
                onClick={handleApproveAll}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#087f80] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#066667] disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                <span>
                  {approvingAll
                    ? "Memproses..."
                    : `Terima Semua (${pendingUsers.length})`}
                </span>
              </button>
            )
          ) : activeTab === "opds" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setOpdExcelFile(null);
                  setOpdExcelFeedback(null);
                  setShowOpdExcelModal(true);
                }}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] border border-slate-200 bg-white px-3 text-[12.5px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                <span>Impor Excel</span>
              </button>

              <button
                type="button"
                onClick={openCreateOpdModal}
                className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
              >
                <Plus className="h-4 w-4" />
                <span>Tambah OPD</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openCreatePeriodModal}
              className="inline-flex h-[36px] items-center gap-1.5 rounded-[8px] bg-[#10345b] px-3.5 text-[12.5px] font-semibold text-white hover:bg-[#142b45] dark:bg-[#1557b0]"
            >
              <Plus className="h-4 w-4" />
              <span>Tambah Periode</span>
            </button>
          )}
        </div>
      </div>

      {activeTab !== "periods" && (
        <>
          {/* Pengaturan Mode Pendaftaran Akun Baru */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[#142b45] dark:text-white">
            Pendaftaran Akun Baru
          </p>
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            {registrationMode === "AUTO_APPROVE"
              ? "Pendaftar baru langsung aktif tanpa konfirmasi."
              : registrationMode === "MANUAL_APPROVAL"
              ? "Pendaftar baru masuk antrean Menunggu untuk dikonfirmasi satu-satu atau diterima semua."
              : "Halaman pendaftaran (/register) ditutup sementara."}
          </p>
        </div>

        <div className="inline-flex rounded-[8px] border border-slate-200 bg-slate-50 p-0.5 text-[12px] font-medium dark:border-slate-700 dark:bg-slate-800">
          {(
            [
              { id: "CLOSED", label: "Ditutup" },
              { id: "MANUAL_APPROVAL", label: "Konfirmasi Satu-Satu" },
              { id: "AUTO_APPROVE", label: "Terima Otomatis" },
            ] as const
          ).map((opt) => {
            const active = registrationMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={updatingMode}
                onClick={() => handleChangeRegistrationMode(opt.id)}
                className={`rounded-[6px] px-3 py-1.5 transition disabled:opacity-60 ${
                  active
                    ? opt.id === "AUTO_APPROVE"
                      ? "bg-[#087f80] text-white"
                      : opt.id === "MANUAL_APPROVAL"
                      ? "bg-[#10345b] text-white dark:bg-[#1557b0]"
                      : "bg-slate-700 text-white"
                    : "text-slate-600 hover:text-[#142b45] dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {modeNotice && (
        <div className="flex items-center justify-between gap-2 rounded-[8px] border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-[12.5px] font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
          <span>{modeNotice}</span>
          <button
            type="button"
            onClick={() => setModeNotice(null)}
            className="rounded p-0.5 hover:bg-emerald-100 dark:hover:bg-emerald-900/50"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Ringkasan Angka Ringkas */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            Akun Aktif
          </p>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {approvedUsers.length}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("pending")}
          className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 text-left transition hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            Menunggu Konfirmasi
          </p>
          <p
            className={`mt-1 text-[22px] font-semibold ${
              pendingUsers.length > 0
                ? "text-amber-600 dark:text-amber-400"
                : "text-[#142b45] dark:text-white"
            }`}
          >
            {pendingUsers.length}
          </p>
        </button>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-[12px] text-slate-500 dark:text-slate-400">
            Pembina BPS
          </p>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {approvedUsers.filter((u) => u.role === "PEMBINA_SEKTORAL").length}
          </p>
        </div>

        <div className="rounded-[10px] border border-slate-200/90 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-slate-500 dark:text-slate-400">
              OPD Terdaftar
            </span>
            <span className="text-slate-400">
              {approvedUsers.filter((u) => u.role === "OPERATOR_OPD").length}{" "}
              operator
            </span>
          </div>
          <p className="mt-1 text-[22px] font-semibold text-[#142b45] dark:text-white">
            {opds.length}
          </p>
        </div>
      </div>
        </>
      )}

      {activeTab === "pending" ? (
        /* Tab Antrean Konfirmasi Pendaftar Baru */
        <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
          {pendingUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <Clock className="h-9 w-9 text-slate-300 dark:text-slate-700" />
              <p className="mt-2.5 text-[14px] font-medium text-slate-600 dark:text-slate-300">
                Tidak ada pendaftaran menunggu konfirmasi
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                    <th className="px-5 py-3">Pendaftar</th>
                    <th className="px-4 py-3">OPD yang Ditulis</th>
                    <th className="px-4 py-3">Tautkan OPD</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pendingUsers.map((u) => {
                    const selectedVal =
                      pendingOpdMap[u.id] ?? u.opdId ?? "AUTO_CREATE";
                    const isBusy = processingPendingId === u.id || approvingAll;
                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#142b45] dark:text-white">
                            {u.name}
                          </p>
                          <p className="text-[12px] text-slate-500">{u.email}</p>
                          {u.jabatan && (
                            <p className="text-[11.5px] text-slate-400">
                              {u.jabatan}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[#142b45] dark:text-slate-200">
                            {u.requestedOpdName || u.opdName || "-"}
                          </p>
                          {u.opdShortName && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                              Cocok dengan {u.opdShortName}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <SearchableSelect
                            ariaLabel={`Tautkan OPD untuk ${u.name}`}
                            value={selectedVal}
                            onChange={(val) =>
                              setPendingOpdMap((prev) => ({
                                ...prev,
                                [u.id]: val,
                              }))
                            }
                            searchPlaceholder="Cari OPD untuk ditautkan..."
                            className="w-[230px]"
                            triggerClassName="h-[34px] px-2.5 text-[12px] dark:bg-slate-800"
                            popoverMinWidth={290}
                            options={[
                              {
                                value: "AUTO_CREATE",
                                label: "+ Buat OPD baru otomatis",
                                description: "Gunakan nama OPD yang ditulis pendaftar",
                              },
                              ...opds.map((o) => ({
                                value: o.id,
                                label: o.shortName,
                                description: o.name,
                                keywords: [o.name, o.shortName, o.code],
                              })),
                            ]}
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-[12px] text-slate-500">
                          {formatDateId(u.createdAt)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApproveOne(u)}
                              className="inline-flex h-[32px] items-center gap-1 rounded-[7px] bg-[#087f80] px-3 text-[12px] font-semibold text-white hover:bg-[#066667] disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Terima</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleRejectOne(u)}
                              className="inline-flex h-[32px] items-center gap-1 rounded-[7px] border border-rose-200 bg-rose-50/70 px-2.5 text-[12px] font-medium text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                            >
                              <X className="h-3.5 w-3.5" />
                              <span>Tolak</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === "periods" ? (
        /* Tab Pengaturan & Status Periode EPSS */
        <div className="space-y-4">
          {/* Banner Periode Aktif Saat Ini */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-emerald-200/80 bg-emerald-50/60 px-4 py-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <Calendar className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                    Periode Aktif Saat Ini
                  </span>
                  {activePeriod && (
                    <Badge variant="success">Tahun {activePeriod.year}</Badge>
                  )}
                </div>
                <p className="mt-0.5 text-[14px] font-semibold text-[#142b45] dark:text-white">
                  {activePeriod
                    ? activePeriod.label
                    : "Belum ada periode yang ditandai aktif."}
                </p>
                {activePeriod && (
                  <p className="text-[12px] text-slate-600 dark:text-slate-300">
                    {activePeriod.stage} · {formatDateId(activePeriod.startDate)}{" "}
                    – {formatDateId(activePeriod.endDate)} · Menjadi periode
                    bawaan di Beranda & Penilaian EPSS.
                  </p>
                )}
              </div>
            </div>
          </div>

          {periodFeedback && (
            <div
              className={`flex items-center justify-between gap-2 rounded-[10px] border px-4 py-2.5 text-[12.5px] font-medium ${
                periodFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                  : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
              }`}
            >
              <span className="flex items-center gap-2">
                {periodFeedback.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{periodFeedback.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setPeriodFeedback(null)}
                className="rounded p-0.5 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Tabel Daftar Periode EPSS */}
          <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                    <th className="px-5 py-3">Tahun</th>
                    <th className="px-4 py-3">Label & Tahapan</th>
                    <th className="px-4 py-3">Rentang Jadwal</th>
                    <th className="px-4 py-3 text-center">Isian EPSS</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {periods.map((period) => (
                    <tr
                      key={period.id}
                      className={
                        period.isActive
                          ? "bg-emerald-50/30 dark:bg-emerald-950/15"
                          : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      }
                    >
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[15px] font-bold text-[#10345b] dark:text-blue-300">
                            {period.year}
                          </span>
                          {period.isActive && (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              Aktif
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#142b45] dark:text-white">
                          {period.label}
                        </p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400">
                          {period.stage}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-[12px] text-slate-600 dark:text-slate-300">
                        {formatDateId(period.startDate)} –{" "}
                        {formatDateId(period.endDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-center font-mono text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                        {period.submissionCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {period.isActive || period.status === "AKTIF" ? (
                          <Badge variant="success">Aktif</Badge>
                        ) : period.status === "PERSIAPAN" ? (
                          <Badge variant="warning">Persiapan</Badge>
                        ) : (
                          <Badge variant="secondary">Selesai</Badge>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {!period.isActive && (
                            <button
                              type="button"
                              disabled={activatingPeriodId === period.id}
                              onClick={() => handleSetActivePeriod(period)}
                              className="inline-flex h-[32px] items-center gap-1 rounded-[7px] bg-[#087f80] px-2.5 text-[12px] font-semibold text-white transition hover:bg-[#066667] disabled:opacity-50"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>
                                {activatingPeriodId === period.id
                                  ? "Mengaktifkan..."
                                  : "Jadikan Aktif"}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => openEditPeriodModal(period)}
                            className="inline-flex h-[32px] items-center gap-1 rounded-[7px] border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Ubah</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              period.isActive ||
                              period.submissionCount > 0 ||
                              deletingPeriodId === period.id
                            }
                            onClick={() => handleDeletePeriod(period)}
                            title={
                              period.isActive
                                ? "Periode aktif tidak dapat dihapus"
                                : period.submissionCount > 0
                                ? `Tidak dapat dihapus karena terdapat ${period.submissionCount} isian EPSS`
                                : `Hapus periode ${period.year}`
                            }
                            className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-[7px] border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === "opds" ? (
        /* Tab Daftar & Pengaturan Nama OPD */
        <div className="overflow-hidden rounded-[12px] border border-slate-200/90 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/90 p-3.5 dark:border-slate-800">
            <div className="relative w-full sm:w-[300px]">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={opdSearch}
                onChange={(e) => setOpdSearch(e.target.value)}
                placeholder="Cari nama, singkatan, atau kode OPD..."
                className="h-[36px] w-full rounded-[8px] border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-[13px] focus:border-[#1557b0] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <span className="text-[12px] text-slate-500 dark:text-slate-400">
              Perubahan nama OPD otomatis berlaku di seluruh portal.
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11.5px] font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th
                    className="px-5 py-3"
                    aria-sort={
                      opdSortKey === "code"
                        ? opdSortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleOpdSort("code")}
                      className="inline-flex items-center gap-1 transition hover:text-[#142b45] dark:hover:text-white"
                    >
                      <span>Kode</span>
                      {renderOpdSortIcon("code")}
                    </button>
                  </th>
                  <th
                    className="px-4 py-3"
                    aria-sort={
                      opdSortKey === "name"
                        ? opdSortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleOpdSort("name")}
                      className="inline-flex items-center gap-1 transition hover:text-[#142b45] dark:hover:text-white"
                    >
                      <span>Nama OPD</span>
                      {renderOpdSortIcon("name")}
                    </button>
                  </th>
                  <th
                    className="px-4 py-3"
                    aria-sort={
                      opdSortKey === "shortName"
                        ? opdSortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleOpdSort("shortName")}
                      className="inline-flex items-center gap-1 transition hover:text-[#142b45] dark:hover:text-white"
                    >
                      <span>Singkatan</span>
                      {renderOpdSortIcon("shortName")}
                    </button>
                  </th>
                  <th
                    className="hidden px-4 py-3 lg:table-cell"
                    aria-sort={
                      opdSortKey === "activity"
                        ? opdSortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleOpdSort("activity")}
                      className="inline-flex items-center gap-1 transition hover:text-[#142b45] dark:hover:text-white"
                    >
                      <span>Lokus Kegiatan</span>
                      {renderOpdSortIcon("activity")}
                    </button>
                  </th>
                  <th
                    className="px-4 py-3 text-center"
                    aria-sort={
                      opdSortKey === "users"
                        ? opdSortDir === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                  >
                    <button
                      type="button"
                      onClick={() => handleOpdSort("users")}
                      className="inline-flex items-center justify-center gap-1 transition hover:text-[#142b45] dark:hover:text-white"
                    >
                      <span>Akun</span>
                      {renderOpdSortIcon("users")}
                    </button>
                  </th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredOpds.map((opd) => (
                  <tr
                    key={opd.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-[12px] text-slate-500">
                      {opd.code}
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[#142b45] dark:text-white">
                        {opd.name}
                      </p>
                      <p className="text-[11.5px] text-slate-400">
                        {opd.category}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-[12px] font-medium text-[#142b45] dark:bg-slate-800 dark:text-slate-200">
                        <Building2 className="h-3 w-3 text-[#1557b0]" />
                        <span>{opd.shortName}</span>
                      </span>
                    </td>
                    <td className="hidden max-w-[260px] px-4 py-3.5 text-[12px] text-slate-500 lg:table-cell dark:text-slate-400">
                      {opd.activity1Name || opd.activity2Name ? (
                        <>
                          <p className="truncate">{opd.activity1Name || "-"}</p>
                          <p className="truncate text-slate-400">
                            {opd.activity2Name || "-"}
                          </p>
                        </>
                      ) : (
                        <span className="text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center text-[12.5px] font-medium text-slate-600 dark:text-slate-300">
                      {opd._count.users}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditOpdModal(opd)}
                          className="inline-flex h-[32px] items-center gap-1 rounded-[7px] border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5 text-[#1557b0]" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          disabled={deletingOpdId === opd.id}
                          onClick={() => handleDeleteOpd(opd)}
                          title="Hapus OPD"
                          className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-[7px] border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOpds.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-10 text-center text-slate-400"
                    >
                      Tidak ada OPD yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Users Table */
        <div className="rounded-[12px] border border-[#e1e8f0] bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e1e8f0] p-4 dark:border-slate-800">
          <div className="relative w-full sm:w-[320px]">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, surel, NIP, atau instansi OPD..."
              className="h-[38px] w-full rounded-[8px] border border-[#e1e8f0] bg-white pl-10 pr-3 text-[13px] focus:border-[#1557b0] focus:outline-none dark:border-slate-700 dark:bg-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              "ALL",
              "SUPERADMIN",
              "PEMBINA_SEKTORAL",
              "WALIDATA",
              "OPERATOR_OPD",
            ].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`h-[34px] rounded-[8px] px-3 text-[12px] font-semibold transition ${
                    roleFilter === r
                      ? "bg-[#10345b] text-white dark:bg-blue-600"
                      : "border border-[#e1e8f0] bg-white text-slate-600 hover:text-[#142b45] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  }`}
                >
                  {r === "ALL" ? "Semua Peran" : getRoleLabel(r as UserRole)}
                </button>
              )
            )}
          </div>
        </div>

        {selectedUserIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200/80 bg-rose-50/80 px-4 py-2.5 text-[12.5px] dark:border-rose-900/60 dark:bg-rose-950/30">
            <span className="font-medium text-rose-800 dark:text-rose-200">
              {selectedUserIds.length} akun dipilih
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedUserIds([])}
                className="h-[30px] rounded-[7px] px-2.5 text-[12px] font-medium text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Batal pilih
              </button>
              <button
                type="button"
                onClick={openBulkDeleteUsers}
                className="inline-flex h-[30px] items-center gap-1.5 rounded-[7px] bg-rose-600 px-3 text-[12px] font-semibold text-white transition hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Terpilih ({selectedUserIds.length})</span>
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#e1e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <th className="w-11 pl-4 pr-2 py-3.5">
                  <button
                    type="button"
                    disabled={deletableVisibleUsers.length === 0}
                    onClick={toggleSelectAllVisible}
                    aria-label="Pilih semua akun"
                    className={`flex h-4 w-4 items-center justify-center rounded border transition disabled:opacity-40 ${
                      allVisibleSelected
                        ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-500 dark:bg-blue-600"
                        : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                    }`}
                  >
                    {allVisibleSelected && <Check className="h-3 w-3" />}
                  </button>
                </th>
                <th className="px-4 py-3.5">Nama & NIP Pegawai</th>
                <th className="px-4 py-3.5">Surel & Jabatan</th>
                <th className="px-4 py-3.5">Peran (RBAC)</th>
                <th className="px-4 py-3.5">Unit Kerja / OPD</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">
                  Tindakan & Keamanan
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e8f0] dark:divide-slate-800">
              {filtered.map((user) => {
                const isCurrentlyImpersonated =
                  isImpersonating && activeEffectiveUserId === user.id;
                const isSelected = selectedUserIds.includes(user.id);
                const isSelf = user.id === realUserId;

                return (
                  <tr
                    key={user.id}
                    className={
                      isSelected
                        ? "bg-rose-50/40 dark:bg-rose-950/20"
                        : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    }
                  >
                    <td className="pl-4 pr-2 py-4">
                      {!isSelf ? (
                        <button
                          type="button"
                          onClick={() => toggleSelectUser(user.id)}
                          aria-label={`Pilih ${user.name}`}
                          className={`flex h-4 w-4 items-center justify-center rounded border transition ${
                            isSelected
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-slate-300 bg-white hover:border-slate-400 dark:border-slate-600 dark:bg-slate-800"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </button>
                      ) : (
                        <span className="block h-4 w-4" />
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-bold text-[#142b45] dark:text-white">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        NIP: {user.nip || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-[#1557b0] dark:text-blue-400">
                        {user.email}
                      </p>
                      <p className="text-[12px] text-slate-500">
                        {user.jabatan || "-"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant={
                          user.role === "SUPERADMIN"
                            ? "default"
                            : user.role === "PEMBINA_SEKTORAL"
                            ? "teal"
                            : user.role === "WALIDATA"
                            ? "warning"
                            : "secondary"
                        }
                      >
                        {getRoleLabel(user.role)}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-[#142b45] dark:text-slate-200">
                        {user.opdName ||
                          (user.role === "WALIDATA"
                            ? "Walidata Daerah (Lintas OPD)"
                            : "BPS Kabupaten Berau")}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {user.isActive ? (
                        <Badge variant="success">Aktif</Badge>
                      ) : (
                        <Badge variant="destructive">Nonaktif</Badge>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {/* Impersonate Button */}
                        {user.id !== realUserId && user.isActive && (
                          <button
                            type="button"
                            onClick={() =>
                              handleImpersonate(
                                isCurrentlyImpersonated ? "STOP" : user.id
                              )
                            }
                            className={`inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-[11px] font-semibold transition ${
                              isCurrentlyImpersonated
                                ? "bg-amber-500 text-slate-950"
                                : "bg-[#087f80] text-white hover:bg-[#066667]"
                            }`}
                            title="Bertindak sebagai pengguna ini"
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            <span>
                              {isCurrentlyImpersonated
                                ? "Diimpersonasi"
                                : "Impersonasi"}
                            </span>
                          </button>
                        )}

                        {/* Reset Password Button */}
                        <button
                          type="button"
                          onClick={() => {
                            setResetTargetUser(user);
                            setNewResetPassword("sigap2026");
                            setResetFeedback(null);
                          }}
                          className="inline-flex items-center gap-1 rounded-[7px] border border-[#e1e8f0] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#142b45] hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                          title="Reset Kata Sandi Pengguna"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                          <span>Reset Sandi</span>
                        </button>

                        {/* Toggle Active/Inactive */}
                        {user.id !== realUserId && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(user)}
                            className="rounded-[7px] border border-[#e1e8f0] px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                          >
                            {user.isActive ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        )}

                        {/* Delete User Button */}
                        {user.id !== realUserId && (
                          <button
                            type="button"
                            disabled={deletingUsers}
                            onClick={() => openSingleDeleteUser(user)}
                            className="inline-flex items-center justify-center rounded-[7px] border border-rose-200 bg-rose-50/70 p-1.5 text-rose-600 hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                            title="Hapus Pengguna Permanen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
      )}

      {/* Modal Tambah / Edit Nama & Info OPD */}
      {showOpdModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 overflow-y-auto"
          onClick={() => setShowOpdModal(false)}
        >
          <div
            className="my-8 w-full max-w-lg rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                {editingOpdId ? "Edit OPD" : "Tambah OPD"}
              </h3>
              <button
                type="button"
                onClick={() => setShowOpdModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {opdFeedback && (
              <div
                className={`mt-4 rounded-lg border px-3 py-2.5 text-[12px] font-medium ${
                  opdFeedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {opdFeedback.text}
              </div>
            )}

            <form
              onSubmit={handleSaveOpd}
              className="mt-4 space-y-3.5 text-[13px]"
            >
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Nama Lengkap OPD
                </label>
                <input
                  type="text"
                  required
                  value={opdFormName}
                  onChange={(e) => setOpdFormName(e.target.value)}
                  placeholder="Contoh: Dinas Kesehatan Kabupaten Berau"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Singkatan OPD
                  </label>
                  <input
                    type="text"
                    required
                    value={opdFormShortName}
                    onChange={(e) => setOpdFormShortName(e.target.value)}
                    placeholder="Contoh: Dinkes Berau"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Kode OPD{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={opdFormCode}
                    onChange={(e) => setOpdFormCode(e.target.value)}
                    placeholder="Otomatis: OPD-6405-..."
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[12.5px] dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Kategori
                </label>
                <input
                  type="text"
                  value={opdFormCategory}
                  onChange={(e) => setOpdFormCategory(e.target.value)}
                  placeholder="Dinas Daerah / Badan Daerah / Walidata Daerah"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Lokus Kegiatan 1{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={opdFormActivity1}
                    onChange={(e) => setOpdFormActivity1(e.target.value)}
                    placeholder="Nama kegiatan statistik 1"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Lokus Kegiatan 2{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={opdFormActivity2}
                    onChange={(e) => setOpdFormActivity2(e.target.value)}
                    placeholder="Nama kegiatan statistik 2"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Email Instansi{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="email"
                    value={opdFormEmail}
                    onChange={(e) => setOpdFormEmail(e.target.value)}
                    placeholder="opd@beraukab.go.id"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Telepon{" "}
                    <span className="font-normal text-slate-400">
                      (opsional)
                    </span>
                  </label>
                  <input
                    type="text"
                    value={opdFormPhone}
                    onChange={(e) => setOpdFormPhone(e.target.value)}
                    placeholder="(0554) ..."
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowOpdModal(false)}
                  className="h-[36px] rounded-lg px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingOpd}
                  className="h-[36px] rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50"
                >
                  {savingOpd ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 1: Reset Kata Sandi Pengguna */}
      {resetTargetUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setResetTargetUser(null)}
        >
          <div
            className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="truncate text-[15.5px] font-semibold text-[#142b45] dark:text-white">
                  Reset Kata Sandi
                </h3>
                <p className="truncate text-[12px] text-slate-500">
                  {resetTargetUser.name} · {resetTargetUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTargetUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {resetFeedback && (
              <div
                className={`mt-4 rounded-lg border p-3 text-[12px] font-medium ${
                  resetFeedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {resetFeedback.text}
              </div>
            )}

            <form
              onSubmit={handleResetPasswordSubmit}
              className="mt-4 space-y-4 text-[13px]"
            >
              <div>
                <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                  Kata sandi baru (min. 6 karakter)
                </label>
                <input
                  type="text"
                  required
                  value={newResetPassword}
                  onChange={(e) => setNewResetPassword(e.target.value)}
                  className="mt-1.5 h-[38px] w-full rounded-[8px] border border-slate-200 px-3 font-mono text-[13px] dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setResetTargetUser(null)}
                  className="h-[36px] rounded-lg px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resettingPassword}
                  className="inline-flex h-[36px] items-center gap-1.5 rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45]"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>{resettingPassword ? "Menyimpan..." : "Simpan"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Impor Massal OPD via Template Excel */}
      {showOpdExcelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowOpdExcelModal(false)}
        >
          <div
            className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                Impor OPD (Excel)
              </h3>
              <button
                type="button"
                onClick={() => setShowOpdExcelModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {opdExcelFeedback && (
              <div
                className={`mt-4 rounded-lg border px-3.5 py-2.5 text-[12px] font-medium ${
                  opdExcelFeedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200"
                }`}
              >
                {opdExcelFeedback.text}
              </div>
            )}

            <div className="mt-4 space-y-4 text-[13px]">
              <div className="flex items-center justify-between gap-3 rounded-[8px] border border-slate-200 bg-slate-50/70 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <span className="text-[12.5px] font-medium text-[#142b45] dark:text-slate-200">
                  Template kolom daftar OPD
                </span>
                <a
                  href="/api/opd?template=1"
                  download="Template_Daftar_OPD_SIGAP_Berau.xlsx"
                  className="inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-[7px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Unduh Template</span>
                </a>
              </div>

              <p className="text-[12px] leading-relaxed text-slate-500 dark:text-slate-400">
                Kolom wajib: <span className="font-medium text-slate-700 dark:text-slate-200">Nama Lengkap OPD</span>. Kode OPD otomatis dibuat bila kosong, dan OPD yang sudah terdaftar akan diperbarui tanpa duplikasi.
              </p>

              <form onSubmit={handleImportOpdExcelSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Berkas Excel (.xlsx, .xls, .csv)
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    onChange={(e) =>
                      setOpdExcelFile(e.target.files?.[0] || null)
                    }
                    className="mt-1.5 block w-full rounded-[8px] border border-dashed border-slate-300 bg-slate-50/70 p-2 text-[12px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#10345b] file:px-3 file:py-1.5 file:text-[11.5px] file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowOpdExcelModal(false)}
                    className="h-[36px] rounded-lg px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={importingOpdExcel || !opdExcelFile}
                    className="inline-flex h-[36px] items-center gap-1.5 rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {importingOpdExcel ? "Mengimpor..." : "Impor"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Impor Massal Pengguna via Template Excel */}
      {showExcelModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={() => setShowExcelModal(false)}
        >
          <div
            className="w-full max-w-md rounded-[12px] border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                Impor Pengguna (Excel)
              </h3>
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {excelFeedback && (
              <div
                className={`mt-4 rounded-lg border px-3.5 py-2.5 text-[12px] font-medium ${
                  excelFeedback.type === "success"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-rose-200 bg-rose-50 text-rose-800"
                }`}
              >
                {excelFeedback.text}
              </div>
            )}

            <div className="mt-4 space-y-4 text-[13px]">
              <div className="flex items-center justify-between gap-3 rounded-[8px] border border-slate-200 bg-slate-50/70 px-3.5 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <span className="text-[12.5px] font-medium text-[#142b45] dark:text-slate-200">
                  Template kolom pengguna
                </span>
                <a
                  href="/api/users?template=1"
                  download="Template_Manajemen_Pengguna_SIGAP_Berau.xlsx"
                  className="inline-flex h-[32px] shrink-0 items-center gap-1.5 rounded-[7px] border border-slate-200 bg-white px-3 text-[12px] font-medium text-[#142b45] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Unduh Template</span>
                </a>
              </div>

              <form onSubmit={handleImportExcelSubmit} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-slate-600 dark:text-slate-300">
                    Berkas Excel (.xlsx, .xls, .csv)
                  </label>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    onChange={(e) => setExcelFile(e.target.files?.[0] || null)}
                    className="mt-1.5 block w-full rounded-[8px] border border-dashed border-slate-300 bg-slate-50/70 p-2 text-[12px] text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-[#10345b] file:px-3 file:py-1.5 file:text-[11.5px] file:font-semibold file:text-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setShowExcelModal(false)}
                    className="h-[36px] rounded-lg px-4 text-[12.5px] font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={importingExcel || !excelFile}
                    className="inline-flex h-[36px] items-center gap-1.5 rounded-lg bg-[#10345b] px-4 text-[12.5px] font-semibold text-white hover:bg-[#142b45] disabled:opacity-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{importingExcel ? "Mengimpor..." : "Impor"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Tambah Akun Pengguna Baru Satuan */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 overflow-y-auto">
          <div className="my-8 w-full max-w-lg rounded-[12px] border border-[#e1e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-[#e1e8f0] pb-4 dark:border-slate-800">
              <h3 className="text-[18px] font-bold text-[#142b45] dark:text-white">
                Buat Akun Pengguna Baru (Operator OPD / Pembina BPS)
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[13px] text-rose-800">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {message && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <form
              onSubmit={handleCreateUser}
              className="mt-4 space-y-3.5 text-[13px]"
            >
              <div>
                <label className="block font-semibold text-[#142b45] dark:text-slate-200">
                  Peran Hak Akses (RBAC)
                </label>
                <SearchableSelect
                  ariaLabel="Peran Hak Akses (RBAC)"
                  value={role}
                  onChange={(val) => setRole(val as UserRole)}
                  searchPlaceholder="Cari peran..."
                  className="mt-1"
                  triggerClassName="h-[40px] px-3 text-[13px] font-semibold dark:bg-slate-800"
                  options={[
                    {
                      value: "OPERATOR_OPD",
                      label: "Operator OPD",
                      description: "Unggah & Kelola Bukti Dukung OPD",
                    },
                    {
                      value: "WALIDATA",
                      label: "Walidata",
                      description:
                        "Mengisi Sebagian Bukti Dukung EPSS pada OPD",
                    },
                    {
                      value: "PEMBINA_SEKTORAL",
                      label: "Pembina Sektoral BPS",
                      description: "Penilaian Skor 1–5 & Reviu",
                    },
                    {
                      value: "SUPERADMIN",
                      label: "Superadmin BPS",
                      description: "Manajemen Penuh & Impersonasi",
                    },
                  ]}
                />
              </div>

              {role === "OPERATOR_OPD" && (
                <div className="rounded-lg border border-[#e1e8f0] bg-[#f8fafc] p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-[#142b45] dark:text-white">
                      Organisasi Perangkat Daerah (OPD)
                    </label>
                    <button
                      type="button"
                      onClick={() => setCreateNewOpd(!createNewOpd)}
                      className="text-[11px] font-semibold text-[#1557b0] hover:underline"
                    >
                      {createNewOpd
                        ? "Pilih dari OPD Terdaftar"
                        : "+ Tambah OPD Baru"}
                    </button>
                  </div>

                  {!createNewOpd ? (
                    <SearchableSelect
                      ariaLabel="Organisasi Perangkat Daerah (OPD)"
                      value={opdId}
                      onChange={setOpdId}
                      placeholder="Pilih atau cari OPD..."
                      searchPlaceholder="Cari nama atau singkatan OPD..."
                      className="mt-2"
                      triggerClassName="h-[40px] px-3 text-[13px] dark:bg-slate-900"
                      options={opds.map((o) => ({
                        value: o.id,
                        label: o.name,
                        description: o.shortName,
                        keywords: [o.shortName, o.code],
                      }))}
                    />
                  ) : (
                    <div className="mt-2 space-y-2">
                      <input
                        type="text"
                        required
                        value={newOpdName}
                        onChange={(e) => setNewOpdName(e.target.value)}
                        placeholder="Nama Lengkap OPD (mis. Dinas Pertanian Kab. Berau)"
                        className="h-[38px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        required
                        value={newOpdShortName}
                        onChange={(e) => setNewOpdShortName(e.target.value)}
                        placeholder="Singkatan OPD (mis. Distan Berau)"
                        className="h-[38px] w-full rounded-[8px] border border-[#e1e8f0] bg-white px-3 dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    Nama Lengkap & Gelar
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Contoh: Hendra Wijaya, S.Stat."
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    NIP Pegawai
                  </label>
                  <input
                    type="text"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="199001012019031001"
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    Alamat Surel Resmi
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@beraukab.go.id"
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    Kata Sandi Awal
                  </label>
                  <input
                    type="text"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    Jabatan Fungsional / Struktural
                  </label>
                  <input
                    type="text"
                    value={jabatan}
                    onChange={(e) => setJabatan(e.target.value)}
                    placeholder="Contoh: Pengelola Data Statistik"
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#142b45] dark:text-slate-200">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812..."
                    className="mt-1 h-[40px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t border-[#e1e8f0] pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-[40px] rounded-[8px] border border-[#e1e8f0] px-4 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-[40px] rounded-[8px] bg-[#10345b] px-5 font-semibold text-white hover:bg-[#142b45]"
                >
                  {submitting ? "Menyimpan..." : "Buat Akun"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Ubah Periode EPSS */}
      {showPeriodModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4"
          onClick={() => setShowPeriodModal(false)}
        >
          <div
            className="my-8 w-full max-w-lg rounded-[12px] border border-[#e1e8f0] bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
              <h3 className="text-[16px] font-semibold text-[#142b45] dark:text-white">
                {editingPeriodId
                  ? `Ubah Periode EPSS ${periodFormYear}`
                  : "Tambah Periode EPSS Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setShowPeriodModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {periodFeedback && periodFeedback.type === "error" && (
              <div className="mt-3 rounded-[8px] border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] font-medium text-rose-700">
                {periodFeedback.text}
              </div>
            )}

            <form
              onSubmit={handleSavePeriod}
              className="mt-4 space-y-3.5 text-[13px]"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                    Tahun Periode
                  </label>
                  <input
                    type="number"
                    min={2020}
                    max={2100}
                    required
                    disabled={Boolean(editingPeriodId)}
                    value={periodFormYear}
                    onChange={(e) => setPeriodFormYear(e.target.value)}
                    placeholder="2028"
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 disabled:bg-slate-100 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                    Status Periode
                  </label>
                  <div className="mt-1">
                    <SearchableSelect
                      ariaLabel="Pilih status periode EPSS"
                      value={periodFormIsActive ? "AKTIF" : periodFormStatus}
                      onChange={(val) => setPeriodFormStatus(val)}
                      disabled={periodFormIsActive}
                      searchPlaceholder="Cari status..."
                      triggerClassName="h-[38px] px-3 text-[13px]"
                      options={[
                        { value: "AKTIF", label: "Aktif" },
                        { value: "PERSIAPAN", label: "Persiapan" },
                        { value: "SELESAI", label: "Selesai (Arsip)" },
                      ]}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                  Label Periode
                </label>
                <input
                  type="text"
                  required
                  value={periodFormLabel}
                  onChange={(e) => setPeriodFormLabel(e.target.value)}
                  placeholder="EPSS 2027 — Penilaian Mandiri & Bukti Dukung"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                  Tahapan Berjalan
                </label>
                <input
                  type="text"
                  required
                  value={periodFormStage}
                  onChange={(e) => setPeriodFormStage(e.target.value)}
                  placeholder="Tahap Penilaian Mandiri & Pemeriksaan Pembina"
                  className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={periodFormStartDate}
                    onChange={(e) => setPeriodFormStartDate(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#142b45] dark:text-white">
                    Tanggal Selesai
                  </label>
                  <input
                    type="date"
                    required
                    value={periodFormEndDate}
                    onChange={(e) => setPeriodFormEndDate(e.target.value)}
                    className="mt-1 h-[38px] w-full rounded-[8px] border border-[#e1e8f0] px-3 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-[8px] border border-slate-200 bg-slate-50/70 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800/50">
                <input
                  type="checkbox"
                  checked={periodFormIsActive}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setPeriodFormIsActive(checked);
                    if (checked) setPeriodFormStatus("AKTIF");
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-[#087f80] focus:ring-[#087f80]"
                />
                <span className="text-[12.5px] font-medium text-[#142b45] dark:text-slate-200">
                  Jadikan sebagai Periode EPSS Aktif utama (bawaan Beranda &
                  Penilaian EPSS)
                </span>
              </label>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  disabled={savingPeriod}
                  onClick={() => setShowPeriodModal(false)}
                  className="h-[38px] rounded-[8px] border border-[#e1e8f0] px-4 font-semibold dark:border-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPeriod}
                  className="h-[38px] rounded-[8px] bg-[#10345b] px-5 font-semibold text-white hover:bg-[#142b45] disabled:opacity-50 dark:bg-[#1557b0]"
                >
                  {savingPeriod ? "Menyimpan..." : "Simpan Periode"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Mengetik: Hapus Akun (Satuan maupun Massal) */}
      <TypedConfirmModal
        open={usersToDelete.length > 0}
        title={
          usersToDelete.length === 1
            ? "Hapus Akun Pengguna"
            : `Hapus ${usersToDelete.length} Akun Pengguna`
        }
        description={
          usersToDelete.length === 1 ? (
            <p>
              Akun <strong>{usersToDelete[0]?.name}</strong> (
              <span className="font-mono text-[12px]">
                {usersToDelete[0]?.email}
              </span>
              ) akan dihapus secara permanen dan tidak dapat dipulihkan.
            </p>
          ) : (
            <div className="space-y-2">
              <p>
                Sebanyak <strong>{usersToDelete.length} akun</strong> berikut
                akan dihapus secara permanen:
              </p>
              <ul className="max-h-28 space-y-1 overflow-y-auto rounded-[8px] border border-slate-200 bg-slate-50 px-3 py-2 text-[12px] dark:border-slate-800 dark:bg-slate-800/60">
                {usersToDelete.slice(0, 6).map((u) => (
                  <li key={u.id} className="truncate">
                    • <span className="font-medium">{u.name}</span> ({u.email})
                  </li>
                ))}
                {usersToDelete.length > 6 && (
                  <li className="text-slate-400">
                    ...dan {usersToDelete.length - 6} akun lainnya
                  </li>
                )}
              </ul>
            </div>
          )
        }
        confirmPhrase={
          usersToDelete.length === 1
            ? "HAPUS AKUN"
            : `HAPUS ${usersToDelete.length} AKUN`
        }
        confirmButtonLabel={
          usersToDelete.length === 1
            ? "Hapus Akun"
            : `Hapus ${usersToDelete.length} Akun`
        }
        loading={deletingUsers}
        error={deleteUsersError}
        onClose={() => setUsersToDelete([])}
        onConfirm={handleConfirmDeleteUsers}
      />
    </div>
  );
}
