import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import {
  findMatchingOpd,
  findOrCreateOpdByName,
  getRegistrationMode,
} from "@/lib/registration-settings";

export async function GET() {
  const [registrationMode, opds] = await Promise.all([
    getRegistrationMode(),
    prisma.opd.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, shortName: true },
    }),
  ]);

  return NextResponse.json({
    registrationMode,
    opds,
  });
}

export async function POST(request: Request) {
  try {
    const mode = await getRegistrationMode();
    if (mode === "CLOSED") {
      return NextResponse.json(
        {
          error:
            "Pendaftaran akun baru saat ini sedang ditutup oleh Administrator.",
        },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const jabatan = String(body.jabatan || "").trim();
    const email = String(body.email || "")
      .trim()
      .toLowerCase();
    const password = String(body.password || "");
    const opdName = String(body.opdName || "").trim();

    if (!name || !jabatan || !email || !password || !opdName) {
      return NextResponse.json(
        {
          error:
            "Nama, jabatan, email, kata sandi, dan nama OPD wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Kata sandi minimal harus 8 karakter." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true, approvalStatus: true },
    });

    if (existingUser) {
      return NextResponse.json(
        {
          error:
            existingUser.approvalStatus === "PENDING"
              ? "Email ini sudah terdaftar dan sedang menunggu konfirmasi Administrator."
              : "Alamat email tersebut sudah terdaftar di sistem.",
        },
        { status: 409 }
      );
    }

    if (mode === "AUTO_APPROVE") {
      // Terima otomatis: kaitkan ke OPD yang cocok atau buat OPD baru, lalu aktifkan akun
      const resolvedOpd = await findOrCreateOpdByName(opdName);

      const created = await prisma.user.create({
        data: {
          name,
          jabatan,
          email,
          passwordHash: hashPassword(password),
          role: "OPERATOR_OPD",
          opdId: resolvedOpd.id,
          requestedOpdName: opdName,
          isActive: true,
          approvalStatus: "APPROVED",
        },
        select: {
          id: true,
          name: true,
          email: true,
          approvalStatus: true,
        },
      });

      return NextResponse.json({
        ok: true,
        autoApproved: true,
        message: "Akun berhasil dibuat dan langsung aktif. Silakan masuk.",
        user: created,
      });
    }

    // Mode MANUAL_APPROVAL: simpan akun dengan status PENDING (belum aktif) tanpa mengubah master OPD dulu
    const matchedOpd = await findMatchingOpd(opdName);

    const created = await prisma.user.create({
      data: {
        name,
        jabatan,
        email,
        passwordHash: hashPassword(password),
        role: "OPERATOR_OPD",
        opdId: matchedOpd?.id || null,
        requestedOpdName: opdName,
        isActive: false,
        approvalStatus: "PENDING",
      },
      select: {
        id: true,
        name: true,
        email: true,
        approvalStatus: true,
      },
    });

    return NextResponse.json({
      ok: true,
      autoApproved: false,
      message:
        "Pendaftaran berhasil dikirim. Akun Anda akan aktif setelah dikonfirmasi Administrator BPS Kabupaten Berau.",
      user: created,
    });
  } catch (error) {
    console.error("Register error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pendaftaran akun. Coba beberapa saat lagi." },
      { status: 500 }
    );
  }
}
