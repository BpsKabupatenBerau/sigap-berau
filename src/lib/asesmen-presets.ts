import { prisma } from "@/lib/prisma";

export type AssessmentQuestionType =
  | "SCALE_0_3"
  | "NUMBER"
  | "SCALE_1_5"
  | "YES_NO"
  | "TEXT";

export interface QuestionChoiceOption {
  label: string;
  score: number;
}

export interface PresetQuestionItem {
  order: number;
  domainCode: string;
  indicatorRef: string;
  questionText: string;
  helpText: string;
  questionType: AssessmentQuestionType;
  weight: number;
  choices?: QuestionChoiceOption[];
  numberUnitLabel?: string;
}

export interface AssessmentPresetTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  questions: PresetQuestionItem[];
}

export interface ReadinessCategoryInfo {
  minPct: number;
  maxPct: number;
  category: "Belum Siap" | "Perlu Penguatan" | "Cukup Siap" | "Siap";
  badgeVariant: "destructive" | "warning" | "teal" | "success";
  arahanPembinaan: string;
}

// Bagian E: Skala Penilaian Resmi (0–3) dari Instrumen_Assessment_Kesiapan_OPD_Statistik_Sektoral_Berau.docx
export const SCALE_0_3_DEFINITIONS: Record<
  number,
  { score: number; title: string; desc: string }
> = {
  0: {
    score: 0,
    title: "Skor 0 — Belum Tersedia",
    desc: "Belum mengetahui / belum memahami atau belum memiliki mekanisme.",
  },
  1: {
    score: 1,
    title: "Skor 1 — Mengetahui (Belum Diterapkan)",
    desc: "Memahami secara umum / ditunjuk informal, tetapi belum diterapkan.",
  },
  2: {
    score: 2,
    title: "Skor 2 — Sebagian Diterapkan",
    desc: "Sudah melaksanakan sebagian, tetapi belum konsisten atau belum lengkap.",
  },
  3: {
    score: 3,
    title: "Skor 3 — Konsisten & Terdokumentasi",
    desc: "Dilaksanakan konsisten dan memiliki bukti dukung / mekanisme yang berjalan.",
  },
};

// Bagian F: Penghitungan Nilai dan Kategori Kesiapan (0–25, 26–50, 51–75, 76–100)
export const READINESS_CATEGORIES: ReadinessCategoryInfo[] = [
  {
    minPct: 0,
    maxPct: 25,
    category: "Belum Siap",
    badgeVariant: "destructive",
    arahanPembinaan:
      "Pembinaan mendasar mengenai konsep dan tahapan Statistik Sektoral.",
  },
  {
    minPct: 26,
    maxPct: 50,
    category: "Perlu Penguatan",
    badgeVariant: "warning",
    arahanPembinaan:
      "Penguatan pemahaman, tata kelola, dan penerapan dasar.",
  },
  {
    minPct: 51,
    maxPct: 75,
    category: "Cukup Siap",
    badgeVariant: "teal",
    arahanPembinaan:
      "Pendampingan untuk melengkapi dan meningkatkan konsistensi.",
  },
  {
    minPct: 76,
    maxPct: 100,
    category: "Siap",
    badgeVariant: "success",
    arahanPembinaan:
      "Penguatan keberlanjutan, kualitas, integrasi, dan pemanfaatan data.",
  },
];

export function getReadinessCategory(pct?: number | null): ReadinessCategoryInfo {
  const val = Math.min(100, Math.max(0, Math.round(pct || 0)));
  if (val <= 25) return READINESS_CATEGORIES[0];
  if (val <= 50) return READINESS_CATEGORIES[1];
  if (val <= 75) return READINESS_CATEGORIES[2];
  return READINESS_CATEGORIES[3];
}

// Bagian G: Arah Pembinaan Berdasarkan Hasil Assessment
export const ARAH_PEMBINAAN_RECOMMENDATIONS: Array<{
  aspekRef: string;
  temuan: string;
  rekomendasi: string;
}> = [
  {
    aspekRef: "Aspek I & III",
    temuan: "Belum memahami konsep Statistik Sektoral",
    rekomendasi:
      "Sosialisasi dasar Statistik Sektoral dan tahapan penyelenggaraan kegiatan statistik.",
  },
  {
    aspekRef: "Aspek IV (No. 16–17)",
    temuan: "Belum memahami Standar Data Statistik",
    rekomendasi: "Bimbingan teknis Standar Data Statistik (SDS).",
  },
  {
    aspekRef: "Aspek IV (No. 18–20)",
    temuan: "Belum memiliki metadata",
    rekomendasi:
      "Pendampingan penyusunan metadata kegiatan (MS-Keg), variabel (MS-Var), dan indikator statistik (MS-Ind).",
  },
  {
    aspekRef: "Aspek III (No. 14–15)",
    temuan: "Belum memahami rekomendasi kegiatan statistik",
    rekomendasi:
      "Pendampingan konsultasi dan pengajuan rekomendasi melalui aplikasi Romantik BPS sesuai ketentuan.",
  },
  {
    aspekRef: "Aspek V (No. 21–24)",
    temuan: "Belum memiliki mekanisme pemeriksaan data",
    rekomendasi:
      "Bimbingan teknis penjaminan kualitas dan validasi data sebelum dipublikasikan.",
  },
  {
    aspekRef: "Aspek VII (No. 28–30)",
    temuan: "Belum memiliki publikasi/media diseminasi",
    rekomendasi:
      "Pendampingan penyusunan publikasi dan penyajian data statistik.",
  },
  {
    aspekRef: "Aspek VI (No. 25–27)",
    temuan: "Belum terintegrasi dengan mekanisme Satu Data Indonesia",
    rekomendasi:
      "Fasilitasi koordinasi dan integrasi dengan Walidata (Diskominfo) serta OPD terkait.",
  },
];

// 30 Pertanyaan Resmi dari Instrumen_Assessment_Kesiapan_OPD_Statistik_Sektoral_Berau.docx
// Lengkap dengan Pilihan jawaban/pengisian persis sesuai kolom pada dokumen
export const OFFICIAL_30_INSTRUMEN_QUESTIONS: PresetQuestionItem[] = [
  // I. Kelembagaan dan Tata Kelola Statistik
  {
    order: 1,
    domainCode: "I. Kelembagaan dan Tata Kelola",
    indicatorRef: "Aspek I.1",
    questionText:
      "Apakah OPD telah menetapkan unit kerja atau pejabat yang bertanggung jawab dalam penyelenggaraan Statistik Sektoral?",
    helpText: "Belum ada / Ditunjuk informal / Ditetapkan formal",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Ditunjuk informal", score: 2 },
      { label: "Ditetapkan formal", score: 3 },
    ],
  },
  {
    order: 2,
    domainCode: "I. Kelembagaan dan Tata Kelola",
    indicatorRef: "Aspek I.2",
    questionText:
      "Apakah tersedia pembagian tugas antara bidang teknis, pengelola data, dan operator statistik?",
    helpText: "Belum ada / Sebagian / Jelas dan terdokumentasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Jelas dan terdokumentasi", score: 3 },
    ],
  },
  {
    order: 3,
    domainCode: "I. Kelembagaan dan Tata Kelola",
    indicatorRef: "Aspek I.3",
    questionText:
      "Apakah OPD memiliki SOP/pedoman pengumpulan, pengolahan, pemeriksaan, dan penyebarluasan data?",
    helpText: "Belum ada / Sedang disusun / Tersedia dan diterapkan",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Sedang disusun", score: 2 },
      { label: "Tersedia dan diterapkan", score: 3 },
    ],
  },
  {
    order: 4,
    domainCode: "I. Kelembagaan dan Tata Kelola",
    indicatorRef: "Aspek I.4",
    questionText:
      "Apakah kegiatan statistik telah dimasukkan ke dalam perencanaan dan program kerja OPD?",
    helpText: "Belum / Sebagian / Sudah terintegrasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah terintegrasi", score: 3 },
    ],
  },

  // II. Sumber Daya Manusia dan Kompetensi
  {
    order: 5,
    domainCode: "II. SDM dan Kompetensi",
    indicatorRef: "Aspek II.5 (Kapasitas)",
    questionText:
      "Berapa jumlah pegawai yang secara aktif menangani kegiatan statistik dan pengelolaan data di OPD saudara?",
    helpText: "Jumlah orang: ....",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "Jumlah orang",
  },
  {
    order: 6,
    domainCode: "II. SDM dan Kompetensi",
    indicatorRef: "Aspek II.6 (Kapasitas)",
    questionText:
      "Berapa pegawai yang memiliki latar belakang pendidikan statistik, matematika, atau bidang terkait di OPD saudara?",
    helpText: "Jumlah orang: ....",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "Jumlah orang",
  },
  {
    order: 7,
    domainCode: "II. SDM dan Kompetensi",
    indicatorRef: "Aspek II.7 (Kapasitas)",
    questionText:
      "Berapa pegawai yang memiliki kompetensi/sertifikat pelatihan statistik, pengolahan data, atau Statistik Sektoral di OPD saudara?",
    helpText: "Jumlah orang: ....",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "Jumlah orang",
  },
  {
    order: 8,
    domainCode: "II. SDM dan Kompetensi",
    indicatorRef: "Aspek II.8",
    questionText:
      "Apakah pegawai pengelola data mendapat pembinaan/pelatihan Statistik Sektoral dalam dua tahun terakhir di OPD saudara?",
    helpText: "Belum pernah / 1 kali / 2–3 kali / >3 kali",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum pernah", score: 0 },
      { label: "1 kali", score: 1 },
      { label: "2–3 kali", score: 2 },
      { label: ">3 kali", score: 3 },
    ],
  },
  {
    order: 9,
    domainCode: "II. SDM dan Kompetensi",
    indicatorRef: "Aspek II.9",
    questionText:
      "Bagaimana kemampuan pegawai mengolah data dengan Excel, aplikasi statistik, atau perangkat pengolahan data lain di OPD saudara?",
    helpText: "Belum mampu / Dasar / Menengah / Mahir",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum mampu", score: 0 },
      { label: "Dasar", score: 1 },
      { label: "Menengah", score: 2 },
      { label: "Mahir", score: 3 },
    ],
  },

  // III. Perencanaan dan Pelaksanaan Kegiatan Statistik
  {
    order: 10,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.10",
    questionText:
      "Apakah OPD telah mengidentifikasi kebutuhan data dan indikator untuk mendukung tugas dan fungsinya?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 11,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.11 (Kapasitas)",
    questionText:
      "Berapa jumlah kegiatan pengumpulan atau kompilasi data yang dilaksanakan OPD dalam satu tahun?",
    helpText: "Jumlah kegiatan: ....",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "Jumlah kegiatan",
  },
  {
    order: 12,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.12",
    questionText:
      "Apakah sebelum kegiatan statistik OPD menyusun rancangan yang mencakup tujuan, sasaran, variabel, metode, dan jadwal?",
    helpText: "Belum / Sebagian / Sudah lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah lengkap", score: 3 },
    ],
  },
  {
    order: 13,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.13",
    questionText:
      "Apakah OPD memahami perbedaan data administrasi, kompilasi produk administrasi, dan kegiatan survei statistik?",
    helpText: "Belum memahami / Sebagian / Memahami baik",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum memahami", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Memahami baik", score: 3 },
    ],
  },
  {
    order: 14,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.14",
    questionText:
      "Apakah OPD berkonsultasi atau mengajukan rekomendasi kegiatan statistik kepada BPS sebelum melaksanakan kegiatan statistik sektoral yang memerlukannya?",
    helpText: "Belum pernah / Belum rutin / Sesuai kebutuhan",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum pernah", score: 0 },
      { label: "Belum rutin", score: 2 },
      { label: "Sesuai kebutuhan", score: 3 },
    ],
  },
  {
    order: 15,
    domainCode: "III. Perencanaan & Pelaksanaan",
    indicatorRef: "Aspek III.15",
    questionText:
      "Apakah OPD berkoordinasi dengan BPS Kabupaten Berau dalam perencanaan atau pelaksanaan kegiatan Statistik Sektoral?",
    helpText: "Belum / Kadang-kadang / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Kadang-kadang", score: 2 },
      { label: "Rutin", score: 3 },
    ],
  },

  // IV. Standar Data dan Metadata Statistik
  {
    order: 16,
    domainCode: "IV. Standar Data & Metadata",
    indicatorRef: "Aspek IV.16",
    questionText:
      "Apakah OPD memahami Standar Data Statistik, meliputi konsep, definisi, klasifikasi, ukuran, dan satuan?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 17,
    domainCode: "IV. Standar Data & Metadata",
    indicatorRef: "Aspek IV.17",
    questionText:
      "Apakah data dan indikator yang dihasilkan mengacu pada Standar Data Statistik yang berlaku?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 18,
    domainCode: "IV. Standar Data & Metadata",
    indicatorRef: "Aspek IV.18",
    questionText:
      "Apakah OPD telah menyusun metadata statistik untuk data atau indikator yang dihasilkan?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 19,
    domainCode: "IV. Standar Data & Metadata",
    indicatorRef: "Aspek IV.19",
    questionText:
      "Apakah metadata memuat konsep, definisi, sumber data, metode pengumpulan, periode, dan penanggung jawab data?",
    helpText: "Belum lengkap / Sebagian lengkap / Lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum lengkap", score: 0 },
      { label: "Sebagian lengkap", score: 2 },
      { label: "Lengkap", score: 3 },
    ],
  },
  {
    order: 20,
    domainCode: "IV. Standar Data & Metadata",
    indicatorRef: "Aspek IV.20",
    questionText:
      "Apakah metadata dimutakhirkan apabila terjadi perubahan definisi, metode, sumber, atau proses pengumpulan data?",
    helpText: "Tidak pernah / Jika diperlukan / Berkala",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Tidak pernah", score: 0 },
      { label: "Jika diperlukan", score: 2 },
      { label: "Berkala", score: 3 },
    ],
  },

  // V. Kualitas Data dan Pengolahan Data
  {
    order: 21,
    domainCode: "V. Kualitas & Pengolahan Data",
    indicatorRef: "Aspek V.21",
    questionText:
      "Apakah tersedia mekanisme pemeriksaan dan validasi data sebelum dipublikasikan atau disampaikan kepada pengguna?",
    helpText: "Belum ada / Belum terdokumentasi / Ada dan terdokumentasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Belum terdokumentasi", score: 2 },
      { label: "Ada dan terdokumentasi", score: 3 },
    ],
  },
  {
    order: 22,
    domainCode: "V. Kualitas & Pengolahan Data",
    indicatorRef: "Aspek V.22",
    questionText:
      "Apakah OPD memeriksa kelengkapan, konsistensi, kewajaran, serta kesesuaian data dengan konsep dan definisinya?",
    helpText: "Tidak pernah / Kadang-kadang / Selalu",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Tidak pernah", score: 0 },
      { label: "Kadang-kadang", score: 2 },
      { label: "Selalu", score: 3 },
    ],
  },
  {
    order: 23,
    domainCode: "V. Kualitas & Pengolahan Data",
    indicatorRef: "Aspek V.23",
    questionText:
      "Apakah OPD mendokumentasikan sumber data, proses pengumpulan, pengolahan, dan hasil pemeriksaan?",
    helpText: "Belum ada / Sebagian / Lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Lengkap", score: 3 },
    ],
  },
  {
    order: 24,
    domainCode: "V. Kualitas & Pengolahan Data",
    indicatorRef: "Aspek V.24",
    questionText:
      "Apakah OPD mengevaluasi kualitas data dan menindaklanjuti kesalahan/ketidaksesuaian?",
    helpText: "Belum / Kadang-kadang / Berkala",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Kadang-kadang", score: 2 },
      { label: "Berkala", score: 3 },
    ],
  },

  // VI. Integrasi, Koordinasi, dan Pemanfaatan Data
  {
    order: 25,
    domainCode: "VI. Integrasi, Koordinasi & Pemanfaatan",
    indicatorRef: "Aspek VI.25",
    questionText:
      "Apakah OPD berkoordinasi dengan bidang lain atau OPD terkait untuk menghindari duplikasi dan perbedaan data?",
    helpText: "Belum / Kadang-kadang / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Kadang-kadang", score: 2 },
      { label: "Rutin", score: 3 },
    ],
  },
  {
    order: 26,
    domainCode: "VI. Integrasi, Koordinasi & Pemanfaatan",
    indicatorRef: "Aspek VI.26",
    questionText:
      "Apakah data OPD disampaikan atau diintegrasikan melalui portal data/mekanisme Satu Data Indonesia di Kabupaten Berau?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 27,
    domainCode: "VI. Integrasi, Koordinasi & Pemanfaatan",
    indicatorRef: "Aspek VI.27",
    questionText:
      "Apakah data statistik dimanfaatkan untuk perencanaan, penganggaran, monitoring, atau evaluasi program OPD?",
    helpText: "Belum / Sebagian / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Rutin", score: 3 },
    ],
  },

  // VII. Diseminasi dan Publikasi Statistik
  {
    order: 28,
    domainCode: "VII. Diseminasi & Publikasi",
    indicatorRef: "Aspek VII.28",
    questionText:
      "Apakah OPD memiliki media penyebarluasan data, seperti website, portal data, publikasi, atau laporan statistik?",
    helpText: "Belum ada / Ada tetapi belum aktif / Ada dan aktif",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", score: 0 },
      { label: "Ada tetapi belum aktif", score: 2 },
      { label: "Ada dan aktif", score: 3 },
    ],
  },
  {
    order: 29,
    domainCode: "VII. Diseminasi & Publikasi",
    indicatorRef: "Aspek VII.29",
    questionText:
      "Apakah data yang disajikan dilengkapi periode data, sumber data, definisi indikator, dan keterangan lainnya?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Sebagian", score: 2 },
      { label: "Sudah", score: 3 },
    ],
  },
  {
    order: 30,
    domainCode: "VII. Diseminasi & Publikasi",
    indicatorRef: "Aspek VII.30",
    questionText:
      "Apakah OPD memutakhirkan data yang dipublikasikan secara berkala dan memastikan data yang disajikan merupakan data terbaru?",
    helpText: "Belum / Tidak rutin / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", score: 0 },
      { label: "Tidak rutin", score: 2 },
      { label: "Rutin", score: 3 },
    ],
  },
];

// Helper untuk mendapatkan daftar pilihan jawaban sesuai kolom "Pilihan jawaban/pengisian" pada dokumen
export function getChoicesForQuestion(question: {
  order?: number;
  indicatorRef?: string | null;
  questionText?: string;
  helpText?: string | null;
}): QuestionChoiceOption[] {
  // 1. Cari kecocokan dengan 30 pertanyaan resmi berdasarkan indicatorRef, teks pertanyaan, atau nomor urut
  const foundOfficial = OFFICIAL_30_INSTRUMEN_QUESTIONS.find(
    (item) =>
      (question.indicatorRef && item.indicatorRef === question.indicatorRef) ||
      (question.questionText &&
        item.questionText.toLowerCase() ===
          question.questionText.trim().toLowerCase()) ||
      (question.order &&
        item.order === question.order &&
        question.indicatorRef?.startsWith("Aspek"))
  );

  if (foundOfficial?.choices && foundOfficial.choices.length > 0) {
    return foundOfficial.choices;
  }

  // 2. Jika helpText ditulis dengan pemisah garis miring "/" (misal: "Belum ada / Ditunjuk informal / Ditetapkan formal")
  const rawHelp = (question.helpText || "").trim();
  if (rawHelp.includes("/") && !rawHelp.includes("http")) {
    const cleaned = rawHelp.replace(/^pilihan[^:]*:\s*/i, "").split(".")[0];
    const parts = cleaned
      .split("/")
      .map((p) => p.replace(/\(skor[^)]*\)/gi, "").trim())
      .filter(Boolean);

    if (parts.length === 3) {
      return [
        { label: parts[0], score: 0 },
        { label: parts[1], score: 2 },
        { label: parts[2], score: 3 },
      ];
    }
    if (parts.length === 4) {
      return [
        { label: parts[0], score: 0 },
        { label: parts[1], score: 1 },
        { label: parts[2], score: 2 },
        { label: parts[3], score: 3 },
      ];
    }
  }

  // 3. Fallback default jika pertanyaan kustom tidak menyebutkan pilihan
  return [
    { label: "Belum ada / Belum", score: 0 },
    { label: "Mengetahui / Belum diterapkan", score: 1 },
    { label: "Sebagian", score: 2 },
    { label: "Sudah lengkap & terdokumentasi", score: 3 },
  ];
}

export function getNumberUnitLabelForQuestion(question: {
  order?: number;
  indicatorRef?: string | null;
  questionText?: string;
  helpText?: string | null;
}): string {
  const foundOfficial = OFFICIAL_30_INSTRUMEN_QUESTIONS.find(
    (item) =>
      (question.indicatorRef && item.indicatorRef === question.indicatorRef) ||
      (question.questionText &&
        item.questionText.toLowerCase() ===
          question.questionText.trim().toLowerCase())
  );
  if (foundOfficial?.numberUnitLabel) {
    return foundOfficial.numberUnitLabel;
  }
  if (
    (question.questionText || "").toLowerCase().includes("kegiatan") ||
    (question.helpText || "").toLowerCase().includes("kegiatan")
  ) {
    return "Jumlah kegiatan";
  }
  return "Jumlah orang";
}

export function getChoiceLabelByScore(
  question: {
    order?: number;
    indicatorRef?: string | null;
    questionText?: string;
    helpText?: string | null;
  },
  score: number | null | undefined
): string {
  if (score === null || score === undefined) return "-";
  const choices = getChoicesForQuestion(question);
  const exact = choices.find((c) => c.score === score);
  if (exact) return exact.label;
  // Jika skor 1 pada pertanyaan 3 pilihan (0, 2, 3), tampilkan pilihan terdekat
  if (score === 1 && choices.length === 3) {
    return `${choices[1].label} (Skor 1)`;
  }
  return SCALE_0_3_DEFINITIONS[score]?.title || `Skor ${score}`;
}

export const ASSESSMENT_PRESET_TEMPLATES: AssessmentPresetTemplate[] = [
  {
    id: "preset-instrumen-berau-30",
    name: "Instrumen Assessment Pemahaman dan Kesiapan OPD dalam Penyelenggaraan Statistik Sektoral (BPS Kab. Berau 2026)",
    category: "Instrumen Kesiapan OPD (7 Aspek)",
    description:
      "Instrumen resmi BPS Kabupaten Berau Tahun 2026 mencakup 7 Aspek dan 30 Pertanyaan (Kelembagaan, SDM & Kompetensi, Perencanaan Kegiatan, Standar Data & Metadata, Kualitas & Pengolahan Data, Integrasi & Pemanfaatan, serta Diseminasi Statistik) dengan pilihan jawaban sesuai dokumen.",
    questions: OFFICIAL_30_INSTRUMEN_QUESTIONS,
  },
  {
    id: "preset-aspek-1-2-3",
    name: "Assessment Kesiapan: Aspek I (Kelembagaan), Aspek II (SDM) & Aspek III (Perencanaan Kegiatan)",
    category: "Kelembagaan, SDM & Perencanaan",
    description:
      "Bagian I–III Instrumen Kesiapan OPD BPS Kabupaten Berau (Pertanyaan No. 1 s.d. 15): Menilai tata kelola, kapasitas jumlah SDM statistik, identifikasi kebutuhan data, dan koordinasi rekomendasi Romantik BPS.",
    questions: OFFICIAL_30_INSTRUMEN_QUESTIONS.slice(0, 15).map((q, idx) => ({
      ...q,
      order: idx + 1,
    })),
  },
  {
    id: "preset-aspek-4-5-6-7",
    name: "Assessment Kesiapan: Aspek IV (Standar Data & Metadata), Aspek V (Kualitas), Aspek VI (Integrasi) & Aspek VII (Diseminasi)",
    category: "Metadata, Kualitas & Diseminasi",
    description:
      "Bagian IV–VII Instrumen Kesiapan OPD BPS Kabupaten Berau (Pertanyaan No. 16 s.d. 30): Menilai penerapan Standar Data, Metadata, validasi kualitas data, integrasi Satu Data Berau, dan publikasi statistik.",
    questions: OFFICIAL_30_INSTRUMEN_QUESTIONS.slice(15, 30).map((q, idx) => ({
      ...q,
      order: idx + 1,
    })),
  },
];

export async function ensureDefaultAssessmentsSeeded() {
  try {
    const [pembinaUser, opds, existingAssessments] = await Promise.all([
      prisma.user.findFirst({
        where: {
          role: { in: ["PEMBINA_SEKTORAL", "SUPERADMIN"] },
        },
      }),
      prisma.opd.findMany({ orderBy: { code: "asc" } }),
      prisma.assessment.findMany({ select: { id: true, title: true } }),
    ]);

    const wrongJuknis = existingAssessments.filter(
      (a) =>
        a.title.includes("38 Indikator") ||
        a.title.includes("Petunjuk Teknis Penilaian EPSS")
    );
    for (const item of wrongJuknis) {
      await prisma.assessment.delete({ where: { id: item.id } });
    }

    const mainPreset = ASSESSMENT_PRESET_TEMPLATES[0];
    const existingMain = existingAssessments.find(
      (a) =>
        a.title.includes("Pemahaman dan Kesiapan OPD") ||
        a.title.includes("Instrumen Assessment")
    );

    if (existingMain) {
      // Sinkronkan helpText pada pertanyaan yang sudah ada di DB agar menampilkan Pilihan jawaban/pengisian sesuai dokumen
      for (const presetQ of mainPreset.questions) {
        await prisma.assessmentQuestion.updateMany({
          where: {
            assessmentId: existingMain.id,
            order: presetQ.order,
          },
          data: {
            domainCode: presetQ.domainCode,
            indicatorRef: presetQ.indicatorRef,
            questionText: presetQ.questionText,
            helpText: presetQ.helpText,
            questionType: presetQ.questionType,
            weight: presetQ.weight,
          },
        });
      }
      return;
    }

    const createdMain = await prisma.assessment.create({
      data: {
        title: mainPreset.name,
        description: mainPreset.description,
        category: mainPreset.category,
        periodYear: 2026,
        status: "AKTIF",
        dueDate: new Date("2026-12-20T23:59:59.000Z"),
        targetOpdId: null,
        createdById: pembinaUser?.id || null,
        questions: {
          create: mainPreset.questions.map((q) => ({
            order: q.order,
            domainCode: q.domainCode,
            indicatorRef: q.indicatorRef,
            questionText: q.questionText,
            helpText: q.helpText,
            questionType: q.questionType,
            weight: q.weight,
          })),
        },
      },
      include: { questions: { orderBy: { order: "asc" } } },
    });

    if (opds.length >= 2 && createdMain.questions.length > 0) {
      const sampleConfigs = [
        {
          opd: opds[0], // Dinkes Berau
          status: "DIREVIU",
          baseScore: 3,
          summaryNotes:
            "SK Tim Statistik Sektoral dan SOP Pengelolaan Data Kesehatan telah ditetapkan. Memiliki 4 pengelola data aktif dan 3 kegiatan kompilasi data rutin.",
          pembinaFeedback:
            "Kategori Kesiapan: SIAP (86%). Arahan Pembinaan: Penguatan keberlanjutan, kualitas, integrasi, dan pemanfaatan data serta pemutakhiran metadata berkala di INDAH BPS.",
        },
        {
          opd: opds[1], // Diskominfo Berau
          status: "DIKIRIM",
          baseScore: 2,
          summaryNotes:
            "Sebagai Walidata Daerah, integrasi Portal Satu Data Berau telah berjalan baik, namun masih memerlukan bimbingan teknis penyusunan SOP validasi data lintas bidang.",
          pembinaFeedback: null,
        },
      ];

      for (const cfg of sampleConfigs) {
        if (!cfg.opd) continue;
        const opdOperator = await prisma.user.findFirst({
          where: { opdId: cfg.opd.id, role: "OPERATOR_OPD" },
        });

        let totalObtainedScore = 0;
        let maxPossibleScore = 0;

        const answerPayloads = createdMain.questions.map((q, idx) => {
          if (q.questionType === "NUMBER") {
            const actualCount =
              q.order === 5 ? 4 : q.order === 6 ? 1 : q.order === 7 ? 2 : 3;
            return {
              questionId: q.id,
              scaleValue: actualCount,
              yesNoValue: null,
              textAnswer: `Data kapasitas aktual pada ${cfg.opd.shortName}: ${actualCount}.`,
            };
          }

          const choices = getChoicesForQuestion(q);
          const chosen =
            cfg.baseScore === 3 && idx % 3 !== 0
              ? choices[choices.length - 1]
              : choices[Math.max(0, choices.length - 2)];

          totalObtainedScore += chosen.score;
          maxPossibleScore += 3;

          return {
            questionId: q.id,
            scaleValue: chosen.score,
            yesNoValue: null,
            textAnswer: `${chosen.label} — pada ${cfg.opd.shortName}.`,
          };
        });

        const readinessPct =
          maxPossibleScore > 0
            ? Math.round((totalObtainedScore / maxPossibleScore) * 100)
            : 0;
        const readinessScore =
          maxPossibleScore > 0
            ? Number(((totalObtainedScore / maxPossibleScore) * 3).toFixed(2))
            : 0;

        await prisma.assessmentResponse.upsert({
          where: {
            assessmentId_opdId: {
              assessmentId: createdMain.id,
              opdId: cfg.opd.id,
            },
          },
          update: {},
          create: {
            assessmentId: createdMain.id,
            opdId: cfg.opd.id,
            submittedById: opdOperator?.id || null,
            status: cfg.status,
            readinessScore,
            readinessPct,
            summaryNotes: cfg.summaryNotes,
            pembinaFeedback: cfg.pembinaFeedback,
            reviewedById: cfg.status === "DIREVIU" ? pembinaUser?.id : null,
            submittedAt: cfg.status !== "DRAF" ? new Date() : null,
            reviewedAt: cfg.status === "DIREVIU" ? new Date() : null,
            answers: {
              create: answerPayloads,
            },
          },
        });
      }
    }
  } catch {
    // Gracefully ignore if table has not been pushed yet
  }
}
