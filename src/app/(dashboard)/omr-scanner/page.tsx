'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ScanLine,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ShieldAlert,
  Target,
  Award,
} from 'lucide-react';

interface OfferingOption {
  id: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  facultyName: string;
}

interface QuestionOption {
  id: string;
  questionNumber: string;
  text: string;
  maxMarks: number;
  coCode: string;
  correctOption?: string;
}

interface AssessmentOption {
  id: string;
  name: string;
  code: string;
  type: string;
  maxMarks: number;
  questions: QuestionOption[];
}

interface StudentOption {
  studentId: string;
  rollNumber: string;
  fullName: string;
  marks?: Record<string, { marksObtained: number | null; isAbsent: boolean }>;
}

type BubbleOption = 'A' | 'B' | 'C' | 'D';
const OPTIONS: BubbleOption[] = ['A', 'B', 'C', 'D'];

// Deterministic 800x1100 3-Column 60-Question OMR Geometry (Q1-Q20, Q21-Q40, Q41-Q60)
const OMR_W = 800;
const OMR_H = 1100;
const TOTAL_OMR_QUESTIONS = 60;
const BUBBLE_RADIUS = 9;
const ROW_START_Y = 230;
const ROW_STEP_Y = 40;
const COL_BASE_X = [115, 345, 575];
const OPT_OFFSET_X: Record<BubbleOption, number> = {
  A: 0,
  B: 32,
  C: 64,
  D: 96,
};

function getBubbleCenter(qIndex: number, opt: BubbleOption): { x: number; y: number } {
  const col = Math.floor(qIndex / 20);
  const row = qIndex % 20;
  return {
    x: COL_BASE_X[col] + OPT_OFFSET_X[opt],
    y: ROW_START_Y + row * ROW_STEP_Y,
  };
}

export default function OmrScannerPage() {
  const [userRole, setUserRole] = useState<string>('');
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('');
  const [assessments, setAssessments] = useState<AssessmentOption[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>('');
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [accuracyPreset, setAccuracyPreset] = useState<'HIGH' | 'AVG' | 'LOW'>('HIGH');

  // Detected / editable answers: questionId -> 'A' | 'B' | 'C' | 'D' | null
  const [detectedAnswers, setDetectedAnswers] = useState<Record<string, BubbleOption | null>>({});
  // Global Master Answer Key OMR per assessment: questionIndex (0..59) -> 'A' | 'B' | 'C' | 'D' | null
  const [masterAnswerKey, setMasterAnswerKey] = useState<Record<number, BubbleOption | null> | null>(
    null
  );
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{
    totalScored: number;
    totalMax: number;
    coBreakdown: Array<{ coCode: string; earned: number; max: number }>;
  } | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const masterKeyInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const loadData = async (offeringId?: string, assessmentId?: string) => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (offeringId) params.set('offeringId', offeringId);
      if (assessmentId) params.set('assessmentId', assessmentId);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const res = await fetch(`/api/student-marks${qs}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load OMR data.');

      setOfferings(data.offerings || []);
      if (data.selectedOfferingId) setSelectedOfferingId(data.selectedOfferingId);
      setAssessments(data.assessments || []);
      setSelectedAssessmentId(data.selectedAssessmentId || '');
      const stList: StudentOption[] = data.students || [];
      setStudents(stList);
      if (!selectedStudentId && stList[0]?.studentId) {
        setSelectedStudentId(stList[0].studentId);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Error loading OMR scanner');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.role) setUserRole(d.user.role);
      })
      .catch(() => {});
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedAssessmentId) {
      setMasterAnswerKey(null);
      return;
    }
    try {
      const saved = localStorage.getItem(`omr_master_key_${selectedAssessmentId}`);
      setMasterAnswerKey(saved ? JSON.parse(saved) : null);
    } catch {
      setMasterAnswerKey(null);
    }
  }, [selectedAssessmentId]);

  const activeOffering = offerings.find((o) => o.id === selectedOfferingId) || null;
  const activeAssessment = assessments.find((a) => a.id === selectedAssessmentId) || null;
  const activeStudent = students.find((s) => s.studentId === selectedStudentId) || null;
  const dbQuestions = activeAssessment?.questions || [];
  const questions: QuestionOption[] = useMemo(() => {
    if (dbQuestions.length === 0) return [];
    return Array.from({ length: TOTAL_OMR_QUESTIONS }, (_, idx) => {
      if (dbQuestions[idx]) return dbQuestions[idx];
      return {
        id: `omr-q-${idx + 1}`,
        questionNumber: `Q${idx + 1}`,
        text: '',
        maxMarks: 0.5,
        coCode: `CO${(idx % 5) + 1}`,
        correctOption: OPTIONS[idx % 4],
      };
    });
  }, [dbQuestions]);

  // 1. Generate Sample Filled OMR (PNG) or Blank Printable OMR
  const handleGenerateSampleOmr = (blankOnly = false) => {
    if (!activeOffering || !activeAssessment || !activeStudent || questions.length === 0) {
      showToast('error', 'Select an offering, assessment, and student first.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = OMR_W;
    canvas.height = OMR_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White sheet background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, OMR_W, OMR_H);

    // 4 Corner Registration Markers (TL, TR, BL, BR)
    ctx.fillStyle = '#0F172A';
    const markerSize = 28;
    const pad = 28;
    ctx.fillRect(pad, pad, markerSize, markerSize);
    ctx.fillRect(OMR_W - pad - markerSize, pad, markerSize, markerSize);
    ctx.fillRect(pad, OMR_H - pad - markerSize, markerSize, markerSize);
    ctx.fillRect(OMR_W - pad - markerSize, OMR_H - pad - markerSize, markerSize, markerSize);

    // Header Metadata
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('OUTCOME360 • LPU OMR EVALUATION SHEET', 90, 70);
    ctx.font = 'bold 15px monospace';
    ctx.fillStyle = '#334155';
    ctx.fillText(
      `Course: ${activeOffering.courseCode} (Sec ${activeOffering.section}) | Exam: ${activeAssessment.type}`,
      90,
      105
    );
    ctx.fillText(
      `Student: ${activeStudent.rollNumber} — ${activeStudent.fullName}`,
      90,
      132
    );

    // Divider
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, 165);
    ctx.lineTo(OMR_W - 70, 165);
    ctx.stroke();

    // Column Headers (3 Columns: Q1-20, Q21-40, Q41-60)
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 13px sans-serif';
    for (let col = 0; col < 3; col++) {
      ctx.fillText('Q#', COL_BASE_X[col] - 42, 195);
      for (const opt of OPTIONS) {
        ctx.fillText(opt, COL_BASE_X[col] + OPT_OFFSET_X[opt] - 4, 195);
      }
    }

    const targetProb =
      accuracyPreset === 'HIGH' ? 0.85 : accuracyPreset === 'AVG' ? 0.65 : 0.4;

    for (let idx = 0; idx < TOTAL_OMR_QUESTIONS; idx++) {
      const col = Math.floor(idx / 20);
      const row = idx % 20;
      const y = ROW_START_Y + row * ROW_STEP_Y;
      const q = questions[idx];

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 12px monospace';
      ctx.fillText(`Q${idx + 1}`, COL_BASE_X[col] - 42, y + 4);

      const key = ((q?.correctOption || OPTIONS[idx % 4]).toUpperCase() as BubbleOption);
      const isCorrectRoll = Math.random() < targetProb;
      const chosen: BubbleOption = isCorrectRoll
        ? key
        : OPTIONS.filter((o) => o !== key)[idx % 3];

      for (const opt of OPTIONS) {
        const { x } = getBubbleCenter(idx, opt);
        ctx.beginPath();
        ctx.arc(x, y, BUBBLE_RADIUS, 0, Math.PI * 2);
        if (!blankOnly && opt === chosen) {
          ctx.fillStyle = '#0F172A';
          ctx.fill();
        } else {
          ctx.strokeStyle = '#64748B';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }
    }

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = blankOnly
      ? `BLANK_OMR_${activeOffering.courseCode}_${activeAssessment.type}.png`
      : `OMR_${activeStudent.rollNumber}_${activeOffering.courseCode}_${activeAssessment.type}.png`;
    a.click();
    showToast(
      'success',
      blankOnly
        ? `Blank 60-Q OMR sheet downloaded for ${activeOffering.courseCode}.`
        : `Sample OMR PNG generated for ${activeStudent.rollNumber}.`
    );
  };

  // 2. Pixel-Based Bubble Detection on Uploaded OMR Image (shared for Master Key & Student OMR)
  const scanOmrImage = (file: File, mode: 'master' | 'student') => {
    if (questions.length === 0) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = OMR_W;
        canvas.height = OMR_H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0, OMR_W, OMR_H);
        const imgData = ctx.getImageData(0, 0, OMR_W, OMR_H);
        const data = imgData.data;

        const sampleBubbleDarkness = (cx: number, cy: number, r: number): number => {
          let darkPixels = 0;
          let totalPixels = 0;
          const rInner = Math.max(4, r - 3);
          for (let dy = -rInner; dy <= rInner; dy++) {
            for (let dx = -rInner; dx <= rInner; dx++) {
              if (dx * dx + dy * dy <= rInner * rInner) {
                const px = Math.round(cx + dx);
                const py = Math.round(cy + dy);
                if (px >= 0 && px < OMR_W && py >= 0 && py < OMR_H) {
                  const idx = (py * OMR_W + px) * 4;
                  const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
                  if (lum < 140) darkPixels += 1;
                  totalPixels += 1;
                }
              }
            }
          }
          return totalPixels > 0 ? darkPixels / totalPixels : 0;
        };

        const nextDetected: Record<string, BubbleOption | null> = {};
        const nextMasterKey: Record<number, BubbleOption | null> = {};
        let masterFilledCount = 0;

        for (let idx = 0; idx < TOTAL_OMR_QUESTIONS; idx++) {
          const q = questions[idx];
          let bestOpt: BubbleOption | null = null;
          let bestDarkness = 0.35;

          for (const opt of OPTIONS) {
            const { x, y } = getBubbleCenter(idx, opt);
            const darkness = sampleBubbleDarkness(x, y, BUBBLE_RADIUS);
            if (darkness > bestDarkness) {
              bestDarkness = darkness;
              bestOpt = opt;
            }
          }

          if (mode === 'master') {
            nextMasterKey[idx] = bestOpt;
            if (bestOpt) masterFilledCount += 1;

            if (bestOpt) {
              const { x, y } = getBubbleCenter(idx, bestOpt);
              ctx.beginPath();
              ctx.arc(x, y, BUBBLE_RADIUS + 3, 0, Math.PI * 2);
              ctx.strokeStyle = '#2563EB';
              ctx.lineWidth = 2.5;
              ctx.stroke();
            }
          } else {
            if (q) {
              nextDetected[q.id] = bestOpt;
            }
            const answerKey = (
              masterAnswerKey?.[idx] ||
              q?.correctOption ||
              OPTIONS[idx % 4]
            ).toUpperCase() as BubbleOption;

            if (bestOpt) {
              const { x, y } = getBubbleCenter(idx, bestOpt);
              ctx.beginPath();
              ctx.arc(x, y, BUBBLE_RADIUS + 3, 0, Math.PI * 2);
              ctx.strokeStyle = bestOpt === answerKey ? '#10B981' : '#EF4444';
              ctx.lineWidth = 2.5;
              ctx.stroke();
            } else {
              const { x, y } = getBubbleCenter(idx, 'A');
              ctx.beginPath();
              ctx.arc(x, y, BUBBLE_RADIUS + 3, 0, Math.PI * 2);
              ctx.strokeStyle = '#F59E0B';
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          }
        }

        if (mode === 'master') {
          setMasterAnswerKey(nextMasterKey);
          if (selectedAssessmentId) {
            try {
              localStorage.setItem(
                `omr_master_key_${selectedAssessmentId}`,
                JSON.stringify(nextMasterKey)
              );
            } catch {
              // ignore storage quota errors
            }
          }
          setPreviewDataUrl(canvas.toDataURL('image/png'));
          showToast(
            'success',
            `Master Answer Key saved (${masterFilledCount}/${TOTAL_OMR_QUESTIONS} answers detected). Now scan any student's OMR.`
          );
        } else {
          setDetectedAnswers(nextDetected);
          setPreviewDataUrl(canvas.toDataURL('image/png'));
          setSyncResult(null);
          showToast(
            'success',
            masterAnswerKey
              ? 'Student OMR scanned against Global Master Answer Key!'
              : 'OMR bubbles scanned & verified. Review and sync marks.'
          );
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadMasterKey = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) scanOmrImage(file, 'master');
    if (masterKeyInputRef.current) masterKeyInputRef.current.value = '';
  };

  const handleUploadOmr = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) scanOmrImage(file, 'student');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Live CO-wise preview breakdown
  const liveBreakdown = useMemo(() => {
    let earned = 0;
    let max = 0;
    const coMap = new Map<string, { coCode: string; earned: number; max: number }>();

    dbQuestions.forEach((q, idx) => {
      const sel = detectedAnswers[q.id] ?? null;
      const key = (masterAnswerKey?.[idx] || q.correctOption || 'A').toUpperCase();
      const qEarned = sel !== null && sel === key ? q.maxMarks : 0;
      earned += qEarned;
      max += q.maxMarks;

      const prev = coMap.get(q.coCode) || { coCode: q.coCode, earned: 0, max: 0 };
      coMap.set(q.coCode, {
        coCode: q.coCode,
        earned: prev.earned + qEarned,
        max: prev.max + q.maxMarks,
      });
    });

    return { earned, max, coList: Array.from(coMap.values()) };
  }, [dbQuestions, detectedAnswers, masterAnswerKey]);

  const handleConfirmAndSync = async () => {
    if (!selectedOfferingId || !selectedAssessmentId || !selectedStudentId) return;
    setIsSyncing(true);
    try {
      const answers = dbQuestions.map((q, idx) => ({
        questionId: q.id,
        selectedOption: detectedAnswers[q.id] ?? null,
        correctOption: masterAnswerKey?.[idx] ?? null,
      }));

      const res = await fetch('/api/omr/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId: selectedOfferingId,
          assessmentId: selectedAssessmentId,
          studentId: selectedStudentId,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to sync OMR marks.');

      setSyncResult({
        totalScored: data.totalScored,
        totalMax: data.totalMax,
        coBreakdown: data.coBreakdown || [],
      });
      await loadData(selectedOfferingId, selectedAssessmentId);
      const coLabel =
        Array.isArray(data.coBreakdown) && data.coBreakdown.length > 0
          ? data.coBreakdown.map((c: { coCode: string }) => c.coCode).join(', ')
          : 'CO';
      showToast(
        'success',
        `Synced ${data.totalScored}/${data.totalMax} marks & recalculated ${coLabel} attainment!`
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Error syncing OMR evaluation');
    } finally {
      setIsSyncing(false);
    }
  };

  if (userRole === 'HOD') {
    return (
      <div className="pt-8 max-w-xl mx-auto">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
          <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto" />
          <h2 className="text-base font-black text-slate-900">
            OMR Scanner Restricted to Course Faculty
          </h2>
          <p className="text-xs font-medium text-slate-600">
            HOD role has read-only audit access. Only Course Faculty can scan OMR sheets and sync student marks.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border ${
            toast.type === 'success'
              ? 'bg-[#1E293B] text-white border-slate-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#EA580C]/10 text-[#EA580C] flex items-center justify-center shrink-0">
              <ScanLine className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900">
                Pixel-Based OMR Scanner &amp; CO Auto-Grader
              </h1>
              <p className="text-xs font-medium text-slate-500">
                Generate a sample OMR sheet, upload &amp; detect filled bubbles, and sync marks to live CO/PO attainment.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedOfferingId}
              onChange={(e) => {
                setSelectedOfferingId(e.target.value);
                loadData(e.target.value, undefined);
              }}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
            >
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.courseCode} (Sec {o.section}) — {o.courseTitle}
                </option>
              ))}
            </select>

            <select
              value={selectedAssessmentId}
              onChange={(e) => {
                setSelectedAssessmentId(e.target.value);
                loadData(selectedOfferingId, e.target.value);
              }}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
            >
              {assessments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.type} — {a.name}
                </option>
              ))}
            </select>

            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setDetectedAnswers({});
                setPreviewDataUrl('');
                setSyncResult(null);
              }}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
            >
              {students.map((s) => (
                <option key={s.studentId} value={s.studentId}>
                  {s.rollNumber} — {s.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Sample Generator + Upload Bar */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={accuracyPreset}
              onChange={(e) => setAccuracyPreset(e.target.value as 'HIGH' | 'AVG' | 'LOW')}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
            >
              <option value="HIGH">Target Accuracy: High (~85%)</option>
              <option value="AVG">Target Accuracy: Average (~65%)</option>
              <option value="LOW">Target Accuracy: Low (~40%)</option>
            </select>

            <button
              type="button"
              onClick={() => handleGenerateSampleOmr(true)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Blank 60-Q OMR</span>
            </button>

            <button
              type="button"
              onClick={() => handleGenerateSampleOmr(false)}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Generate Sample Filled OMR (PNG)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const idx = students.findIndex((s) => s.studentId === selectedStudentId);
                if (idx >= 0 && idx + 1 < students.length) {
                  setSelectedStudentId(students[idx + 1].studentId);
                  setDetectedAnswers({});
                  setPreviewDataUrl('');
                  setSyncResult(null);
                }
              }}
              disabled={students.length <= 1}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition cursor-pointer disabled:opacity-50"
            >
              Next Student →
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={masterKeyInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleUploadMasterKey}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => masterKeyInputRef.current?.click()}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                masterAnswerKey
                  ? 'bg-blue-50 border-blue-300 text-blue-800 hover:bg-blue-100'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {masterAnswerKey ? 'Master Key Active (Replace)' : 'Upload Master Answer Key OMR'}
              </span>
            </button>
            {masterAnswerKey && (
              <button
                type="button"
                onClick={() => {
                  setMasterAnswerKey(null);
                  if (selectedAssessmentId) {
                    localStorage.removeItem(`omr_master_key_${selectedAssessmentId}`);
                  }
                  showToast('success', 'Master Answer Key cleared. Reverted to DB answer key.');
                }}
                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition cursor-pointer"
              >
                Clear Key
              </button>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg"
              onChange={handleUploadOmr}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#D94F1E] text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload &amp; Scan Student OMR</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmAndSync}
              disabled={isSyncing || Object.keys(detectedAnswers).length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {isSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>Confirm &amp; Sync to CO/PO Attainment</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live CO Breakdown Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#EA580C]" />
            <span>Detected Score</span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-1">
            {liveBreakdown.earned} <span className="text-base text-slate-500">/ {liveBreakdown.max}</span>
          </div>
        </div>

        <div className="sm:col-span-2 bg-white rounded-2xl border border-slate-200 p-5">
          <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5 mb-2">
            <Target className="w-4 h-4 text-emerald-600" />
            <span>CO-Wise Score Breakdown</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {liveBreakdown.coList.map((c) => (
              <span
                key={c.coCode}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
              >
                <span className="font-black text-slate-900">{c.coCode}:</span> {c.earned}/{c.max}M
              </span>
            ))}
          </div>
          {activeStudent?.marks && dbQuestions.length > 0 && (
            <div className="mt-2 text-xs font-semibold text-slate-600">
              Saved DB Marks for {activeStudent.rollNumber}:{' '}
              <span className="font-black text-slate-900">
                {dbQuestions.reduce(
                  (s, q) => s + (activeStudent.marks?.[q.id]?.marksObtained ?? 0),
                  0
                )}{' '}
                / {dbQuestions.reduce((s, q) => s + q.maxMarks, 0)}M
              </span>
            </div>
          )}
          {syncResult && (
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-bold text-emerald-700">
              <span>
                ✓ Saved to Prisma DB &amp; recalculated AttainmentRun ({syncResult.totalScored}/{syncResult.totalMax}M)
              </span>
              <a
                href={`/student-marks?offeringId=${selectedOfferingId}&assessmentId=${selectedAssessmentId}`}
                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
              >
                View in Student Marks →
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Verification Table & Annotated Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 text-xs font-black text-slate-800 uppercase">
            Question-by-Question Verification
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-2.5 px-4">Q#</th>
                  <th className="py-2.5 px-4">CO</th>
                  <th className="py-2.5 px-4">Key</th>
                  <th className="py-2.5 px-4">Detected</th>
                  <th className="py-2.5 px-4">Override</th>
                  <th className="py-2.5 px-4 text-right">Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {questions.map((q, idx) => {
                  const sel = detectedAnswers[q.id] ?? null;
                  const key = (masterAnswerKey?.[idx] || q.correctOption || 'A').toUpperCase();
                  const isCorrect = sel !== null && sel === key;
                  return (
                    <tr key={q.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-4 font-black text-slate-900">{q.questionNumber}</td>
                      <td className="py-2.5 px-4 font-bold text-[#233876]">{q.coCode}</td>
                      <td className="py-2.5 px-4 font-black text-slate-700">{key}</td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-md font-black ${
                            sel === null
                              ? 'bg-amber-50 text-amber-800'
                              : isCorrect
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {sel ?? 'Blank'}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 space-x-1">
                        {OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setDetectedAnswers((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                              sel === opt
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setDetectedAnswers((prev) => ({ ...prev, [q.id]: null }))
                          }
                          className="px-2 py-0.5 rounded text-[11px] font-bold border bg-white text-slate-500 border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          Clear
                        </button>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-black text-slate-900">
                        {isCorrect ? q.maxMarks : 0} / {q.maxMarks}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="text-xs font-black text-slate-800 uppercase">
            Annotated OMR Scan Preview
          </div>
          {previewDataUrl ? (
            <img
              src={previewDataUrl}
              alt="Annotated OMR Scan"
              className="w-full rounded-xl border border-slate-200"
            />
          ) : (
            <div className="h-80 rounded-xl border-2 border-dashed border-slate-200 flex items-center justify-center text-xs font-medium text-slate-400 text-center p-6">
              Click &quot;Generate Sample Filled OMR (PNG)&quot;, then upload it via &quot;Upload &amp; Scan OMR Sheet&quot; to see green/red bubble detection.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
