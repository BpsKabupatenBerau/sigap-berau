import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function canManageOpd(role?: string | null) {
  return role === "SUPERADMIN" || role === "PEMBINA_SEKTORAL";
}

function buildAutoShortName(name: string): string {
  const cleaned = name
    .replace(/\bKabupaten Berau\b/gi, "")
    .replace(/\bKab\.\s*Berau\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
  const base = cleaned || name.trim();
  return base.length > 40 ? base.slice(0, 40).trim() : base;
}

function generateNextUniqueCode(usedCodes: Set<string>, startSeq: number) {
  let seq = startSeq;
  let candidate = `OPD-6405-${String(seq).padStart(2, "0")}`;
  while (usedCodes.has(candidate.toLowerCase())) {
    seq += 1;
    candidate = `OPD-6405-${String(seq).padStart(2, "0")}`;
  }
  usedCodes.add(candidate.toLowerCase());
  return { code: candidate, nextSeq: seq + 1 };
}

export async function GET(request: Request) {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);

  // GET /api/opd?template=1 -> Unduh Template Excel (.xlsx) Resmi Daftar OPD
  if (searchParams.get("template") === "1") {
    const existingOpds = await prisma.opd.findMany({
      orderBy: { code: "asc" },
      select: {
        code: true,
        shortName: true,
        name: true,
        category: true,
      },
    });

    const templateRows = [
      {
        "Nama Lengkap OPD":
          "Dinas Tanaman Pangan, Hortikultura, dan Peternakan Kabupaten Berau",
        "Singkatan OPD": "Distanak Berau",
        "Kode OPD (Opsional)": "",
        Kategori: "Dinas Daerah",
        "Lokus Kegiatan 1 (Opsional)":
          "Kompilasi Data Produksi Tanaman Pangan",
        "Lokus Kegiatan 2 (Opsional)": "Pendataan Populasi Ternak Daerah",
        "Email Instansi (Opsional)": "distanak@beraukab.go.id",
        "Telepon (Opsional)": "(0554) 21100",
        "Alamat (Opsional)": "Jl. Pemuda, Tanjung Redeb",
      },
      {
        "Nama Lengkap OPD": "Badan Pendapatan Daerah Kabupaten Berau",
        "Singkatan OPD": "Bapenda Berau",
        "Kode OPD (Opsional)": "",
        Kategori: "Badan Daerah",
        "Lokus Kegiatan 1 (Opsional)":
          "Kompilasi Data Realisasi Pendapatan Asli Daerah",
        "Lokus Kegiatan 2 (Opsional)": "",
        "Email Instansi (Opsional)": "bapenda@beraukab.go.id",
        "Telepon (Opsional)": "(0554) 21200",
        "Alamat (Opsional)": "Jl. Apt. Pranoto, Tanjung Redeb",
      },
    ];

    const refRows = existingOpds.map((o) => ({
      "Kode OPD": o.code,
      "Singkatan OPD": o.shortName,
      "Nama Lengkap OPD": o.name,
      Kategori: o.category,
    }));

    const wb = XLSX.utils.book_new();
    const wsTemplate = XLSX.utils.json_to_sheet(templateRows);
    wsTemplate["!cols"] = [
      { wch: 56 },
      { wch: 24 },
      { wch: 20 },
      { wch: 20 },
      { wch: 42 },
      { wch: 38 },
      { wch: 28 },
      { wch: 18 },
      { wch: 32 },
    ];

    const wsRef = XLSX.utils.json_to_sheet(
      refRows.length > 0
        ? refRows
        : [
            {
              "Kode OPD": "-",
              "Singkatan OPD": "-",
              "Nama Lengkap OPD": "Belum ada OPD terdaftar",
              Kategori: "-",
            },
          ]
    );
    wsRef["!cols"] = [{ wch: 16 }, { wch: 24 }, { wch: 52 }, { wch: 22 }];

    XLSX.utils.book_append_sheet(wb, wsTemplate, "Template_OPD");
    XLSX.utils.book_append_sheet(wb, wsRef, "OPD_Terdaftar");

    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="Template_Daftar_OPD_SIGAP_Berau.xlsx"',
      },
    });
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

    const contentType = request.headers.get("content-type") || "";

    // 1. Impor Massal OPD via Berkas Excel (multipart/form-data)
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;

      if (!file || file.size === 0) {
        return NextResponse.json(
          { error: "Pilih berkas Excel (.xlsx / .xls / .csv) terlebih dahulu." },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];

      if (!firstSheetName) {
        return NextResponse.json(
          { error: "Berkas Excel tidak memiliki lembar kerja (sheet)." },
          { status: 400 }
        );
      }

      const sheet = workbook.Sheets[firstSheetName];
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
      });

      if (rows.length === 0) {
        return NextResponse.json(
          { error: "Tidak ada baris data OPD di dalam berkas Excel." },
          { status: 400 }
        );
      }

      const existingOpds = await prisma.opd.findMany();
      const usedCodes = new Set(existingOpds.map((o) => o.code.toLowerCase()));
      let nextSeq = existingOpds.length + 1;
      let importedCount = 0;
      let updatedCount = 0;

      for (const row of rows) {
        const getCol = (keywords: string[]): string => {
          const entries = Object.entries(row);
          for (const kw of keywords) {
            for (const [key, val] of entries) {
              if (key.toLowerCase().trim().includes(kw)) {
                return String(val ?? "").trim();
              }
            }
          }
          return "";
        };

        const rawName = getCol([
          "nama lengkap opd",
          "nama lengkap",
          "nama opd",
          "perangkat daerah",
          "nama",
          "name",
        ]);
        const rawShortName = getCol(["singkatan", "short", "akronim"]);

        if (!rawName && !rawShortName) {
          continue;
        }

        const name = rawName || rawShortName;
        const shortName = rawShortName || buildAutoShortName(name);
        const rawCode = getCol(["kode opd", "kode", "code"]);
        const category =
          getCol(["kategori", "category", "jenis"]) || "Dinas Daerah";
        const activity1Name =
          getCol(["lokus kegiatan 1", "kegiatan 1", "activity 1"]) || null;
        const activity2Name =
          getCol(["lokus kegiatan 2", "kegiatan 2", "activity 2"]) || null;
        const email = getCol(["email", "surel"]) || null;
        const phone = getCol(["telepon", "telp", "wa", "hp", "phone"]) || null;
        const address = getCol(["alamat", "address"]) || null;

        const matched = existingOpds.find(
          (o) =>
            (rawCode && o.code.toLowerCase() === rawCode.toLowerCase()) ||
            o.name.toLowerCase() === name.toLowerCase() ||
            o.shortName.toLowerCase() === shortName.toLowerCase()
        );

        if (matched) {
          const updated = await prisma.opd.update({
            where: { id: matched.id },
            data: {
              name,
              shortName,
              category: category || matched.category,
              activity1Name: activity1Name ?? matched.activity1Name,
              activity2Name: activity2Name ?? matched.activity2Name,
              email: email ?? matched.email,
              phone: phone ?? matched.phone,
              address: address ?? matched.address,
            },
          });
          const idx = existingOpds.findIndex((o) => o.id === matched.id);
          if (idx >= 0) existingOpds[idx] = updated;
          updatedCount += 1;
        } else {
          let code = rawCode;
          if (!code || usedCodes.has(code.toLowerCase())) {
            const generated = generateNextUniqueCode(usedCodes, nextSeq);
            code = generated.code;
            nextSeq = generated.nextSeq;
          } else {
            usedCodes.add(code.toLowerCase());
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
          existingOpds.push(created);
          importedCount += 1;
        }
      }

      if (importedCount === 0 && updatedCount === 0) {
        return NextResponse.json(
          {
            error:
              "Tidak ditemukan baris OPD yang valid. Pastikan kolom Nama Lengkap OPD terisi.",
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        importedCount,
        updatedCount,
        message: `Berhasil memproses berkas Excel: ${importedCount} OPD baru ditambahkan dan ${updatedCount} OPD diperbarui.`,
      });
    }

    // 2. Tambah OPD Satuan via Form JSON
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
    console.error("Create/Import OPD error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan atau mengimpor OPD." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
    }

    const body = await request.json();

    // Aksi khusus: OPD (miliknya sendiri), Walidata, Pembina, atau Superadmin mengatur nama Kegiatan Lokus EPSS
    if (body.action === "UPDATE_LOCUS") {
      const { effectiveUser } = session;
      const requestedOpdId = String(body.opdId || body.id || "").trim();
      const targetOpdId =
        effectiveUser.role === "OPERATOR_OPD"
          ? effectiveUser.opdId || ""
          : requestedOpdId || effectiveUser.opdId || "";

      if (!targetOpdId) {
        return NextResponse.json(
          { error: "Data OPD tidak ditemukan." },
          { status: 400 }
        );
      }

      if (
        effectiveUser.role === "OPERATOR_OPD" &&
        effectiveUser.opdId !== targetOpdId
      ) {
        return NextResponse.json(
          {
            error:
              "Anda hanya dapat mengubah kegiatan lokus untuk OPD Anda sendiri.",
          },
          { status: 403 }
        );
      }

      const activity1Name = String(body.activity1Name || "").trim() || null;
      const activity2Name = String(body.activity2Name || "").trim() || null;

      if (!activity1Name && !activity2Name) {
        return NextResponse.json(
          { error: "Isi minimal Nama Kegiatan Lokus 1 yang dinilai EPSS." },
          { status: 400 }
        );
      }

      const updated = await prisma.opd.update({
        where: { id: targetOpdId },
        data: {
          activity1Name,
          activity2Name,
        },
        select: {
          id: true,
          shortName: true,
          activity1Name: true,
          activity2Name: true,
        },
      });

      return NextResponse.json({
        ok: true,
        message: `Kegiatan lokus EPSS ${updated.shortName} berhasil disimpan.`,
        opd: updated,
      });
    }

    if (
      !canManageOpd(session.realUser.role) &&
      !canManageOpd(session.effectiveUser.role)
    ) {
      return NextResponse.json(
        { error: "Hanya Superadmin atau Pembina BPS yang dapat mengubah OPD." },
        { status: 403 }
      );
    }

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
