import { prisma } from "@/lib/prisma";

export type AssessmentQuestionType =
  | "SCALE_0_3"
  | "NUMBER"
  | "SCALE_1_5"
  | "YES_NO"
  | "TEXT";

export interface QuestionChoiceOption {
  label: string;
  suggestedScore: number;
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

export interface RespondentIdentityData {
  unitKerja: string;
  namaResponden: string;
  jabatan: string;
  kontakEmail: string;
  tanggalPengisian: string;
  catatanUmum: string;
}

export const OFFICIAL_KUESIONER_PDF_URL =
  "/uploads/materi/Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf";

export const SEVEN_ASPECT_SECTIONS = [
  "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
  "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
  "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
  "IV. STANDAR DATA DAN METADATA STATISTIK",
  "V. KUALITAS DATA DAN PENGOLAHAN DATA",
  "VI. INTEGRASI, KOORDINASI, DAN PEMANFAATAN DATA",
  "VII. DISEMINASI DAN PUBLIKASI STATISTIK",
] as const;

// Bagian E: Skala Penilaian Resmi (0–3) diisi oleh Petugas Penilai BPS
export const SCALE_0_3_DEFINITIONS: Record<
  number,
  { score: number; title: string; desc: string }
> = {
  0: {
    score: 0,
    title: "Skor 0 — Belum mengetahui/belum tersedia",
    desc: "Belum memahami atau belum memiliki mekanisme.",
  },
  1: {
    score: 1,
    title: "Skor 1 — Mengetahui, tetapi belum melaksanakan",
    desc: "Memahami secara umum, tetapi belum diterapkan.",
  },
  2: {
    score: 2,
    title: "Skor 2 — Sudah melaksanakan sebagian",
    desc: "Penerapan ada, tetapi belum konsisten atau belum lengkap.",
  },
  3: {
    score: 3,
    title: "Skor 3 — Dilaksanakan konsisten dan terdokumentasi",
    desc: "Memiliki bukti dan mekanisme yang berjalan.",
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

// 30 Pertanyaan Resmi sesuai Kuesioner_Assessment_Kesiapan_OPD_Statistik_Sektoral_SIGAP_BERAU.pdf
export const OFFICIAL_30_INSTRUMEN_QUESTIONS: PresetQuestionItem[] = [
  // I. KELEMBAGAAN DAN TATA KELOLA STATISTIK
  {
    order: 1,
    domainCode: "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
    indicatorRef: "Aspek I.1",
    questionText:
      "Apakah OPD telah menetapkan unit kerja atau pejabat yang bertanggung jawab dalam penyelenggaraan Statistik Sektoral?",
    helpText: "Belum ada / Ditunjuk informal / Ditetapkan formal",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Ditunjuk informal", suggestedScore: 2 },
      { label: "Ditetapkan formal", suggestedScore: 3 },
    ],
  },
  {
    order: 2,
    domainCode: "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
    indicatorRef: "Aspek I.2",
    questionText:
      "Apakah tersedia pembagian tugas antara bidang teknis, pengelola data, dan operator statistik?",
    helpText: "Belum ada / Sebagian / Jelas dan terdokumentasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Jelas dan terdokumentasi", suggestedScore: 3 },
    ],
  },
  {
    order: 3,
    domainCode: "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
    indicatorRef: "Aspek I.3",
    questionText:
      "Apakah OPD memiliki SOP/pedoman pengumpulan, pengolahan, pemeriksaan, dan penyebarluasan data?",
    helpText: "Belum ada / Sedang disusun / Tersedia dan diterapkan",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Sedang disusun", suggestedScore: 2 },
      { label: "Tersedia dan diterapkan", suggestedScore: 3 },
    ],
  },
  {
    order: 4,
    domainCode: "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
    indicatorRef: "Aspek I.4",
    questionText:
      "Apakah kegiatan statistik telah dimasukkan ke dalam perencanaan dan program kerja OPD?",
    helpText: "Belum / Sebagian / Sudah terintegrasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah terintegrasi", suggestedScore: 3 },
    ],
  },

  // II. SUMBER DAYA MANUSIA DAN KOMPETENSI
  {
    order: 5,
    domainCode: "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
    indicatorRef: "Aspek II.5 (Tidak diberi skor)",
    questionText:
      "Berapa jumlah pegawai yang secara aktif menangani kegiatan statistik dan pengelolaan data di OPD Saudara?",
    helpText: "Jumlah aktual (orang)",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "orang",
  },
  {
    order: 6,
    domainCode: "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
    indicatorRef: "Aspek II.6 (Tidak diberi skor)",
    questionText:
      "Berapa pegawai yang memiliki latar belakang pendidikan statistik, matematika, atau bidang terkait di OPD Saudara?",
    helpText: "Jumlah aktual (orang)",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "orang",
  },
  {
    order: 7,
    domainCode: "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
    indicatorRef: "Aspek II.7 (Tidak diberi skor)",
    questionText:
      "Berapa pegawai yang memiliki kompetensi/sertifikat pelatihan statistik, pengolahan data, atau Statistik Sektoral di OPD Saudara?",
    helpText: "Jumlah aktual (orang)",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "orang",
  },
  {
    order: 8,
    domainCode: "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
    indicatorRef: "Aspek II.8",
    questionText:
      "Apakah pegawai pengelola data mendapat pembinaan/pelatihan Statistik Sektoral dalam dua tahun terakhir?",
    helpText: "Belum pernah / 1 kali / 2–3 kali / >3 kali",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum pernah", suggestedScore: 0 },
      { label: "1 kali", suggestedScore: 1 },
      { label: "2–3 kali", suggestedScore: 2 },
      { label: ">3 kali", suggestedScore: 3 },
    ],
  },
  {
    order: 9,
    domainCode: "II. SUMBER DAYA MANUSIA DAN KOMPETENSI",
    indicatorRef: "Aspek II.9",
    questionText:
      "Bagaimana kemampuan pegawai mengolah data dengan Excel, aplikasi statistik, atau perangkat pengolahan data lain?",
    helpText: "Belum mampu / Dasar / Menengah / Mahir",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum mampu", suggestedScore: 0 },
      { label: "Dasar", suggestedScore: 1 },
      { label: "Menengah", suggestedScore: 2 },
      { label: "Mahir", suggestedScore: 3 },
    ],
  },

  // III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK
  {
    order: 10,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.10",
    questionText:
      "Apakah OPD telah mengidentifikasi kebutuhan data dan indikator untuk mendukung tugas dan fungsinya?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 11,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.11 (Tidak diberi skor)",
    questionText:
      "Berapa jumlah kegiatan pengumpulan atau kompilasi data yang dilaksanakan OPD dalam satu tahun?",
    helpText: "Jumlah aktual (kegiatan)",
    questionType: "NUMBER",
    weight: 0,
    numberUnitLabel: "kegiatan",
  },
  {
    order: 12,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.12",
    questionText:
      "Apakah sebelum kegiatan statistik OPD menyusun rancangan yang mencakup tujuan, sasaran, variabel, metode, dan jadwal?",
    helpText: "Belum / Sebagian / Sudah lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah lengkap", suggestedScore: 3 },
    ],
  },
  {
    order: 13,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.13",
    questionText:
      "Apakah OPD memahami perbedaan data administrasi, kompilasi produk administrasi, dan kegiatan survei statistik?",
    helpText: "Belum memahami / Sebagian / Memahami baik",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum memahami", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Memahami baik", suggestedScore: 3 },
    ],
  },
  {
    order: 14,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.14",
    questionText:
      "Apakah OPD berkonsultasi atau mengajukan rekomendasi kegiatan statistik kepada BPS sebelum melaksanakan kegiatan statistik sektoral yang memerlukannya?",
    helpText: "Belum pernah / Belum rutin / Sesuai kebutuhan",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum pernah", suggestedScore: 0 },
      { label: "Belum rutin", suggestedScore: 2 },
      { label: "Sesuai kebutuhan", suggestedScore: 3 },
    ],
  },
  {
    order: 15,
    domainCode: "III. PERENCANAAN DAN PELAKSANAAN KEGIATAN STATISTIK",
    indicatorRef: "Aspek III.15",
    questionText:
      "Apakah OPD berkoordinasi dengan BPS Kabupaten Berau dalam perencanaan atau pelaksanaan kegiatan Statistik Sektoral?",
    helpText: "Belum / Kadang-kadang / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Kadang-kadang", suggestedScore: 2 },
      { label: "Rutin", suggestedScore: 3 },
    ],
  },

  // IV. STANDAR DATA DAN METADATA STATISTIK
  {
    order: 16,
    domainCode: "IV. STANDAR DATA DAN METADATA STATISTIK",
    indicatorRef: "Aspek IV.16",
    questionText:
      "Apakah OPD memahami Standar Data Statistik, meliputi konsep, definisi, klasifikasi, ukuran, dan satuan?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 17,
    domainCode: "IV. STANDAR DATA DAN METADATA STATISTIK",
    indicatorRef: "Aspek IV.17",
    questionText:
      "Apakah data dan indikator yang dihasilkan mengacu pada Standar Data Statistik yang berlaku?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 18,
    domainCode: "IV. STANDAR DATA DAN METADATA STATISTIK",
    indicatorRef: "Aspek IV.18",
    questionText:
      "Apakah OPD telah menyusun metadata statistik untuk data atau indikator yang dihasilkan?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 19,
    domainCode: "IV. STANDAR DATA DAN METADATA STATISTIK",
    indicatorRef: "Aspek IV.19",
    questionText:
      "Apakah metadata memuat konsep, definisi, sumber data, metode pengumpulan, periode, dan penanggung jawab data?",
    helpText: "Belum lengkap / Sebagian lengkap / Lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum lengkap", suggestedScore: 0 },
      { label: "Sebagian lengkap", suggestedScore: 2 },
      { label: "Lengkap", suggestedScore: 3 },
    ],
  },
  {
    order: 20,
    domainCode: "IV. STANDAR DATA DAN METADATA STATISTIK",
    indicatorRef: "Aspek IV.20",
    questionText:
      "Apakah metadata dimutakhirkan apabila terjadi perubahan definisi, metode, sumber, atau proses pengumpulan data?",
    helpText: "Tidak pernah / Jika diperlukan / Berkala",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Tidak pernah", suggestedScore: 0 },
      { label: "Jika diperlukan", suggestedScore: 2 },
      { label: "Berkala", suggestedScore: 3 },
    ],
  },

  // V. KUALITAS DATA DAN PENGOLAHAN DATA
  {
    order: 21,
    domainCode: "V. KUALITAS DATA DAN PENGOLAHAN DATA",
    indicatorRef: "Aspek V.21",
    questionText:
      "Apakah tersedia mekanisme pemeriksaan dan validasi data sebelum dipublikasikan atau disampaikan kepada pengguna?",
    helpText: "Belum ada / Belum terdokumentasi / Ada dan terdokumentasi",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Belum terdokumentasi", suggestedScore: 2 },
      { label: "Ada dan terdokumentasi", suggestedScore: 3 },
    ],
  },
  {
    order: 22,
    domainCode: "V. KUALITAS DATA DAN PENGOLAHAN DATA",
    indicatorRef: "Aspek V.22",
    questionText:
      "Apakah OPD memeriksa kelengkapan, konsistensi, kewajaran, serta kesesuaian data dengan konsep dan definisinya?",
    helpText: "Tidak pernah / Kadang-kadang / Selalu",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Tidak pernah", suggestedScore: 0 },
      { label: "Kadang-kadang", suggestedScore: 2 },
      { label: "Selalu", suggestedScore: 3 },
    ],
  },
  {
    order: 23,
    domainCode: "V. KUALITAS DATA DAN PENGOLAHAN DATA",
    indicatorRef: "Aspek V.23",
    questionText:
      "Apakah OPD mendokumentasikan sumber data, proses pengumpulan, pengolahan, dan hasil pemeriksaan?",
    helpText: "Belum ada / Sebagian / Lengkap",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Lengkap", suggestedScore: 3 },
    ],
  },
  {
    order: 24,
    domainCode: "V. KUALITAS DATA DAN PENGOLAHAN DATA",
    indicatorRef: "Aspek V.24",
    questionText:
      "Apakah OPD mengevaluasi kualitas data dan menindaklanjuti kesalahan/ketidaksesuaian?",
    helpText: "Belum / Kadang-kadang / Berkala",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Kadang-kadang", suggestedScore: 2 },
      { label: "Berkala", suggestedScore: 3 },
    ],
  },

  // VI. INTEGRASI, KOORDINASI, DAN PEMANFAATAN DATA
  {
    order: 25,
    domainCode: "VI. INTEGRASI, KOORDINASI, DAN PEMANFAATAN DATA",
    indicatorRef: "Aspek VI.25",
    questionText:
      "Apakah OPD berkoordinasi dengan bidang lain atau OPD terkait untuk menghindari duplikasi dan perbedaan data?",
    helpText: "Belum / Kadang-kadang / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Kadang-kadang", suggestedScore: 2 },
      { label: "Rutin", suggestedScore: 3 },
    ],
  },
  {
    order: 26,
    domainCode: "VI. INTEGRASI, KOORDINASI, DAN PEMANFAATAN DATA",
    indicatorRef: "Aspek VI.26",
    questionText:
      "Apakah data OPD disampaikan atau diintegrasikan melalui portal data/mekanisme Satu Data Indonesia di Kabupaten Berau?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 27,
    domainCode: "VI. INTEGRASI, KOORDINASI, DAN PEMANFAATAN DATA",
    indicatorRef: "Aspek VI.27",
    questionText:
      "Apakah data statistik dimanfaatkan untuk perencanaan, penganggaran, monitoring, atau evaluasi program OPD?",
    helpText: "Belum / Sebagian / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Rutin", suggestedScore: 3 },
    ],
  },

  // VII. DISEMINASI DAN PUBLIKASI STATISTIK
  {
    order: 28,
    domainCode: "VII. DISEMINASI DAN PUBLIKASI STATISTIK",
    indicatorRef: "Aspek VII.28",
    questionText:
      "Apakah OPD memiliki media penyebarluasan data, seperti website, portal data, publikasi, atau laporan statistik?",
    helpText: "Belum ada / Ada tetapi belum aktif / Ada dan aktif",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum ada", suggestedScore: 0 },
      { label: "Ada tetapi belum aktif", suggestedScore: 2 },
      { label: "Ada dan aktif", suggestedScore: 3 },
    ],
  },
  {
    order: 29,
    domainCode: "VII. DISEMINASI DAN PUBLIKASI STATISTIK",
    indicatorRef: "Aspek VII.29",
    questionText:
      "Apakah data yang disajikan dilengkapi periode data, sumber data, definisi indikator, dan keterangan lainnya?",
    helpText: "Belum / Sebagian / Sudah",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Sebagian", suggestedScore: 2 },
      { label: "Sudah", suggestedScore: 3 },
    ],
  },
  {
    order: 30,
    domainCode: "VII. DISEMINASI DAN PUBLIKASI STATISTIK",
    indicatorRef: "Aspek VII.30",
    questionText:
      "Apakah OPD memutakhirkan data yang dipublikasikan secara berkala dan memastikan data yang disajikan merupakan data terbaru?",
    helpText: "Belum / Tidak rutin / Rutin",
    questionType: "SCALE_0_3",
    weight: 1,
    choices: [
      { label: "Belum", suggestedScore: 0 },
      { label: "Tidak rutin", suggestedScore: 2 },
      { label: "Rutin", suggestedScore: 3 },
    ],
  },
];

// Helper: Dapatkan daftar pilihan jawaban sesuai PDF Kuesioner SIGAP BERAU
export function getChoicesForQuestion(question: {
  order?: number;
  indicatorRef?: string | null;
  questionText?: string;
  helpText?: string | null;
}): QuestionChoiceOption[] {
  const foundOfficial = OFFICIAL_30_INSTRUMEN_QUESTIONS.find(
    (item) =>
      (question.indicatorRef &&
        item.indicatorRef.split(" ")[1] ===
          question.indicatorRef.split(" ")[1] &&
        question.indicatorRef.startsWith("Aspek")) ||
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

  const rawHelp = (question.helpText || "").trim();
  if (rawHelp.includes("/") && !rawHelp.includes("http")) {
    const cleaned = rawHelp.replace(/^pilihan[^:]*:\s*/i, "").split(".")[0];
    const parts = cleaned
      .split("/")
      .map((p) => p.replace(/\(skor[^)]*\)/gi, "").trim())
      .filter(Boolean);

    if (parts.length === 3) {
      return [
        { label: parts[0], suggestedScore: 0 },
        { label: parts[1], suggestedScore: 2 },
        { label: parts[2], suggestedScore: 3 },
      ];
    }
    if (parts.length === 4) {
      return [
        { label: parts[0], suggestedScore: 0 },
        { label: parts[1], suggestedScore: 1 },
        { label: parts[2], suggestedScore: 2 },
        { label: parts[3], suggestedScore: 3 },
      ];
    }
  }

  return [
    { label: "Belum ada", suggestedScore: 0 },
    { label: "Sebagian", suggestedScore: 2 },
    { label: "Sudah lengkap", suggestedScore: 3 },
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
      (question.questionText &&
        item.questionText.toLowerCase() ===
          question.questionText.trim().toLowerCase()) ||
      (question.order &&
        item.order === question.order &&
        question.indicatorRef?.startsWith("Aspek"))
  );
  if (foundOfficial?.numberUnitLabel) {
    return foundOfficial.numberUnitLabel;
  }
  if (
    (question.questionText || "").toLowerCase().includes("kegiatan") ||
    (question.helpText || "").toLowerCase().includes("kegiatan")
  ) {
    return "kegiatan";
  }
  return "orang";
}

export function getSuggestedScoreForChoice(
  question: {
    order?: number;
    indicatorRef?: string | null;
    questionText?: string;
    helpText?: string | null;
  },
  selectedLabel?: string | null
): number | null {
  if (!selectedLabel) return null;
  const choices = getChoicesForQuestion(question);
  const found = choices.find(
    (c) => c.label.toLowerCase() === selectedLabel.trim().toLowerCase()
  );
  return found ? found.suggestedScore : null;
}

export function getChoiceLabelFromAnswer(
  question: {
    order?: number;
    indicatorRef?: string | null;
    questionText?: string;
    helpText?: string | null;
  },
  answer?: {
    yesNoValue?: string | null;
    scaleValue?: number | null;
  } | null
): string | null {
  if (!answer) return null;
  if (answer.yesNoValue && answer.yesNoValue.trim()) {
    return answer.yesNoValue.trim();
  }
  if (answer.scaleValue !== null && answer.scaleValue !== undefined) {
    const choices = getChoicesForQuestion(question);
    const exact = choices.find((c) => c.suggestedScore === answer.scaleValue);
    if (exact) return exact.label;
    if (answer.scaleValue === 1 && choices.length === 3) {
      return choices[1].label;
    }
  }
  return null;
}

// Helper encode/decode Bagian B (Identitas OPD dan Responden) di dalam summaryNotes
const IDENTITY_META_MARKER = "__SIGAP_ID_B__:";

export function encodeSummaryWithIdentity(
  identity: RespondentIdentityData
): string {
  const payload = {
    unitKerja: identity.unitKerja.trim(),
    namaResponden: identity.namaResponden.trim(),
    jabatan: identity.jabatan.trim(),
    kontakEmail: identity.kontakEmail.trim(),
    tanggalPengisian: identity.tanggalPengisian.trim(),
  };
  const noteText = identity.catatanUmum.trim();
  const hasAnyId = Object.values(payload).some(Boolean);
  if (!hasAnyId) return noteText;
  return `${IDENTITY_META_MARKER}${JSON.stringify(payload)}${
    noteText ? `\n${noteText}` : ""
  }`;
}

export function parseIdentityFromSummary(
  rawSummary?: string | null
): RespondentIdentityData {
  const todayStr = new Date().toISOString().slice(0, 10);
  const empty: RespondentIdentityData = {
    unitKerja: "",
    namaResponden: "",
    jabatan: "",
    kontakEmail: "",
    tanggalPengisian: todayStr,
    catatanUmum: "",
  };

  if (!rawSummary) return empty;
  if (rawSummary.startsWith(IDENTITY_META_MARKER)) {
    const firstNewline = rawSummary.indexOf("\n");
    const jsonPart =
      firstNewline === -1
        ? rawSummary.slice(IDENTITY_META_MARKER.length)
        : rawSummary.slice(IDENTITY_META_MARKER.length, firstNewline);
    const restText =
      firstNewline === -1 ? "" : rawSummary.slice(firstNewline + 1).trim();
    try {
      const parsed = JSON.parse(jsonPart) as Partial<RespondentIdentityData>;
      return {
        unitKerja: parsed.unitKerja || "",
        namaResponden: parsed.namaResponden || "",
        jabatan: parsed.jabatan || "",
        kontakEmail: parsed.kontakEmail || "",
        tanggalPengisian: parsed.tanggalPengisian || todayStr,
        catatanUmum: restText,
      };
    } catch {
      return { ...empty, catatanUmum: rawSummary };
    }
  }
  return { ...empty, catatanUmum: rawSummary };
}

export const ASSESSMENT_PRESET_TEMPLATES: AssessmentPresetTemplate[] = [
  {
    id: "preset-kuesioner-sigap-berau-30",
    name: "Kuesioner Assessment Pemahaman dan Kesiapan OPD dalam Penyelenggaraan Statistik Sektoral (BPS Kab. Berau 2026)",
    category: "Kuesioner Kesiapan OPD (7 Aspek)",
    description:
      "Instrumen ini digunakan untuk memetakan kondisi aktual OPD, mengenali kebutuhan pembinaan, dan menyusun tindak lanjut peningkatan kualitas Statistik Sektoral (7 Aspek · 30 Pertanyaan · Skor 0–3 diisi petugas penilai BPS).",
    questions: OFFICIAL_30_INSTRUMEN_QUESTIONS,
  },
  {
    id: "preset-aspek-1-2-3",
    name: "Kuesioner Assessment: Aspek I (Kelembagaan), II (SDM & Kompetensi) & III (Perencanaan Kegiatan)",
    category: "Kelembagaan, SDM & Perencanaan",
    description:
      "Bagian I–III Kuesioner Assessment Kesiapan OPD BPS Kabupaten Berau (Nomor 1 s.d. 15): Kelembagaan, kapasitas jumlah SDM statistik, perencanaan kegiatan, dan rekomendasi Romantik BPS.",
    questions: OFFICIAL_30_INSTRUMEN_QUESTIONS.slice(0, 15).map((q, idx) => ({
      ...q,
      order: idx + 1,
    })),
  },
  {
    id: "preset-aspek-4-5-6-7",
    name: "Kuesioner Assessment: Aspek IV (Standar Data & Metadata), V (Kualitas), VI (Integrasi) & VII (Diseminasi)",
    category: "Metadata, Kualitas & Diseminasi",
    description:
      "Bagian IV–VII Kuesioner Assessment Kesiapan OPD BPS Kabupaten Berau (Nomor 16 s.d. 30): Standar Data Statistik, metadata, validasi kualitas data, Satu Data Indonesia, dan publikasi statistik.",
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
        a.title.includes("Instrumen Assessment") ||
        a.title.includes("Kuesioner Assessment")
    );

    if (existingMain) {
      await prisma.assessment.update({
        where: { id: existingMain.id },
        data: {
          title: mainPreset.name,
          category: mainPreset.category,
          description: mainPreset.description,
        },
      });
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
          opd: opds[0], // Dinkes Berau — Sudah dinilai petugas penilai BPS
          status: "DIREVIU",
          isScored: true,
          identity: {
            unitKerja: "Subbagian Perencanaan, Data dan Informasi Kesehatan",
            namaResponden: "Rizky Pratama, S.KM.",
            jabatan: "Pengelola Data Statistik Sektoral",
            kontakEmail: "operator.dinkes@beraukab.go.id",
            tanggalPengisian: "2026-11-18",
            catatanUmum:
              "SK Tim Statistik Sektoral dan SOP Pengelolaan Data Kesehatan telah ditetapkan. Memiliki 4 pengelola data aktif dan 3 kegiatan kompilasi data rutin.",
          },
          pembinaFeedback:
            "Kategori Kesiapan: SIAP (87%). Arahan Pembinaan: Penguatan keberlanjutan, kualitas, integrasi, dan pemanfaatan data serta pemutakhiran metadata berkala di INDAH BPS.",
        },
        {
          opd: opds[1], // Diskominfo Berau — Sudah dikirim OPD, menunggu skor petugas penilai BPS
          status: "DIKIRIM",
          isScored: false,
          identity: {
            unitKerja: "Bidang Statistik dan Persandian (Walidata Daerah)",
            namaResponden: "Siti Rahmawati, S.Kom.",
            jabatan: "Pranata Komputer Ahli Pertama",
            kontakEmail: "operator.diskominfo@beraukab.go.id",
            tanggalPengisian: "2026-11-24",
            catatanUmum:
              "Portal Satu Data Berau telah aktif beroperasi. Memerlukan pendampingan penyusunan pedoman validasi data antar bidang.",
          },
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
              textAnswer: `Data kapasitas aktual ${cfg.opd.shortName}`,
            };
          }

          const choices = getChoicesForQuestion(q);
          const chosen =
            cfg.isScored && idx % 3 !== 0
              ? choices[choices.length - 1]
              : choices[Math.max(0, choices.length - 2)];

          if (cfg.isScored) {
            totalObtainedScore += chosen.suggestedScore;
            maxPossibleScore += 3;
          }

          return {
            questionId: q.id,
            scaleValue: cfg.isScored ? chosen.suggestedScore : null,
            yesNoValue: chosen.label,
            textAnswer:
              chosen.suggestedScore === 3
                ? `SK/SOP/Dokumen pendukung tersedia di ${cfg.opd.shortName}`
                : `Dalam tahap penyempurnaan dokumentasi di ${cfg.opd.shortName}`,
          };
        });

        const readinessPct =
          cfg.isScored && maxPossibleScore > 0
            ? Math.round((totalObtainedScore / maxPossibleScore) * 100)
            : null;
        const readinessScore =
          cfg.isScored && maxPossibleScore > 0
            ? Number(((totalObtainedScore / maxPossibleScore) * 3).toFixed(2))
            : null;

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
            summaryNotes: encodeSummaryWithIdentity(cfg.identity),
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
