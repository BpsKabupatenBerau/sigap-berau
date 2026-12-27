import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getEpssPeriodsWithDefaults } from "@/lib/epss-periods";

const ALLOWED_STATUSES = new Set(["AKTIF", "PERSIAPAN", "SELESAI"]);

function isRealSuperadmin(
  session: Awaited<ReturnType<typeof getActiveSession>>
) {
  return Boolean(session && session.realUser.role === "SUPERADMIN");
}

export async function GET() {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
    }

    const [periods, groupedCounts] = await Promise.all([
      getEpssPeriodsWithDefaults(),
      prisma.epssSubmission.groupBy({
        by: ["periodYear"],
        _count: { _all: true },
      }),
    ]);

    const countByYear = new Map<number, number>(
      groupedCounts.map((g) => [g.periodYear, g._count._all])
    );

    return NextResponse.json({
      periods: periods.map((p) => ({
        id: p.id,
        year: p.year,
        label: p.label,
        stage: p.stage,
        status: p.status,
        isActive: p.isActive,
        startDate: p.startDate.toISOString(),
        endDate: p.endDate.toISOString(),
        description: p.description,
        submissionCount: countByYear.get(p.year) || 0,
      })),
    });
  } catch (error) {
    console.error("GET /api/epss/periods error:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar periode EPSS." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getActiveSession();
    if (!isRealSuperadmin(session)) {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat menambahkan periode EPSS." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const year = Number(body.year);
    if (!Number.isInteger(year) || year < 2020 || year > 2100) {
      return NextResponse.json(
        { error: "Tahun periode harus berupa angka antara 2020 dan 2100." },
        { status: 400 }
      );
    }

    const existing = await prisma.epssPeriod.findUnique({ where: { year } });
    if (existing) {
      return NextResponse.json(
        { error: `Periode EPSS tahun ${year} sudah terdaftar.` },
        { status: 409 }
      );
    }

    const label =
      String(body.label || "").trim() ||
      `EPSS ${year} — Penilaian Mandiri & Bukti Dukung`;
    const stage =
      String(body.stage || "").trim() ||
      "Tahap Persiapan & Unggah Bukti Dukung";
    const requestedActive = Boolean(body.isActive);
    const rawStatus = String(body.status || "").toUpperCase();
    const status = requestedActive
      ? "AKTIF"
      : ALLOWED_STATUSES.has(rawStatus)
      ? rawStatus
      : "PERSIAPAN";
    const startDate = body.startDate
      ? new Date(`${body.startDate}T00:00:00Z`)
      : new Date(`${year}-01-15T00:00:00Z`);
    const endDate = body.endDate
      ? new Date(`${body.endDate}T23:59:59Z`)
      : new Date(`${year}-11-30T23:59:59Z`);
    const description =
      String(body.description || "").trim() ||
      `Periode Evaluasi Penyelenggaraan Statistik Sektoral (EPSS) Tahun ${year} Kabupaten Berau.`;

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal mulai atau selesai tidak valid." },
        { status: 400 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      if (requestedActive) {
        await tx.epssPeriod.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
      }

      return tx.epssPeriod.create({
        data: {
          year,
          label,
          stage,
          status,
          startDate,
          endDate,
          isActive: requestedActive,
          description,
        },
      });
    });

    return NextResponse.json({
      ok: true,
      message: `Periode EPSS ${created.year} berhasil ditambahkan.`,
      period: created,
    });
  } catch (error) {
    console.error("POST /api/epss/periods error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan periode EPSS." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getActiveSession();
    if (!isRealSuperadmin(session)) {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat mengubah periode EPSS." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const id = String(body.id || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "ID periode wajib disertakan." },
        { status: 400 }
      );
    }

    const target = await prisma.epssPeriod.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json(
        { error: "Periode EPSS tidak ditemukan." },
        { status: 404 }
      );
    }

    // Aksi cepat: Jadikan periode ini sebagai Periode Aktif utama
    if (body.action === "SET_ACTIVE") {
      const updated = await prisma.$transaction(async (tx) => {
        await tx.epssPeriod.updateMany({
          where: { isActive: true, id: { not: id } },
          data: { isActive: false },
        });
        return tx.epssPeriod.update({
          where: { id },
          data: {
            isActive: true,
            status: "AKTIF",
          },
        });
      });

      return NextResponse.json({
        ok: true,
        message: `Periode EPSS ${updated.year} ditetapkan sebagai periode aktif.`,
        period: updated,
      });
    }

    // Edit metadata periode
    const label = String(body.label || "").trim() || target.label;
    const stage = String(body.stage || "").trim() || target.stage;
    const rawStatus = String(body.status || "").toUpperCase();
    const nextIsActive =
      typeof body.isActive === "boolean" ? body.isActive : target.isActive;
    const status = nextIsActive
      ? "AKTIF"
      : ALLOWED_STATUSES.has(rawStatus)
      ? rawStatus
      : target.status;
    const startDate = body.startDate
      ? new Date(`${body.startDate}T00:00:00Z`)
      : target.startDate;
    const endDate = body.endDate
      ? new Date(`${body.endDate}T23:59:59Z`)
      : target.endDate;
    const description =
      body.description !== undefined
        ? String(body.description || "").trim() || null
        : target.description;

    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return NextResponse.json(
        { error: "Format tanggal tidak valid." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (nextIsActive) {
        await tx.epssPeriod.updateMany({
          where: { isActive: true, id: { not: id } },
          data: { isActive: false },
        });
      }
      return tx.epssPeriod.update({
        where: { id },
        data: {
          label,
          stage,
          status,
          startDate,
          endDate,
          isActive: nextIsActive,
          description,
        },
      });
    });

    return NextResponse.json({
      ok: true,
      message: `Periode EPSS ${updated.year} berhasil diperbarui.`,
      period: updated,
    });
  } catch (error) {
    console.error("PATCH /api/epss/periods error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui periode EPSS." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getActiveSession();
    if (!isRealSuperadmin(session)) {
      return NextResponse.json(
        { error: "Hanya Superadmin yang dapat menghapus periode EPSS." },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = String(searchParams.get("id") || "").trim();
    if (!id) {
      return NextResponse.json(
        { error: "ID periode tidak ditemukan." },
        { status: 400 }
      );
    }

    const target = await prisma.epssPeriod.findUnique({ where: { id } });
    if (!target) {
      return NextResponse.json(
        { error: "Periode EPSS tidak ditemukan." },
        { status: 404 }
      );
    }

    if (target.isActive) {
      return NextResponse.json(
        {
          error:
            "Periode yang sedang aktif tidak dapat dihapus. Aktifkan periode lain terlebih dahulu.",
        },
        { status: 400 }
      );
    }

    const submissionCount = await prisma.epssSubmission.count({
      where: { periodYear: target.year },
    });
    if (submissionCount > 0) {
      return NextResponse.json(
        {
          error: `Periode ${target.year} memiliki ${submissionCount} isian EPSS dan tidak dapat dihapus agar data tidak hilang.`,
        },
        { status: 400 }
      );
    }

    await prisma.epssPeriod.delete({ where: { id } });

    return NextResponse.json({
      ok: true,
      message: `Periode EPSS ${target.year} berhasil dihapus.`,
    });
  } catch (error) {
    console.error("DELETE /api/epss/periods error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus periode EPSS." },
      { status: 500 }
    );
  }
}
