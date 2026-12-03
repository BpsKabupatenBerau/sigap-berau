import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function canManageOpd(role?: string | null) {
  return role === "SUPERADMIN" || role === "PEMBINA_SEKTORAL";
}

export async function GET() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  const opds = await prisma.opd.findMany({
    orderBy: { code: "asc" },
    include: {
      _count: {
        select: {
          users: true,
          submissions: true,
          assessmentResponses: true,
        },
      },
    },
  });

  return NextResponse.json({ opds });
}

export async function POST(request: Request) {
  try {
    const session = await getActiveSession();
    if (
      !session ||
      (!canManageOpd(session.realUser.role) &&
        !canManageOpd(session.effectiveUser.role))
    ) {
      return NextResponse.json(
        { error: "Hanya Superadmin atau Pembina BPS yang dapat menambah OPD." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || "").trim();
    const shortName = String(body.shortName || "").trim();
    const rawCode = String(body.code || "").trim();
    const category = String(body.category || "Dinas Daerah").trim();
    const activity1Name = String(body.activity1Name || "").trim() || null;
    const activity2Name = String(body.activity2Name || "").trim() || null;
    const email = String(body.email || "").trim() || null;
    const phone = String(body.phone || "").trim() || null;
    const address = String(body.address || "").trim() || null;

    if (!name || !shortName) {
      return NextResponse.json(
        { error: "Nama lengkap dan singkatan OPD wajib diisi." },
        { status: 400 }
      );
    }

    // Buat kode otomatis yang unik jika tidak diisi manual
    let code = rawCode;
    if (!code) {
      const existingCount = await prisma.opd.count();
      let seq = existingCount + 1;
      code = `OPD-6405-${String(seq).padStart(2, "0")}`;
      while (await prisma.opd.findUnique({ where: { code } })) {
        seq += 1;
        code = `OPD-6405-${String(seq).padStart(2, "0")}`;
      }
    } else {
      const dup = await prisma.opd.findUnique({ where: { code } });
      if (dup) {
        return NextResponse.json(
          { error: `Kode OPD "${code}" sudah digunakan.` },
          { status: 409 }
        );
      }
    }

    const created = await prisma.opd.create({
      data: {
        code,
        name,
        shortName,
        category,
        activity1Name,
        activity2Name,
        email,
        phone,
        address,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `OPD "${created.name}" berhasil ditambahkan.`,
      opd: created,
    });
  } catch (error) {
    console.error("Create OPD error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan OPD." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getActiveSession();
    if (
      !session ||
      (!canManageOpd(session.realUser.role) &&
        !canManageOpd(session.effectiveUser.role))
    ) {
      return NextResponse.json(
        { error: "Hanya Superadmin atau Pembina BPS yang dapat mengubah OPD." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    const name = String(body.name || "").trim();
    const shortName = String(body.shortName || "").trim();
    const code = String(body.code || "").trim();
    const category = String(body.category || "Dinas Daerah").trim();
    const activity1Name = String(body.activity1Name || "").trim() || null;
    const activity2Name = String(body.activity2Name || "").trim() || null;
    const email = String(body.email || "").trim() || null;
    const phone = String(body.phone || "").trim() || null;
    const address = String(body.address || "").trim() || null;

    if (!id || !name || !shortName) {
      return NextResponse.json(
        { error: "ID, nama lengkap, dan singkatan OPD wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await prisma.opd.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { error: "OPD tidak ditemukan." },
        { status: 404 }
      );
    }

    if (code && code !== existing.code) {
      const dup = await prisma.opd.findUnique({ where: { code } });
      if (dup) {
        return NextResponse.json(
          { error: `Kode OPD "${code}" sudah digunakan OPD lain.` },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.opd.update({
      where: { id },
      data: {
        code: code || existing.code,
        name,
        shortName,
        category,
        activity1Name,
        activity2Name,
        email,
        phone,
        address,
      },
    });

    return NextResponse.json({
      ok: true,
      message: `Data OPD "${updated.name}" berhasil diperbarui.`,
      opd: updated,
    });
  } catch (error) {
    console.error("Update OPD error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data OPD." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getActiveSession();
    if (!session || session.realUser.role !== "SUPERADMIN") {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat menghapus OPD." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "Parameter ID OPD tidak ditemukan." },
        { status: 400 }
      );
    }

    const existing = await prisma.opd.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            submissions: true,
            assessmentResponses: true,
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "OPD tidak ditemukan." },
        { status: 404 }
      );
    }

    const totalLinked =
      existing._count.users +
      existing._count.submissions +
      existing._count.assessmentResponses;

    if (totalLinked > 0) {
      return NextResponse.json(
        {
          error: `OPD "${existing.shortName}" masih terhubung dengan ${existing._count.users} akun, ${existing._count.submissions} pengajuan EPSS, dan ${existing._count.assessmentResponses} respons asesmen. Ubah namanya saja jika ingin memperbarui instansi.`,
        },
        { status: 409 }
      );
    }

    await prisma.opd.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      message: `OPD "${existing.name}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("Delete OPD error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus OPD." },
      { status: 500 }
    );
  }
}
