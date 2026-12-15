import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  isSupabaseStorageConfigured,
  uploadBufferToSupabase,
  deleteFromSupabaseByUrl,
} from "@/lib/supabase-storage";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".xlsx", ".pptx", ".zip"];

function resolveMimeType(ext: string, fallbackType?: string): string {
  switch (ext) {
    case ".pdf":
      return "application/pdf";
    case ".docx":
      return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    case ".xlsx":
      return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    case ".pptx":
      return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    case ".zip":
      return "application/zip";
    default:
      return fallbackType || "application/octet-stream";
  }
}

function canManageExamples(role?: string | null) {
  return role === "PEMBINA_SEKTORAL" || role === "SUPERADMIN";
}

export async function GET() {
  const session = await getActiveSession();
  if (!session) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  try {
    const examples = await prisma.epssIndicatorExample.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        indicator: { select: { id: true, code: true, name: true } },
        uploadedBy: { select: { name: true, role: true } },
      },
    });
    return NextResponse.json({ examples });
  } catch {
    return NextResponse.json({ examples: [] });
  }
}

export async function POST(request: Request) {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json(
        { error: "Sesi berakhir. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    const { effectiveUser } = session;
    if (!canManageExamples(effectiveUser.role)) {
      return NextResponse.json(
        {
          error:
            "Hanya Pembina Sektoral BPS atau Superadmin yang dapat menambahkan contoh file bukti dukung.",
        },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const indicatorId = String(formData.get("indicatorId") || "").trim();
    const rawTitle = String(formData.get("title") || "").trim();
    const description = String(formData.get("description") || "").trim() || null;
    const file = formData.get("file") as File | null;

    if (!indicatorId) {
      return NextResponse.json(
        { error: "Indikator EPSS wajib dipilih." },
        { status: 400 }
      );
    }

    if (!file || file.size === 0) {
      return NextResponse.json(
        { error: "Pilih berkas contoh terlebih dahulu." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        {
          error: `Ukuran berkas (${(file.size / (1024 * 1024)).toFixed(
            2
          )} MB) melebihi batas maksimum 10 MB.`,
        },
        { status: 400 }
      );
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return NextResponse.json(
        {
          error: `Format "${ext}" tidak didukung. Gunakan .pdf, .docx, .xlsx, .pptx, atau .zip.`,
        },
        { status: 400 }
      );
    }

    const indicator = await prisma.epssIndicator.findUnique({
      where: { id: indicatorId },
      select: { id: true, code: true, name: true },
    });

    if (!indicator) {
      return NextResponse.json(
        { error: "Indikator EPSS tidak ditemukan." },
        { status: 404 }
      );
    }

    const safeBaseName = file.name
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .replace(/_{2,}/g, "_");
    const uniqueFileName = `IND_${indicator.code}_${Date.now()}_${safeBaseName}`;
    const resolvedMime = resolveMimeType(ext, file.type);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let servedFilePath = `/uploads/epss-examples/${uniqueFileName}`;

    if (isSupabaseStorageConfigured()) {
      const { publicUrl } = await uploadBufferToSupabase({
        folder: `epss-examples/indicator-${indicator.code}`,
        fileName: uniqueFileName,
        buffer,
        contentType: resolvedMime,
      });
      servedFilePath = publicUrl;
    } else {
      try {
        const uploadDir = path.join(
          process.cwd(),
          "public",
          "uploads",
          "epss-examples"
        );
        fs.mkdirSync(uploadDir, { recursive: true });
        fs.writeFileSync(path.join(uploadDir, uniqueFileName), buffer);
      } catch {
        try {
          const tmpDir = path.join("/tmp", "uploads", "epss-examples");
          fs.mkdirSync(tmpDir, { recursive: true });
          fs.writeFileSync(path.join(tmpDir, uniqueFileName), buffer);
        } catch {
          // Ignore if /tmp is unavailable
        }
      }
    }

    const defaultTitle = path.basename(file.name, ext).replace(/[_-]+/g, " ");
    const created = await prisma.epssIndicatorExample.create({
      data: {
        indicatorId: indicator.id,
        title: rawTitle || defaultTitle || file.name,
        fileName: uniqueFileName,
        originalName: file.name,
        filePath: servedFilePath,
        mimeType: resolvedMime,
        fileSize: file.size,
        description,
        uploadedById: effectiveUser.id,
      },
    });

    return NextResponse.json({
      success: true,
      example: created,
      message: `Contoh file "${created.title}" berhasil ditambahkan ke Indikator ${indicator.code} dan tampil untuk seluruh OPD.`,
    });
  } catch (error) {
    console.error("Upload EPSS indicator example error:", error);
    return NextResponse.json(
      {
        error:
          "Gagal mengunggah contoh file indikator. Pastikan skema tabel EpssIndicatorExample telah disinkronkan.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getActiveSession();
    if (!session) {
      return NextResponse.json(
        { error: "Tidak terautentikasi." },
        { status: 401 }
      );
    }

    if (!canManageExamples(session.effectiveUser.role)) {
      return NextResponse.json(
        {
          error:
            "Hanya Pembina Sektoral BPS atau Superadmin yang dapat menghapus contoh file bukti dukung.",
        },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json(
        { error: "ID contoh file tidak ditemukan." },
        { status: 400 }
      );
    }

    const existing = await prisma.epssIndicatorExample.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Contoh file tidak ditemukan." },
        { status: 404 }
      );
    }

    if (existing.filePath) {
      try {
        await deleteFromSupabaseByUrl(existing.filePath);
      } catch {
        // Ignore storage cleanup error
      }
      if (existing.filePath.startsWith("/uploads/epss-examples/")) {
        const localFile = path.join(
          process.cwd(),
          "public",
          existing.filePath.replace(/^\//, "")
        );
        if (fs.existsSync(localFile)) {
          try {
            fs.unlinkSync(localFile);
          } catch {
            // Ignore local delete error
          }
        }
      }
    }

    await prisma.epssIndicatorExample.delete({ where: { id } });

    return NextResponse.json({
      success: true,
      message: `Contoh file "${existing.title}" berhasil dihapus.`,
    });
  } catch (error) {
    console.error("Delete EPSS indicator example error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus contoh file indikator." },
      { status: 500 }
    );
  }
}
