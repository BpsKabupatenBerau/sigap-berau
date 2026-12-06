import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  findOrCreateOpdByName,
  isValidRegistrationMode,
  setRegistrationMode,
} from "@/lib/registration-settings";

export async function PATCH(request: Request) {
  try {
    const session = await getActiveSession();
    if (!session || session.realUser.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat mengatur pendaftaran akun." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const action = String(body.action || "");

    // 1. Ubah mode pendaftaran (CLOSED | MANUAL_APPROVAL | AUTO_APPROVE)
    if (action === "SET_MODE") {
      const mode = body.mode;
      if (!isValidRegistrationMode(mode)) {
        return NextResponse.json(
          { error: "Mode pendaftaran tidak valid." },
          { status: 400 }
        );
      }

      await setRegistrationMode(mode);
      const label =
        mode === "AUTO_APPROVE"
          ? "Terima Otomatis (semua pendaftar langsung aktif)"
          : mode === "MANUAL_APPROVAL"
          ? "Konfirmasi Satu-Satu oleh Admin"
          : "Ditutup";

      return NextResponse.json({
        ok: true,
        mode,
        message: `Mode pendaftaran diubah menjadi: ${label}.`,
      });
    }

    // 2. Terima 1 pendaftar PENDING (pilih OPD eksisting atau buat OPD baru dari requestedOpdName)
    if (action === "APPROVE_ONE") {
      const userId = String(body.userId || "").trim();
      const selectedOpdId = String(body.opdId || "").trim();

      if (!userId) {
        return NextResponse.json(
          { error: "ID pengguna wajib disertakan." },
          { status: 400 }
        );
      }

      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (!target) {
        return NextResponse.json(
          { error: "Pendaftar tidak ditemukan." },
          { status: 404 }
        );
      }

      let resolvedOpdId: string | null = target.opdId;
      if (selectedOpdId && selectedOpdId !== "AUTO_CREATE") {
        resolvedOpdId = selectedOpdId;
      } else if (target.requestedOpdName) {
        const opd = await findOrCreateOpdByName(target.requestedOpdName);
        resolvedOpdId = opd.id;
      }

      await prisma.user.update({
        where: { id: userId },
        data: {
          isActive: true,
          approvalStatus: "APPROVED",
          opdId: resolvedOpdId,
        },
      });

      return NextResponse.json({
        ok: true,
        message: `Akun ${target.name} telah disetujui dan diaktifkan.`,
      });
    }

    // 3. Terima SEMUA pendaftar yang sedang PENDING sekaligus
    if (action === "APPROVE_ALL") {
      const pendingUsers = await prisma.user.findMany({
        where: { approvalStatus: "PENDING" },
        orderBy: { createdAt: "asc" },
      });

      if (pendingUsers.length === 0) {
        return NextResponse.json({
          ok: true,
          approvedCount: 0,
          message: "Tidak ada pendaftaran yang menunggu konfirmasi.",
        });
      }

      let approvedCount = 0;
      for (const u of pendingUsers) {
        let resolvedOpdId = u.opdId;
        if (!resolvedOpdId && u.requestedOpdName) {
          const opd = await findOrCreateOpdByName(u.requestedOpdName);
          resolvedOpdId = opd.id;
        }
        await prisma.user.update({
          where: { id: u.id },
          data: {
            isActive: true,
            approvalStatus: "APPROVED",
            opdId: resolvedOpdId,
          },
        });
        approvedCount += 1;
      }

      return NextResponse.json({
        ok: true,
        approvedCount,
        message: `${approvedCount} pendaftaran akun berhasil disetujui sekaligus.`,
      });
    }

    // 4. Tolak & hapus 1 pendaftar PENDING
    if (action === "REJECT_ONE") {
      const userId = String(body.userId || "").trim();
      if (!userId) {
        return NextResponse.json(
          { error: "ID pengguna wajib disertakan." },
          { status: 400 }
        );
      }

      const target = await prisma.user.findUnique({ where: { id: userId } });
      if (!target) {
        return NextResponse.json(
          { error: "Pendaftar tidak ditemukan." },
          { status: 404 }
        );
      }

      if (target.approvalStatus !== "PENDING") {
        return NextResponse.json(
          { error: "Hanya akun berstatus menunggu konfirmasi yang dapat ditolak." },
          { status: 400 }
        );
      }

      await prisma.user.delete({ where: { id: userId } });

      return NextResponse.json({
        ok: true,
        message: `Pendaftaran ${target.name} telah ditolak dan dihapus.`,
      });
    }

    return NextResponse.json(
      { error: "Aksi tidak dikenali." },
      { status: 400 }
    );
  } catch (error) {
    console.error("Registration admin API error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pengaturan pendaftaran akun." },
      { status: 500 }
    );
  }
}
