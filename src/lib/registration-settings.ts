import { prisma } from "@/lib/prisma";

export type RegistrationMode = "CLOSED" | "MANUAL_APPROVAL" | "AUTO_APPROVE";

const REGISTRATION_MODE_KEY = "registration_mode";

export function isValidRegistrationMode(val: unknown): val is RegistrationMode {
  return (
    val === "CLOSED" || val === "MANUAL_APPROVAL" || val === "AUTO_APPROVE"
  );
}

export async function getRegistrationMode(): Promise<RegistrationMode> {
  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: REGISTRATION_MODE_KEY },
    });
    if (setting && isValidRegistrationMode(setting.value)) {
      return setting.value;
    }
  } catch {
    // Fallback aman jika tabel AppSetting belum ter-push
  }
  return "MANUAL_APPROVAL";
}

export async function setRegistrationMode(
  mode: RegistrationMode
): Promise<RegistrationMode> {
  await prisma.appSetting.upsert({
    where: { key: REGISTRATION_MODE_KEY },
    update: { value: mode },
    create: { key: REGISTRATION_MODE_KEY, value: mode },
  });
  return mode;
}

/**
 * Cari OPD berdasarkan nama atau singkatan (case-insensitive).
 * Tidak membuat OPD baru — cocok untuk pengecekan awal saat registrasi pending.
 */
export async function findMatchingOpd(typedName: string) {
  const clean = typedName.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  const allOpds = await prisma.opd.findMany({
    orderBy: { code: "asc" },
  });

  // 1. Cocok persis nama atau singkatan
  const exact = allOpds.find(
    (o) =>
      o.name.trim().toLowerCase() === lower ||
      o.shortName.trim().toLowerCase() === lower
  );
  if (exact) return exact;

  // 2. Cocok sebagian bila teks cukup spesifik (>= 5 karakter)
  if (lower.length >= 5) {
    const partial = allOpds.find(
      (o) =>
        o.name.toLowerCase().includes(lower) ||
        o.shortName.toLowerCase().includes(lower)
    );
    if (partial) return partial;
  }

  return null;
}

function buildShortName(fullName: string): string {
  const cleaned = fullName
    .replace(/kabupaten\s+berau/gi, "")
    .replace(/kab\.\s*berau/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (cleaned.length <= 28 && cleaned.length >= 3) {
    return cleaned;
  }
  return fullName.slice(0, 28).trim();
}

/**
 * Temukan OPD yang cocok atau buat OPD baru secara aman dengan kode unik.
 */
export async function findOrCreateOpdByName(typedName: string) {
  const clean = typedName.trim();
  const matched = await findMatchingOpd(clean);
  if (matched) return matched;

  const existingCount = await prisma.opd.count();
  let seq = existingCount + 1;
  let code = `OPD-6405-${String(seq).padStart(2, "0")}`;
  while (await prisma.opd.findUnique({ where: { code } })) {
    seq += 1;
    code = `OPD-6405-${String(seq).padStart(2, "0")}`;
  }

  return prisma.opd.create({
    data: {
      code,
      name: clean,
      shortName: buildShortName(clean),
      category: "Dinas Daerah",
    },
  });
}
