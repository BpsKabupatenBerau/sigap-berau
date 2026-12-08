"use client";

import * as React from "react";
import { Check, ChevronDown, ChevronUp, Info } from "lucide-react";
import { SearchableSelect } from "@/components/ui/searchable-select";
import {
  getChoiceLabelFromAnswer,
  getChoicesForQuestion,
  getNumberUnitLabelForQuestion,
  RespondentIdentityData,
} from "@/lib/asesmen-presets";
import type {
  OpdSimple,
  SerializedAssessmentQuestion,
} from "@/components/asesmen-client";

export interface AnswerDraftMap {
  [questionId: string]: {
    scaleValue: number | null;
    yesNoValue: string | null;
    textAnswer: string;
  };
}

interface AssessmentKuesionerFormProps {
  mode: "fill" | "review";
  questions: SerializedAssessmentQuestion[];
  answers: AnswerDraftMap;
  onChangeAnswer?: (
    questionId: string,
    patch: Partial<{
      scaleValue: number | null;
      yesNoValue: string | null;
      textAnswer: string;
    }>
  ) => void;
  // Bagian B: Identitas OPD dan Responden
  opds?: OpdSimple[];
  selectedOpdId?: string;
  opdNameFixed?: string;
  canSelectOpd?: boolean;
  onSelectOpd?: (opdId: string) => void;
  identity: RespondentIdentityData;
  onChangeIdentity?: (patch: Partial<RespondentIdentityData>) => void;
  // Review mode assessor scores (0-3)
  assessorScores?: Record<string, number | null>;
  onChangeAssessorScore?: (questionId: string, score: number) => void;
}

const SCALE_1_5_OPTIONS = [
  { val: 1, label: "Level 1 — Rintisan" },
  { val: 2, label: "Level 2 — Terkelola" },
  { val: 3, label: "Level 3 — Terdefinisi" },
  { val: 4, label: "Level 4 — Terpadu" },
  { val: 5, label: "Level 5 — Optimum" },
];

export function AssessmentKuesionerForm({
  mode,
  questions,
  answers,
  onChangeAnswer,
  opds = [],
  selectedOpdId = "",
  opdNameFixed,
  canSelectOpd = false,
  onSelectOpd,
  identity,
  onChangeIdentity,
  assessorScores,
  onChangeAssessorScore,
}: AssessmentKuesionerFormProps) {
  const [showInstructions, setShowInstructions] = React.useState(
    mode === "fill"
  );
  const [activeSectionFilter, setActiveSectionFilter] =
    React.useState<string>("ALL");

  // Kelompokkan pertanyaan berdasarkan Bagian / Aspek (I s.d. VII) mempertahankan urutan dokumen
  const groupedSections = React.useMemo(() => {
    const groups: Array<{
      sectionTitle: string;
      shortCode: string;
      items: SerializedAssessmentQuestion[];
    }> = [];

    for (const q of questions) {
      const title = q.domainCode || "PERTANYAAN ASSESSMENT";
      let existing = groups.find((g) => g.sectionTitle === title);
      if (!existing) {
        const romanMatch = title.match(/^([IVX]+)\./i);
        const shortCode = romanMatch
          ? romanMatch[1].toUpperCase()
          : `${groups.length + 1}`;
        existing = { sectionTitle: title, shortCode, items: [] };
        groups.push(existing);
      }
      existing.items.push(q);
    }

    return groups;
  }, [questions]);

  const visibleSections =
    activeSectionFilter === "ALL"
      ? groupedSections
      : groupedSections.filter((g) => g.sectionTitle === activeSectionFilter);

  // Hitung progres pengisian responden
  const answeredCount = React.useMemo(() => {
    let count = 0;
    for (const q of questions) {
      const ans = answers[q.id];
      if (!ans) continue;
      if (q.questionType === "NUMBER") {
        if (ans.scaleValue !== null && ans.scaleValue !== undefined) {
          count += 1;
        }
      } else if (q.questionType === "SCALE_0_3") {
        const chosen = getChoiceLabelFromAnswer(q, ans);
        if (chosen) count += 1;
      } else if (q.questionType === "SCALE_1_5") {
        if (ans.scaleValue !== null && ans.scaleValue !== undefined) count += 1;
      } else if (q.questionType === "YES_NO") {
        if (ans.yesNoValue) count += 1;
      } else if (ans.textAnswer?.trim()) {
        count += 1;
      }
    }
    return count;
  }, [questions, answers]);

  const resolvedOpdName =
    opdNameFixed ||
    opds.find((o) => o.id === selectedOpdId)?.name ||
    "Perangkat Daerah Kabupaten Berau";

  return (
    <div className="space-y-5 text-[13px]">
      {/* BAGIAN A & C: PENDAHULUAN & PETUNJUK PENGISIAN (Ringkas & Dapat Dibuka/Tutup) */}
      <div className="overflow-hidden rounded-[10px] border border-[#cbd8ea] bg-white dark:border-slate-700 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setShowInstructions((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 bg-[#edf4fc] px-4 py-2.5 text-left dark:bg-slate-800/80"
        >
          <span className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-[#10345b] dark:text-blue-200">
            <Info className="h-4 w-4 text-[#087f80]" />
            <span>
              A. Pendahuluan & C. Petunjuk Pengisian Kuesioner (BPS Kab. Berau
              2026)
            </span>
          </span>
          {showInstructions ? (
            <ChevronUp className="h-4 w-4 text-[#10345b] dark:text-slate-300" />
          ) : (
            <ChevronDown className="h-4 w-4 text-[#10345b] dark:text-slate-300" />
          )}
        </button>

        {showInstructions && (
          <div className="space-y-3 p-4 text-[12px] text-slate-700 dark:text-slate-300">
            <p className="leading-relaxed">
              Kuesioner ini disusun untuk memperoleh gambaran tingkat pemahaman,
              kapasitas, dan kesiapan Organisasi Perangkat Daerah (OPD) dalam
              menyelenggarakan Statistik Sektoral pada tujuh aspek utama.
            </p>
            <ol className="list-decimal space-y-1 pl-5 leading-relaxed">
              <li>
                Isi kuesioner berdasarkan kondisi yang benar-benar berjalan di
                OPD saat ini, bukan kondisi yang baru direncanakan.
              </li>
              <li>
                Untuk setiap pertanyaan pilihan, beri tanda centang (✓) pada
                satu jawaban yang paling sesuai.
              </li>
              <li>
                Untuk pertanyaan jumlah (nomor 5, 6, 7, dan 11), tuliskan angka
                aktual. Jika tidak ada, isi 0.
              </li>
              <li>
                Tuliskan nama dokumen, nomor/tanggal dokumen, tautan, atau
                keterangan singkat pada kolom bukti dukung/catatan jika
                tersedia.
              </li>
              <li>
                <strong>
                  Skor 0–3 diisi oleh petugas penilai berdasarkan skala pada
                  Bagian E; responden tidak perlu menebak skor.
                </strong>
              </li>
              <li>
                Siapkan bukti yang relevan, misalnya SK, SOP, dokumen
                perencanaan, metadata, rancangan kegiatan, hasil validasi,
                publikasi, atau tautan portal data.
              </li>
              <li>
                Petugas assessment dapat melakukan klarifikasi dan verifikasi
                atas jawaban serta bukti yang disampaikan.
              </li>
            </ol>
          </div>
        )}

        {/* Callout Box: Cara membaca format pertanyaan (Persis seperti Halaman 2 PDF) */}
        <div className="border-t border-[#cbd8ea] bg-[#f4f8fd] px-4 py-2.5 text-[11.5px] text-[#10345b] dark:border-slate-700 dark:bg-slate-800/40 dark:text-blue-200">
          <span className="font-bold">Cara membaca format pertanyaan: </span>
          <span>
            <strong>PILIHAN JAWABAN</strong> → centang satu pilihan yang paling
            sesuai. &nbsp;·&nbsp; <strong>BUKTI/CATATAN</strong> → tulis
            dokumen atau penjelasan pendukung. &nbsp;·&nbsp;{" "}
            <strong>SKOR</strong> → diisi petugas penilai setelah menelaah
            jawaban dan bukti.
          </span>
        </div>
      </div>

      {/* BAGIAN B: IDENTITAS OPD DAN RESPONDEN (Tabel 2 Kolom sesuai Halaman 2 PDF) */}
      <div>
        <h4 className="mb-2 text-[12px] font-extrabold uppercase tracking-wide text-[#10345b] dark:text-blue-300">
          B. IDENTITAS OPD DAN RESPONDEN
        </h4>
        <div className="overflow-hidden rounded-[8px] border border-[#cbd8ea] bg-white dark:border-slate-700 dark:bg-slate-900">
          <table className="w-full border-collapse text-[12.5px]">
            <tbody className="divide-y divide-[#cbd8ea] dark:divide-slate-700">
              {/* Baris 1: Nama OPD */}
              <tr>
                <td className="w-[34%] bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] sm:w-[220px] dark:bg-slate-800/80 dark:text-blue-200">
                  Nama OPD
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" && canSelectOpd && opds.length > 0 ? (
                    <SearchableSelect
                      ariaLabel="Pilih Nama OPD"
                      value={selectedOpdId}
                      onChange={(val) => onSelectOpd?.(val)}
                      placeholder="Pilih atau cari Nama OPD..."
                      searchPlaceholder="Cari nama atau singkatan OPD..."
                      triggerClassName="h-[36px] border-[#cbd8ea] px-3 text-[12.5px] font-semibold dark:border-slate-600 dark:bg-slate-800"
                      options={opds.map((o) => ({
                        value: o.id,
                        label: o.name,
                        description: o.shortName,
                        keywords: [o.shortName, o.code],
                      }))}
                    />
                  ) : (
                    <span className="font-semibold text-[#142b45] dark:text-white">
                      {resolvedOpdName}
                    </span>
                  )}
                </td>
              </tr>

              {/* Baris 2: Unit Kerja/Bidang */}
              <tr>
                <td className="bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] dark:bg-slate-800/80 dark:text-blue-200">
                  Unit Kerja/Bidang
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" ? (
                    <input
                      type="text"
                      value={identity.unitKerja}
                      onChange={(e) =>
                        onChangeIdentity?.({ unitKerja: e.target.value })
                      }
                      placeholder="Contoh: Subbagian Perencanaan / Bidang Statistik..."
                      className="h-[32px] w-full border-b border-dashed border-slate-300 bg-transparent px-1 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:text-white"
                    />
                  ) : (
                    <span className="text-slate-700 dark:text-slate-200">
                      {identity.unitKerja || "-"}
                    </span>
                  )}
                </td>
              </tr>

              {/* Baris 3: Nama Responden */}
              <tr>
                <td className="bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] dark:bg-slate-800/80 dark:text-blue-200">
                  Nama Responden
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" ? (
                    <input
                      type="text"
                      required
                      value={identity.namaResponden}
                      onChange={(e) =>
                        onChangeIdentity?.({ namaResponden: e.target.value })
                      }
                      placeholder="Tuliskan nama lengkap responden..."
                      className="h-[32px] w-full border-b border-dashed border-slate-300 bg-transparent px-1 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:text-white"
                    />
                  ) : (
                    <span className="font-semibold text-[#142b45] dark:text-white">
                      {identity.namaResponden || "-"}
                    </span>
                  )}
                </td>
              </tr>

              {/* Baris 4: Jabatan */}
              <tr>
                <td className="bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] dark:bg-slate-800/80 dark:text-blue-200">
                  Jabatan
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" ? (
                    <input
                      type="text"
                      value={identity.jabatan}
                      onChange={(e) =>
                        onChangeIdentity?.({ jabatan: e.target.value })
                      }
                      placeholder="Contoh: Pengelola Data / Pranata Komputer..."
                      className="h-[32px] w-full border-b border-dashed border-slate-300 bg-transparent px-1 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:text-white"
                    />
                  ) : (
                    <span className="text-slate-700 dark:text-slate-200">
                      {identity.jabatan || "-"}
                    </span>
                  )}
                </td>
              </tr>

              {/* Baris 5: Nomor Kontak/Email */}
              <tr>
                <td className="bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] dark:bg-slate-800/80 dark:text-blue-200">
                  Nomor Kontak/Email
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" ? (
                    <input
                      type="text"
                      value={identity.kontakEmail}
                      onChange={(e) =>
                        onChangeIdentity?.({ kontakEmail: e.target.value })
                      }
                      placeholder="0812... / nama@beraukab.go.id"
                      className="h-[32px] w-full border-b border-dashed border-slate-300 bg-transparent px-1 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:text-white"
                    />
                  ) : (
                    <span className="text-slate-700 dark:text-slate-200">
                      {identity.kontakEmail || "-"}
                    </span>
                  )}
                </td>
              </tr>

              {/* Baris 6: Tanggal Pengisian */}
              <tr>
                <td className="bg-[#edf4fc] px-3.5 py-2.5 font-bold text-[#10345b] dark:bg-slate-800/80 dark:text-blue-200">
                  Tanggal Pengisian
                </td>
                <td className="px-3.5 py-2">
                  {mode === "fill" ? (
                    <input
                      type="date"
                      value={identity.tanggalPengisian}
                      onChange={(e) =>
                        onChangeIdentity?.({ tanggalPengisian: e.target.value })
                      }
                      className="h-[32px] rounded border border-[#cbd8ea] bg-white px-2 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                    />
                  ) : (
                    <span className="text-slate-700 dark:text-slate-200">
                      {identity.tanggalPengisian || "-"}
                    </span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* BAGIAN D: PERTANYAAN ASSESSMENT */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-[#cbd8ea] pb-2.5 dark:border-slate-700">
          <div>
            <h4 className="text-[13px] font-extrabold uppercase tracking-wide text-[#10345b] dark:text-blue-300">
              D. PERTANYAAN ASSESSMENT
            </h4>
            <p className="mt-0.5 text-[12px] text-slate-600 dark:text-slate-400">
              Petunjuk: Centang satu pilihan jawaban. Untuk nomor 5, 6, 7, dan
              11, isikan angka aktual. Kolom skor diisi petugas penilai.
            </p>
          </div>
          <span className="rounded-full bg-[#edf4fc] px-3 py-1 text-[11.5px] font-bold text-[#10345b] dark:bg-slate-800 dark:text-blue-300">
            Terisi: {answeredCount}/{questions.length} butir
          </span>
        </div>

        {/* Filter Navigasi Cepat per Aspek (I - VII) */}
        {groupedSections.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveSectionFilter("ALL")}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                activeSectionFilter === "ALL"
                  ? "bg-[#10345b] text-white dark:bg-blue-600"
                  : "border border-[#cbd8ea] bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              }`}
            >
              Semua Aspek ({questions.length})
            </button>
            {groupedSections.map((grp) => (
              <button
                key={grp.sectionTitle}
                type="button"
                onClick={() => setActiveSectionFilter(grp.sectionTitle)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                  activeSectionFilter === grp.sectionTitle
                    ? "bg-[#087f80] text-white"
                    : "border border-[#cbd8ea] bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                }`}
                title={grp.sectionTitle}
              >
                Aspek {grp.shortCode} ({grp.items.length})
              </button>
            ))}
          </div>
        )}

        {/* Daftar Aspek I - VII & Kartu Pertanyaan Format PDF */}
        {visibleSections.map((section) => (
          <div key={section.sectionTitle} className="space-y-3">
            <h5 className="pt-1 text-[12px] font-extrabold uppercase tracking-wider text-[#087f80] dark:text-teal-400">
              {section.sectionTitle}
            </h5>

            {section.items.map((q) => {
              const currentAns = answers[q.id] || {
                scaleValue: q.questionType === "NUMBER" ? 0 : null,
                yesNoValue: null,
                textAnswer: "",
              };

              const isUnscoredCount =
                q.questionType === "NUMBER" || q.questionType === "TEXT";
              const selectedChoiceLabel = getChoiceLabelFromAnswer(
                q,
                currentAns
              );
              const choices = getChoicesForQuestion(q);
              const unitLabel = getNumberUnitLabelForQuestion(q);

              // Skor penilai saat ini (dari state review jika mode review, atau dari data tersimpan jika sudah dinilai Pembina)
              const currentAssessorScore =
                mode === "review" && assessorScores
                  ? assessorScores[q.id] ?? null
                  : q.questionType === "SCALE_0_3"
                  ? currentAns.scaleValue
                  : null;

              return (
                <div
                  key={q.id}
                  className="overflow-hidden rounded-[8px] border border-[#cbd8ea] bg-white shadow-2xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {/* Header Pertanyaan (Soft Blue Bar sesuai PDF halaman 3-7) */}
                  <div className="border-b border-[#cbd8ea] bg-[#edf4fc] px-4 py-2.5 dark:border-slate-700 dark:bg-slate-800/80">
                    <p className="text-[13px] font-bold leading-snug text-[#10345b] dark:text-blue-200">
                      {q.order}. {q.questionText}
                    </p>
                  </div>

                  {/* Baris 1: Pilihan jawaban (atau Jumlah aktual untuk No. 5, 6, 7, 11) */}
                  <div className="border-b border-[#e5edf7] px-4 py-3 dark:border-slate-800">
                    {q.questionType === "NUMBER" ? (
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                          Jumlah aktual:
                        </span>
                        {mode === "fill" ? (
                          <input
                            type="number"
                            min={0}
                            value={
                              currentAns.scaleValue !== null &&
                              currentAns.scaleValue !== undefined
                                ? currentAns.scaleValue
                                : 0
                            }
                            onChange={(e) =>
                              onChangeAnswer?.(q.id, {
                                scaleValue: Math.max(
                                  0,
                                  Number(e.target.value || 0)
                                ),
                              })
                            }
                            className="h-[34px] w-[110px] rounded-[6px] border border-[#cbd8ea] bg-white px-3 text-center text-[13px] font-bold text-[#10345b] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white"
                          />
                        ) : (
                          <span className="inline-flex h-[30px] min-w-[60px] items-center justify-center rounded-md bg-[#edf4fc] px-3 text-[13px] font-extrabold text-[#10345b] dark:bg-slate-800 dark:text-blue-300">
                            {currentAns.scaleValue ?? 0}
                          </span>
                        )}
                        <span className="text-[12px] text-slate-500 dark:text-slate-400">
                          ({unitLabel}, sesuai pertanyaan)
                        </span>
                      </div>
                    ) : q.questionType === "SCALE_0_3" ? (
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <span className="text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                          Pilihan jawaban:
                        </span>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                          {choices.map((choice) => {
                            const isChecked =
                              selectedChoiceLabel?.toLowerCase() ===
                              choice.label.toLowerCase();

                            if (mode === "review") {
                              return (
                                <span
                                  key={choice.label}
                                  className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-[12.5px] ${
                                    isChecked
                                      ? "bg-[#edf4fc] font-bold text-[#10345b] ring-1 ring-[#1557b0]/40 dark:bg-blue-950/60 dark:text-blue-200"
                                      : "text-slate-400 dark:text-slate-500"
                                  }`}
                                >
                                  <span
                                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                                      isChecked
                                        ? "border-[#10345b] bg-[#10345b] text-white dark:border-blue-500 dark:bg-blue-600"
                                        : "border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                                    }`}
                                  >
                                    {isChecked && (
                                      <Check className="h-3 w-3 stroke-[3]" />
                                    )}
                                  </span>
                                  <span>{choice.label}</span>
                                </span>
                              );
                            }

                            return (
                              <button
                                key={choice.label}
                                type="button"
                                onClick={() =>
                                  onChangeAnswer?.(q.id, {
                                    yesNoValue: choice.label,
                                  })
                                }
                                className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12.5px] transition ${
                                  isChecked
                                    ? "bg-[#edf4fc] font-bold text-[#10345b] ring-1 ring-[#087f80] dark:bg-teal-950/60 dark:text-teal-200"
                                    : "text-[#142b45] hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                                }`}
                              >
                                <span
                                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border transition ${
                                    isChecked
                                      ? "border-[#087f80] bg-[#087f80] text-white"
                                      : "border-slate-400 bg-white dark:border-slate-500 dark:bg-slate-800"
                                  }`}
                                >
                                  {isChecked && (
                                    <Check className="h-3 w-3 stroke-[3]" />
                                  )}
                                </span>
                                <span>{choice.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : q.questionType === "SCALE_1_5" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                          Pilihan jawaban:
                        </span>
                        {SCALE_1_5_OPTIONS.map((opt) => {
                          const isChecked = currentAns.scaleValue === opt.val;
                          return (
                            <button
                              key={opt.val}
                              type="button"
                              disabled={mode === "review"}
                              onClick={() =>
                                onChangeAnswer?.(q.id, { scaleValue: opt.val })
                              }
                              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-semibold transition ${
                                isChecked
                                  ? "border-[#087f80] bg-[#087f80] text-white"
                                  : "border-[#cbd8ea] bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                              }`}
                            >
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : q.questionType === "YES_NO" ? (
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                          Pilihan jawaban:
                        </span>
                        {["YA", "TIDAK"].map((opt) => {
                          const isChecked = currentAns.yesNoValue === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={mode === "review"}
                              onClick={() =>
                                onChangeAnswer?.(q.id, { yesNoValue: opt })
                              }
                              className={`inline-flex items-center gap-2 rounded-md px-2.5 py-1 text-[12.5px] ${
                                isChecked
                                  ? "bg-[#edf4fc] font-bold text-[#10345b] ring-1 ring-[#087f80]"
                                  : "text-slate-700 hover:bg-slate-100 dark:text-slate-200"
                              }`}
                            >
                              <span
                                className={`flex h-4 w-4 items-center justify-center rounded-[3px] border ${
                                  isChecked
                                    ? "border-[#087f80] bg-[#087f80] text-white"
                                    : "border-slate-400 bg-white"
                                }`}
                              >
                                {isChecked && (
                                  <Check className="h-3 w-3 stroke-[3]" />
                                )}
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div>
                        <span className="block text-[12.5px] font-semibold text-[#142b45] dark:text-slate-200">
                          Jawaban uraian:
                        </span>
                        {mode === "fill" ? (
                          <textarea
                            rows={2}
                            value={currentAns.textAnswer}
                            onChange={(e) =>
                              onChangeAnswer?.(q.id, {
                                textAnswer: e.target.value,
                              })
                            }
                            placeholder="Tuliskan uraian jawaban..."
                            className="mt-1.5 w-full rounded-[6px] border border-[#cbd8ea] bg-white p-2 text-[12.5px] dark:border-slate-600 dark:bg-slate-800"
                          />
                        ) : (
                          <p className="mt-1 text-[12.5px] text-slate-700 dark:text-slate-200">
                            {currentAns.textAnswer || "-"}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Baris 2: Bukti dukung/catatan (sesuai PDF) */}
                  {q.questionType !== "TEXT" && (
                    <div className="flex flex-col gap-1.5 border-b border-[#e5edf7] px-4 py-2.5 sm:flex-row sm:items-center dark:border-slate-800">
                      <label className="shrink-0 text-[12px] font-semibold text-[#142b45] dark:text-slate-300">
                        Bukti dukung/catatan:
                      </label>
                      {mode === "fill" ? (
                        <input
                          type="text"
                          value={currentAns.textAnswer}
                          onChange={(e) =>
                            onChangeAnswer?.(q.id, {
                              textAnswer: e.target.value,
                            })
                          }
                          placeholder="Tulis nama dokumen, nomor SK/SOP, tautan portal data, atau keterangan pendukung..."
                          className="h-[30px] flex-1 border-b border-dashed border-slate-300 bg-transparent px-1.5 text-[12px] text-[#142b45] placeholder:text-slate-400 focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:text-white"
                        />
                      ) : (
                        <span className="flex-1 text-[12px] text-slate-700 dark:text-slate-200">
                          {currentAns.textAnswer?.trim() || (
                            <span className="italic text-slate-400">
                              Tidak ada catatan bukti dukung
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Baris 3: Skor penilai (0–3) — persis sesuai baris bawah kotak PDF */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-[#fafcff] px-4 py-2 text-[12px] dark:bg-slate-800/40">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`font-semibold ${
                          mode === "review" && !isUnscoredCount
                            ? "text-[#10345b] dark:text-blue-300"
                            : "text-slate-400 dark:text-slate-500"
                        }`}
                      >
                        Skor penilai (0–3):
                      </span>

                      {isUnscoredCount ? (
                        <span className="text-[11.5px] italic text-slate-400 dark:text-slate-500">
                          (nomor 5, 6, 7, dan 11: tidak diberi skor — informasi
                          kapasitas)
                        </span>
                      ) : mode === "review" ? (
                        <div className="flex items-center gap-2">
                          {[0, 1, 2, 3].map((sc) => {
                            const isScored = currentAssessorScore === sc;
                            return (
                              <button
                                key={sc}
                                type="button"
                                onClick={() =>
                                  onChangeAssessorScore?.(q.id, sc)
                                }
                                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] font-bold transition ${
                                  isScored
                                    ? "border-[#087f80] bg-[#087f80] text-white shadow-2xs"
                                    : "border-[#cbd8ea] bg-white text-[#142b45] hover:border-[#087f80] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                                }`}
                              >
                                <span
                                  className={`flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border ${
                                    isScored
                                      ? "border-white bg-white text-[#087f80]"
                                      : "border-slate-400"
                                  }`}
                                >
                                  {isScored && (
                                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                                  )}
                                </span>
                                <span>{sc}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3 text-slate-400 dark:text-slate-500">
                          {[0, 1, 2, 3].map((sc) => {
                            const isScoredByBps = currentAssessorScore === sc;
                            return (
                              <span
                                key={sc}
                                className={`inline-flex items-center gap-1 ${
                                  isScoredByBps
                                    ? "font-bold text-[#087f80] dark:text-teal-400"
                                    : ""
                                }`}
                              >
                                <span
                                  className={`flex h-3.5 w-3.5 items-center justify-center rounded-[2px] border ${
                                    isScoredByBps
                                      ? "border-[#087f80] bg-[#087f80] text-white"
                                      : "border-slate-300 dark:border-slate-600"
                                  }`}
                                >
                                  {isScoredByBps && (
                                    <Check className="h-2.5 w-2.5 stroke-[3]" />
                                  )}
                                </span>
                                <span>{sc}</span>
                              </span>
                            );
                          })}
                          <span className="text-[11px] italic">
                            {currentAssessorScore !== null &&
                            currentAssessorScore !== undefined
                              ? "(telah dinilai petugas penilai BPS)"
                              : "(diisi petugas penilai BPS)"}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Catatan Tambahan Umum OPD */}
      <div className="rounded-[8px] border border-[#cbd8ea] bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <label className="block text-[12.5px] font-bold text-[#10345b] dark:text-blue-200">
          Catatan Umum / Kebutuhan Pembinaan OPD (Opsional)
        </label>
        {mode === "fill" ? (
          <textarea
            rows={2}
            value={identity.catatanUmum}
            onChange={(e) =>
              onChangeIdentity?.({ catatanUmum: e.target.value })
            }
            placeholder="Tuliskan kendala umum atau permintaan topik bimbingan teknis Statistik Sektoral kepada BPS Kabupaten Berau..."
            className="mt-1.5 w-full rounded-[6px] border border-[#cbd8ea] bg-white p-2.5 text-[12.5px] text-[#142b45] focus:border-[#087f80] focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-white"
          />
        ) : (
          <p className="mt-1 text-[12.5px] text-slate-700 dark:text-slate-300">
            {identity.catatanUmum || "-"}
          </p>
        )}
      </div>
    </div>
  );
}
