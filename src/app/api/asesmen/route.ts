import { NextResponse } from "next/server";
import { getActiveSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface IncomingQuestion {
  domainCode?: string;
  indicatorRef?: string;
  questionText: string;
  helpText?: string;
  questionType: "SCALE_0_3" | "NUMBER" | "SCALE_1_5" | "YES_NO" | "TEXT";
  weight?: number;
}

interface IncomingAnswer {
  questionId: string;
  scaleValue?: number | null;
  yesNoValue?: string | null;
  textAnswer?: string | null;
}

interface IncomingAssessorScore {
  questionId: string;
  scaleValue: number | null;
}

export async function POST(request: Request) {
  try {
    const session = await getActiveSession();
    const effectiveUser = session?.effectiveUser || null;
    const body = await request.json();
    const action = body.action as string;

    // 1. CREATE_ASSESSMENT (Pembina Sektoral BPS & Superadmin)
    if (action === "CREATE_ASSESSMENT") {
      if (
        !effectiveUser ||
        (effectiveUser.role !== "PEMBINA_SEKTORAL" &&
          effectiveUser.role !== "SUPERADMIN")
      ) {
        return NextResponse.json(
          {
            error:
              "Hanya Pembina Sektoral BPS atau Superadmin yang dapat membuat paket asesmen.",
          },
          { status: 403 }
        );
      }

      const title = (body.title as string | undefined)?.trim();
      const description = (body.description as string | undefined)?.trim() || "";
      const category =
        (body.category as string | undefined) ||
        "Kuesioner Kesiapan OPD (7 Aspek)";
      const periodYear = Number(body.periodYear || 2026);
      const dueDateStr = (body.dueDate as string | undefined) || "2026-12-20";
      const isPublic =
        typeof body.isPublic === "boolean" ? body.isPublic : true;
      const targetOpdId =
        body.targetOpdId && body.targetOpdId !== "ALL"
          ? (body.targetOpdId as string)
          : null;
      const questions = (body.questions as IncomingQuestion[]) || [];

      if (!title || questions.length === 0) {
        return NextResponse.json(
          {
            error:
              "Judul kuesioner dan minimal 1 butir pertanyaan wajib diisi.",
          },
          { status: 400 }
        );
      }

      const created = await prisma.assessment.create({
        data: {
          title,
          description:
            description ||
            "Instrumen ini digunakan untuk memetakan kondisi aktual OPD, mengenali kebutuhan pembinaan, dan menyusun tindak lanjut peningkatan kualitas Statistik Sektoral.",
          category,
          periodYear,
          status: "AKTIF",
          ...(isPublic !== undefined
            ? ({ isPublic } as Record<string, unknown>)
            : {}),
          dueDate: new Date(`${dueDateStr}T23:59:59.000Z`),
          targetOpdId,
          createdById: effectiveUser.id,
          questions: {
            create: questions.map((q, idx) => ({
              order: idx + 1,
              domainCode:
                q.domainCode || "I. KELEMBAGAAN DAN TATA KELOLA STATISTIK",
              indicatorRef: q.indicatorRef || null,
              questionText: q.questionText.trim(),
              helpText: q.helpText?.trim() || null,
              questionType: q.questionType || "SCALE_0_3",
              weight:
                q.questionType === "NUMBER"
                  ? 0
                  : Number(q.weight !== undefined ? q.weight : 1),
            })),
          },
        } as Parameters<typeof prisma.assessment.create>[0]["data"],
      });

      return NextResponse.json({
        ok: true,
        message: `Paket kuesioner "${created.title}" berhasil diterbitkan.`,
        assessmentId: created.id,
      });
    }

    // 2. TOGGLE_STATUS (Pembina Sektoral BPS & Superadmin)
    if (action === "TOGGLE_STATUS") {
      if (
        !effectiveUser ||
        (effectiveUser.role !== "PEMBINA_SEKTORAL" &&
          effectiveUser.role !== "SUPERADMIN")
      ) {
        return NextResponse.json(
          { error: "Tidak memiliki izin mengubah status asesmen." },
          { status: 403 }
        );
      }

      const assessmentId = body.assessmentId as string;
      const newStatus = body.status as string; // "AKTIF" | "DITUTUP"

      await prisma.assessment.update({
        where: { id: assessmentId },
        data: { status: newStatus },
      });

      return NextResponse.json({
        ok: true,
        message: `Status asesmen diperbarui menjadi ${newStatus}.`,
      });
    }

    // 2b. TOGGLE_PUBLIC (Pembina Sektoral BPS & Superadmin mengubah akses Umum vs Wajib Login)
    if (action === "TOGGLE_PUBLIC") {
      if (
        !effectiveUser ||
        (effectiveUser.role !== "PEMBINA_SEKTORAL" &&
          effectiveUser.role !== "SUPERADMIN")
      ) {
        return NextResponse.json(
          { error: "Tidak memiliki izin mengubah mode akses asesmen." },
          { status: 403 }
        );
      }

      const assessmentId = body.assessmentId as string;
      const isPublic = Boolean(body.isPublic);

      await prisma.assessment.update({
        where: { id: assessmentId },
        data: { isPublic } as unknown as Parameters<
          typeof prisma.assessment.update
        >[0]["data"],
      });

      return NextResponse.json({
        ok: true,
        message: isPublic
          ? "Asesmen kini dibuka untuk Umum (dapat diisi tanpa login)."
          : "Asesmen kini diatur khusus Internal (wajib login aplikasi).",
      });
    }

    // 3. SUBMIT_RESPONSE (Operator OPD login, Superadmin, atau Responden Umum tanpa login)
    // Sesuai PDF Kuesioner Petunjuk No. 5: Responden memilih pilihan jawaban & mengisi bukti/catatan.
    // Skor 0–3 diisi oleh petugas penilai BPS pada tahap Reviu.
    if (action === "SUBMIT_RESPONSE") {
      const assessmentId = body.assessmentId as string;
      const requestedOpdId = body.opdId as string | undefined;
      const submitMode = body.submitMode === "DRAF" ? "DRAF" : "DIKIRIM";
      const summaryNotes =
        (body.summaryNotes as string | undefined)?.trim() || null;
      const answers = (body.answers as IncomingAnswer[]) || [];

      const assessment = await prisma.assessment.findUnique({
        where: { id: assessmentId },
        include: { questions: true },
      });

      if (!assessment) {
        return NextResponse.json(
          { error: "Paket kuesioner assessment tidak ditemukan." },
          { status: 404 }
        );
      }

      if (assessment.status === "DITUTUP") {
        return NextResponse.json(
          {
            error: "Periode pengisian assessment ini telah ditutup oleh Pembina.",
          },
          { status: 400 }
        );
      }

      const isPublicAssessment =
        (assessment as unknown as { isPublic?: boolean }).isPublic ?? true;
      if (!effectiveUser && !isPublicAssessment) {
        return NextResponse.json(
          {
            error:
              "Asesmen ini khusus internal. Silakan masuk (login) terlebih dahulu.",
          },
          { status: 401 }
        );
      }

      const resolvedOpdId =
        effectiveUser?.role === "OPERATOR_OPD"
          ? effectiveUser.opdId
          : requestedOpdId || effectiveUser?.opdId || null;

      if (!assessmentId || !resolvedOpdId) {
        return NextResponse.json(
          { error: "Silakan pilih Nama OPD Anda." },
          { status: 400 }
        );
      }

      if (
        effectiveUser?.role === "OPERATOR_OPD" &&
        effectiveUser.opdId !== resolvedOpdId
      ) {
        return NextResponse.json(
          {
            error:
              "Anda hanya dapat mengisi assessment untuk instansi OPD Anda sendiri.",
          },
          { status: 403 }
        );
      }

      const questionMap = new Map(
        assessment.questions.map((q) => [q.id, q])
      );

      // Cek apakah sudah ada respons sebelumnya (misalnya jika pernah dinilai Pembina)
      const existingResp = await prisma.assessmentResponse.findUnique({
        where: {
          assessmentId_opdId: {
            assessmentId,
            opdId: resolvedOpdId,
          },
        },
        include: { answers: true },
      });

      const existingAnswerMap = new Map(
        (existingResp?.answers || []).map((a) => [a.questionId, a])
      );

      // Untuk tipe non-SCALE_0_3 (misalnya kuesioner kustom SCALE_1_5), tetap dukung skor langsung
      const hasScale03 = assessment.questions.some(
        (q) => q.questionType === "SCALE_0_3"
      );

      let readinessScore: number | null = existingResp?.readinessScore ?? null;
      let readinessPct: number | null = existingResp?.readinessPct ?? null;

      if (!hasScale03) {
        let obtained = 0;
        let maxScore = 0;
        for (const ans of answers) {
          const q = questionMap.get(ans.questionId);
          if (!q || q.questionType === "NUMBER" || q.questionType === "TEXT") {
            continue;
          }
          const w = q.weight > 0 ? q.weight : 1;
          if (q.questionType === "SCALE_1_5" && ans.scaleValue) {
            const val = Math.min(5, Math.max(1, Number(ans.scaleValue)));
            obtained += val * w;
            maxScore += 5 * w;
          } else if (q.questionType === "YES_NO" && ans.yesNoValue) {
            const val = ans.yesNoValue === "YA" ? 3 : 0;
            obtained += val * w;
            maxScore += 3 * w;
          }
        }
        if (maxScore > 0) {
          readinessPct = Math.round((obtained / maxScore) * 100);
          readinessScore = Number(((obtained / maxScore) * 5).toFixed(2));
        }
      }

      const responseRecord = await prisma.assessmentResponse.upsert({
        where: {
          assessmentId_opdId: {
            assessmentId,
            opdId: resolvedOpdId,
          },
        },
        update: {
          submittedById: effectiveUser?.id || null,
          status: submitMode,
          readinessScore,
          readinessPct,
          summaryNotes,
          submittedAt: submitMode === "DIKIRIM" ? new Date() : undefined,
        },
        create: {
          assessmentId,
          opdId: resolvedOpdId,
          submittedById: effectiveUser?.id || null,
          status: submitMode,
          readinessScore,
          readinessPct,
          summaryNotes,
          submittedAt: submitMode === "DIKIRIM" ? new Date() : null,
        },
      });

      for (const ans of answers) {
        const q = questionMap.get(ans.questionId);
        if (!q) continue;

        const prevAns = existingAnswerMap.get(ans.questionId);

        let nextScaleValue: number | null = null;
        if (q.questionType === "NUMBER") {
          nextScaleValue =
            ans.scaleValue !== undefined && ans.scaleValue !== null
              ? Math.max(0, Number(ans.scaleValue))
              : 0;
        } else if (q.questionType === "SCALE_0_3") {
          // Pertahankan skor petugas penilai BPS bila sebelumnya sudah dinilai; jangan diisi oleh responden
          nextScaleValue = prevAns?.scaleValue ?? null;
        } else {
          nextScaleValue =
            ans.scaleValue !== undefined && ans.scaleValue !== null
              ? Number(ans.scaleValue)
              : null;
        }

        await prisma.assessmentAnswer.upsert({
          where: {
            responseId_questionId: {
              responseId: responseRecord.id,
              questionId: ans.questionId,
            },
          },
          update: {
            scaleValue: nextScaleValue,
            yesNoValue: ans.yesNoValue?.trim() || null,
            textAnswer: ans.textAnswer?.trim() || null,
          },
          create: {
            responseId: responseRecord.id,
            questionId: ans.questionId,
            scaleValue: nextScaleValue,
            yesNoValue: ans.yesNoValue?.trim() || null,
            textAnswer: ans.textAnswer?.trim() || null,
          },
        });
      }

      return NextResponse.json({
        ok: true,
        readinessScore,
        readinessPct,
        message:
          submitMode === "DIKIRIM"
            ? "Jawaban kuesioner berhasil dikirim. Skor 0–3 akan dinilai oleh Petugas Penilai BPS Kabupaten Berau setelah menelaah jawaban dan bukti dukung."
            : "Draf jawaban kuesioner berhasil disimpan.",
      });
    }

    // 4. REVIEW_RESPONSE (Petugas Penilai BPS / Pembina Sektoral & Superadmin menilai Skor 0-3 per butir & memberi Arahan Pembinaan)
    if (action === "REVIEW_RESPONSE") {
      if (
        !effectiveUser ||
        (effectiveUser.role !== "PEMBINA_SEKTORAL" &&
          effectiveUser.role !== "SUPERADMIN")
      ) {
        return NextResponse.json(
          {
            error:
              "Hanya Pembina Sektoral BPS atau Superadmin yang dapat menilai dan mereviu hasil assessment.",
          },
          { status: 403 }
        );
      }

      const responseId = body.responseId as string;
      const pembinaFeedback =
        (body.pembinaFeedback as string | undefined)?.trim() || "";
      const assessorScores =
        (body.assessorScores as IncomingAssessorScore[] | undefined) || [];

      if (!responseId || !pembinaFeedback) {
        return NextResponse.json(
          { error: "Arahan pembinaan / catatan rekomendasi Pembina wajib diisi." },
          { status: 400 }
        );
      }

      const targetResp = await prisma.assessmentResponse.findUnique({
        where: { id: responseId },
        include: {
          assessment: {
            include: { questions: true },
          },
          answers: true,
        },
      });

      if (!targetResp) {
        return NextResponse.json(
          { error: "Data respons OPD tidak ditemukan." },
          { status: 404 }
        );
      }

      const questionMap = new Map(
        targetResp.assessment.questions.map((q) => [q.id, q])
      );

      // Simpan skor penilai (0-3) pada setiap butir yang diberi skor (kecuali NUMBER: no 5, 6, 7, 11)
      if (assessorScores.length > 0) {
        for (const item of assessorScores) {
          const q = questionMap.get(item.questionId);
          if (!q || q.questionType === "NUMBER" || q.questionType === "TEXT") {
            continue;
          }
          if (item.scaleValue === null || item.scaleValue === undefined) {
            continue;
          }
          const clamped = Math.min(3, Math.max(0, Number(item.scaleValue)));
          await prisma.assessmentAnswer.upsert({
            where: {
              responseId_questionId: {
                responseId: targetResp.id,
                questionId: item.questionId,
              },
            },
            update: {
              scaleValue: clamped,
            },
            create: {
              responseId: targetResp.id,
              questionId: item.questionId,
              scaleValue: clamped,
            },
          });
        }
      }

      // Hitung ulang Nilai Kesiapan = (Total Skor Diperoleh ÷ Total Skor Maksimal) × 100
      const updatedAnswers = await prisma.assessmentAnswer.findMany({
        where: { responseId: targetResp.id },
      });
      const updatedAnsMap = new Map(
        updatedAnswers.map((a) => [a.questionId, a])
      );

      let totalObtained = 0;
      let totalMax = 0;

      for (const q of targetResp.assessment.questions) {
        if (q.questionType === "NUMBER" || q.questionType === "TEXT") {
          continue;
        }
        const ans = updatedAnsMap.get(q.id);
        const maxPerQ = q.questionType === "SCALE_1_5" ? 5 : 3;
        if (ans && ans.scaleValue !== null && ans.scaleValue !== undefined) {
          totalObtained += ans.scaleValue;
          totalMax += maxPerQ;
        } else {
          // Butir berskor yang belum diisi skornya tetap dihitung ke penyebut maksimal
          totalMax += maxPerQ;
        }
      }

      const finalPct =
        totalMax > 0 ? Math.round((totalObtained / totalMax) * 100) : 0;
      const finalScore =
        totalMax > 0
          ? Number(((totalObtained / totalMax) * 3).toFixed(2))
          : 0;

      await prisma.assessmentResponse.update({
        where: { id: responseId },
        data: {
          status: "DIREVIU",
          pembinaFeedback,
          readinessScore: finalScore,
          readinessPct: finalPct,
          reviewedById: effectiveUser.id,
          reviewedAt: new Date(),
        },
      });

      return NextResponse.json({
        ok: true,
        readinessPct: finalPct,
        readinessScore: finalScore,
        message: `Penilaian skor (${totalObtained}/${totalMax} → ${finalPct}%) dan arahan pembinaan berhasil disimpan.`,
      });
    }

    return NextResponse.json(
      { error: "Tindakan tidak dikenali." },
      { status: 400 }
    );
  } catch (err) {
    console.error("Asesmen API Error:", err);
    return NextResponse.json(
      {
        error:
          "Terjadi kesalahan pada peladen saat memproses kuesioner assessment.",
      },
      { status: 500 }
    );
  }
}
