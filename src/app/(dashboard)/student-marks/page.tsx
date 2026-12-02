'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  PenTool,
  Save,
  CheckCircle2,
  AlertCircle,
  Users,
  TrendingUp,
  Target,
  Percent,
  Info,
  Download,
  Upload,
  Search,
  X,
  RefreshCw,
  ArrowRight,
  ClipboardList,
} from 'lucide-react';

interface OfferingOption {
  id: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  academicYear: string;
  facultyName: string;
}

interface QuestionOption {
  id: string;
  questionNumber: string;
  text: string;
  maxMarks: number;
  coCode: string;
}

interface AssessmentOption {
  id: string;
  name: string;
  code: string;
  type: string;
  maxMarks: number;
  weightage: number;
  questions: QuestionOption[];
}

interface StudentMarkValue {
  marksObtained: number | null;
  isAbsent: boolean;
}

interface StudentRow {
  studentId: string;
  rollNumber: string;
  fullName: string;
  email: string;
  marks: Record<string, StudentMarkValue>;
}

function getLpuBadgeStyle(type: string): string {
  const t = (type || '').toUpperCase();
  if (t === 'CA-1') return 'bg-blue-50 text-[#233876] border-blue-200';
  if (t === 'CA-2') return 'bg-indigo-50 text-indigo-700 border-indigo-200';
  if (t === 'CA-3') return 'bg-sky-50 text-sky-700 border-sky-200';
  if (t === 'MTE') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (t === 'ETE') return 'bg-orange-50 text-[#F15A24] border-orange-200';
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function StudentMarksContent() {
  const searchParams = useSearchParams();
  const initialOfferingId = searchParams.get('offeringId') || '';
  const initialAssessmentId = searchParams.get('assessmentId') || '';

  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(initialOfferingId);
  const [assessments, setAssessments] = useState<AssessmentOption[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(initialAssessmentId);
  const [students, setStudents] = useState<StudentRow[]>([]);

  // Local editable state: marksGrid[studentId][questionId] = { marksObtained, isAbsent }
  const [marksGrid, setMarksGrid] = useState<Record<string, Record<string, StudentMarkValue>>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [hodOverride, setHodOverride] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  const loadLedger = async (offeringId?: string, assessmentId?: string) => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (offeringId) params.set('offeringId', offeringId);
      if (assessmentId) params.set('assessmentId', assessmentId);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const res = await fetch(`/api/student-marks${qs}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load student marks ledger.');

      setOfferings(data.offerings || []);
      if (data.selectedOfferingId) setSelectedOfferingId(data.selectedOfferingId);
      setAssessments(data.assessments || []);
      setSelectedAssessmentId(data.selectedAssessmentId || '');

      const loadedStudents: StudentRow[] = data.students || [];
      setStudents(loadedStudents);

      const initialGrid: Record<string, Record<string, StudentMarkValue>> = {};
      for (const st of loadedStudents) {
        initialGrid[st.studentId] = { ...st.marks };
      }
      setMarksGrid(initialGrid);
      setHasUnsavedChanges(false);
    } catch (err: any) {
      showToast('error', err?.message || 'Error loading student marks ledger');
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
    loadLedger(initialOfferingId || undefined, initialAssessmentId || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isReadOnlyHod = userRole === 'HOD' && !hodOverride;

  const handleOfferingChange = (nextOfferingId: string) => {
    setSelectedOfferingId(nextOfferingId);
    setSelectedAssessmentId('');
    loadLedger(nextOfferingId, undefined);
  };

  const handleAssessmentChange = (nextAssessmentId: string) => {
    setSelectedAssessmentId(nextAssessmentId);
    loadLedger(selectedOfferingId, nextAssessmentId);
  };

  const activeOffering = offerings.find((o) => o.id === selectedOfferingId) || null;
  const activeAssessment = assessments.find((a) => a.id === selectedAssessmentId) || null;
  const questions = activeAssessment?.questions || [];

  const handleMarkChange = (studentId: string, questionId: string, rawVal: string) => {
    const parsed = rawVal.trim() === '' ? null : Number(rawVal);
    setMarksGrid((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [questionId]: {
          marksObtained: parsed !== null && !isNaN(parsed) ? parsed : null,
          isAbsent: false,
        },
      },
    }));
    setHasUnsavedChanges(true);
  };

  const handleToggleAbsent = (studentId: string) => {
    if (questions.length === 0) return;
    setMarksGrid((prev) => {
      const currentRow = prev[studentId] || {};
      const currentlyAbsent = questions.every((q) => currentRow[q.id]?.isAbsent);
      const nextRow: Record<string, StudentMarkValue> = {};
      for (const q of questions) {
        nextRow[q.id] = currentlyAbsent
          ? { marksObtained: null, isAbsent: false }
          : { marksObtained: 0, isAbsent: true };
      }
      return {
        ...prev,
        [studentId]: nextRow,
      };
    });
    setHasUnsavedChanges(true);
  };

  // Live validation + KPI calculations
  const ledgerStats = useMemo(() => {
    const enrolledCount = students.length;
    const maxMarks = activeAssessment?.maxMarks || 0;
    let gradedStudentsCount = 0;
    let passCount = 0;
    let atRiskCount = 0;
    let pctSum = 0;
    let invalidCellCount = 0;

    for (const st of students) {
      const row = marksGrid[st.studentId] || {};
      let studentTotal = 0;
      let hasAny = false;
      let isAllAbsent = questions.length > 0;

      for (const q of questions) {
        const cell = row[q.id];
        if (!cell?.isAbsent) isAllAbsent = false;
        if (cell && (cell.isAbsent || cell.marksObtained !== null)) {
          hasAny = true;
          if (!cell.isAbsent && cell.marksObtained !== null) {
            if (cell.marksObtained < 0 || cell.marksObtained > q.maxMarks) {
              invalidCellCount += 1;
            }
            studentTotal += cell.marksObtained;
          }
        }
      }

      if (hasAny && maxMarks > 0) {
        gradedStudentsCount += 1;
        if (!isAllAbsent) {
          const pct = (studentTotal / maxMarks) * 100;
          pctSum += pct;
          if (pct >= 60) passCount += 1;
          else atRiskCount += 1;
        } else {
          atRiskCount += 1;
        }
      }
    }

    const entryProgressPct =
      enrolledCount > 0 ? Math.round((gradedStudentsCount / enrolledCount) * 100) : 0;
    const classAveragePercent =
      gradedStudentsCount > 0 ? Math.round((pctSum / gradedStudentsCount) * 10) / 10 : 0;

    return {
      enrolledCount,
      gradedStudentsCount,
      entryProgressPct,
      classAveragePercent,
      passCount,
      atRiskCount,
      invalidCellCount,
    };
  }, [students, marksGrid, questions, activeAssessment]);

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase();
    return students.filter(
      (s) =>
        s.rollNumber.toLowerCase().includes(q) || s.fullName.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const handleDownloadCsvTemplate = () => {
    if (!activeAssessment || students.length === 0) return;
    const headers = [
      'Roll Number',
      'Student Name',
      ...questions.map((q) => `${q.questionNumber} (${q.coCode} - ${q.maxMarks}M)`),
      'Absent (Y/N)',
    ];
    const rows = students.map((st) => {
      const row = marksGrid[st.studentId] || {};
      const isAbsent = questions.length > 0 && questions.every((q) => row[q.id]?.isAbsent);
      const qVals = questions.map((q) => {
        const val = row[q.id]?.marksObtained;
        return val !== null && val !== undefined ? String(val) : '';
      });
      return [st.rollNumber, `"${st.fullName.replace(/"/g, '""')}"`, ...qVals, isAbsent ? 'Y' : 'N'];
    });
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeOffering?.courseCode || 'COURSE'}_${activeAssessment.type}_Marks_Template.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        throw new Error('CSV file must include a header row and at least one student row.');
      }

      const rollLookup = new Map(
        students.map((s) => [s.rollNumber.trim().toUpperCase(), s.studentId])
      );

      let matchedRows = 0;
      const nextGrid = { ...marksGrid };

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const roll = (cols[0] || '').toUpperCase();
        const studentId = rollLookup.get(roll);
        if (!studentId) continue;

        const absentFlag = (cols[2 + questions.length] || '').toUpperCase() === 'Y';
        const rowObj: Record<string, StudentMarkValue> = {};

        questions.forEach((q, qIdx) => {
          if (absentFlag) {
            rowObj[q.id] = { marksObtained: 0, isAbsent: true };
          } else {
            const raw = cols[2 + qIdx];
            const parsed = raw !== undefined && raw !== '' ? Number(raw) : null;
            rowObj[q.id] = {
              marksObtained: parsed !== null && !isNaN(parsed) ? parsed : null,
              isAbsent: false,
            };
          }
        });

        nextGrid[studentId] = rowObj;
        matchedRows += 1;
      }

      setMarksGrid(nextGrid);
      setHasUnsavedChanges(true);
      showToast('success', `Imported marks for ${matchedRows} students. Review and save.`);
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to parse CSV file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSaveMarks = async () => {
    if (!selectedOfferingId || !selectedAssessmentId) return;
    if (ledgerStats.invalidCellCount > 0) {
      showToast('error', 'Fix out-of-range marks (highlighted in red) before saving.');
      return;
    }

    setIsSaving(true);
    try {
      const entries: Array<{
        studentId: string;
        questionId: string;
        marksObtained: number | null;
        isAbsent: boolean;
      }> = [];

      for (const st of students) {
        const row = marksGrid[st.studentId] || {};
        for (const q of questions) {
          const cell = row[q.id] || { marksObtained: null, isAbsent: false };
          entries.push({
            studentId: st.studentId,
            questionId: q.id,
            marksObtained: cell.marksObtained,
            isAbsent: cell.isAbsent,
          });
        }
      }

      const res = await fetch('/api/student-marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseOfferingId: selectedOfferingId,
          assessmentId: selectedAssessmentId,
          hodOverride: userRole === 'HOD' && hodOverride,
          entries,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to save student marks.');

      setHasUnsavedChanges(false);
      showToast(
        'success',
        `Saved ${data.savedCount} marks & recalculated CO1–CO5 attainment.`
      );
    } catch (err: any) {
      showToast('error', err?.message || 'Error saving student marks');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border animate-in fade-in slide-in-from-bottom-2 duration-150 ${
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

      {/* 1. Command Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#233876]/10 text-[#233876] flex items-center justify-center shrink-0">
              <PenTool className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Student Marks Ledger &amp; CO Engine
              </h1>
              <div className="text-xs font-medium text-slate-500 mt-0.5">
                {activeOffering
                  ? `${activeOffering.courseCode} (Sec ${activeOffering.section}) — ${activeOffering.courseTitle} • ${activeOffering.facultyName}`
                  : 'Select a course section and LPU assessment'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedOfferingId}
              onChange={(e) => handleOfferingChange(e.target.value)}
              disabled={isLoading || offerings.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none min-w-[230px] cursor-pointer"
            >
              {offerings.length === 0 ? (
                <option value="">No course sections</option>
              ) : (
                offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.courseCode} (Sec {o.section}) — {o.courseTitle}
                  </option>
                ))
              )}
            </select>

            <select
              value={selectedAssessmentId}
              onChange={(e) => handleAssessmentChange(e.target.value)}
              disabled={isLoading || assessments.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none min-w-[220px] cursor-pointer"
            >
              {assessments.length === 0 ? (
                <option value="">No assessments</option>
              ) : (
                assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.type} — {a.name} ({a.maxMarks}M)
                  </option>
                ))
              )}
            </select>

            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              disabled={!activeAssessment || students.length === 0}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download CSV Template</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleImportCsvFile}
              className="hidden"
            />
            {!isReadOnlyHod && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={!activeAssessment || students.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#F15A24] border border-orange-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveMarks}
                  disabled={isLoading || isSaving || !activeAssessment || students.length === 0}
                  className="px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSaving ? 'Saving...' : 'Save Marks & Recalculate COs'}</span>
                  {hasUnsavedChanges && !isSaving && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                      Unsaved
                    </span>
                  )}
                </button>
              </>
            )}

            {userRole === 'HOD' && (
              <button
                type="button"
                onClick={() => setHodOverride((prev) => !prev)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  hodOverride
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                }`}
              >
                {hodOverride ? 'Lock HOD Audit View' : 'Unlock HOD Override'}
              </button>
            )}
          </div>
        </div>

        {/* 1-Line Plain-English Guide Strip */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 flex items-center justify-between gap-2.5 text-xs font-medium text-slate-700">
          <div className="flex items-center gap-2.5">
            <Info className="w-4 h-4 text-[#233876] shrink-0" />
            <span>
              Enter question-wise student marks or upload a CSV sheet. Saving automatically recalculates CO1–CO5 and NBA PO attainment.
            </span>
          </div>
          {isReadOnlyHod && (
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-black whitespace-nowrap">
              HOD Audit View (Read-Only)
            </span>
          )}
        </div>
      </div>

      {/* 2. 4 Vital KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Enrolled Cohort
            </span>
            <span className="p-2 rounded-xl bg-blue-50 text-[#233876]">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {ledgerStats.enrolledCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Students in section</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-sky-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Marks Entry Progress
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <Percent className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {ledgerStats.entryProgressPct}%
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">
            {ledgerStats.gradedStudentsCount} of {ledgerStats.enrolledCount} graded
          </div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-[#F15A24] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Class Average
            </span>
            <span className="p-2 rounded-xl bg-orange-50 text-[#F15A24]">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {ledgerStats.classAveragePercent}%
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">
            Mean score in {activeAssessment?.type || 'exam'}
          </div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Meeting 60% Target
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Target className="w-4 h-4" />
            </span>
          </div>
          <div className="text-2xl font-black mt-2 flex items-baseline gap-2">
            <span className="text-emerald-700">{ledgerStats.passCount} Pass</span>
            <span className="text-slate-300">/</span>
            <span className="text-amber-700">{ledgerStats.atRiskCount} At-Risk</span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">LPU 60% CO benchmark</div>
        </div>
      </div>

      {/* 3. Interactive Marks Entry Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Filter & Active Exam Bar */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {activeAssessment && (
              <>
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-black border ${getLpuBadgeStyle(
                    activeAssessment.type
                  )}`}
                >
                  {activeAssessment.type}
                </span>
                <span className="text-xs font-black text-slate-900">
                  {activeAssessment.name}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700">
                  Max: {activeAssessment.maxMarks}M • {activeAssessment.weightage}% Weight
                </span>
              </>
            )}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Roll No or Name..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-12 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : !activeAssessment ? (
          <div className="py-16 px-6 text-center space-y-3">
            <ClipboardList className="w-9 h-9 text-slate-400 mx-auto" />
            <div className="text-sm font-black text-slate-900">
              No assessment blueprint found for {activeOffering?.courseCode || 'this section'}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Create an assessment blueprint (CA-1, MTE, ETE) before entering student marks.
            </div>
            <Link
              href={`/assessments?offeringId=${selectedOfferingId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition"
            >
              <span>Go to Assessments</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : students.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-2">
            <Users className="w-9 h-9 text-slate-400 mx-auto" />
            <div className="text-sm font-black text-slate-900">No students enrolled</div>
            <div className="text-xs font-medium text-slate-500">
              Enroll students into this course offering to begin entering marks.
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="sticky left-0 z-10 bg-slate-50 px-5 py-3.5 min-w-[230px] border-r border-slate-200">
                    Student (Reg No • Name)
                  </th>
                  {questions.map((q) => (
                    <th
                      key={q.id}
                      title={q.text || `${q.questionNumber} (${q.coCode})`}
                      className="px-3 py-3.5 text-center min-w-[105px]"
                    >
                      <div className="text-slate-900 font-black">
                        {q.questionNumber} ({q.coCode} • {q.maxMarks}M)
                      </div>
                    </th>
                  ))}
                  <th className="px-3 py-3.5 text-center min-w-[70px]">Absent</th>
                  <th className="px-4 py-3.5 text-right min-w-[105px] border-l border-slate-200">
                    Total / {activeAssessment.maxMarks}
                  </th>
                  <th className="px-5 py-3.5 text-right min-w-[125px]">60% Pass</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => {
                  const row = marksGrid[st.studentId] || {};
                  const isAbsent =
                    questions.length > 0 && questions.every((q) => row[q.id]?.isAbsent);
                  let rowTotal = 0;
                  let hasAnyMark = false;
                  for (const q of questions) {
                    const cell = row[q.id];
                    if (cell && (cell.isAbsent || cell.marksObtained !== null)) {
                      hasAnyMark = true;
                      if (!cell.isAbsent && cell.marksObtained !== null) {
                        rowTotal += cell.marksObtained;
                      }
                    }
                  }
                  const rowPct =
                    activeAssessment.maxMarks > 0
                      ? (rowTotal / activeAssessment.maxMarks) * 100
                      : 0;

                  return (
                    <tr key={st.studentId} className="hover:bg-slate-50/60 transition">
                      <td className="sticky left-0 z-10 bg-white px-5 py-3 border-r border-slate-200">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-xs font-black text-[#233876] font-mono">
                            {st.rollNumber}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate max-w-[140px]">
                            {st.fullName}
                          </span>
                        </div>
                      </td>

                      {questions.map((q) => {
                        const cell = row[q.id] || { marksObtained: null, isAbsent: false };
                        const isInvalid =
                          !cell.isAbsent &&
                          cell.marksObtained !== null &&
                          (cell.marksObtained < 0 || cell.marksObtained > q.maxMarks);

                        return (
                          <td key={q.id} className="px-2 py-2.5 text-center">
                            <input
                              type="number"
                              min="0"
                              max={q.maxMarks}
                              step="0.5"
                              disabled={cell.isAbsent || isReadOnlyHod}
                              value={
                                cell.isAbsent
                                  ? ''
                                  : cell.marksObtained !== null && cell.marksObtained !== undefined
                                    ? cell.marksObtained
                                    : ''
                              }
                              onChange={(e) =>
                                handleMarkChange(st.studentId, q.id, e.target.value)
                              }
                              placeholder={cell.isAbsent ? 'AB' : '—'}
                              className={`w-20 px-2.5 py-1.5 rounded-xl border text-center text-xs font-black font-mono focus:outline-none transition ${
                                cell.isAbsent
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                                  : isInvalid
                                    ? 'bg-rose-50 border-rose-500 text-rose-700 ring-2 ring-rose-200'
                                    : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white focus:border-[#233876]'
                              }`}
                            />
                          </td>
                        );
                      })}

                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          disabled={isReadOnlyHod}
                          onClick={() => handleToggleAbsent(st.studentId)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-black border transition ${
                            isReadOnlyHod ? 'cursor-not-allowed opacity-60 ' : 'cursor-pointer '
                          }${
                            isAbsent
                              ? 'bg-slate-800 text-white border-slate-800'
                              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          AB
                        </button>
                      </td>

                      <td className="px-4 py-3 text-right border-l border-slate-200">
                        <span className="text-xs font-black text-slate-900 font-mono">
                          {isAbsent ? 'AB' : hasAnyMark ? `${rowTotal} / ${activeAssessment.maxMarks}` : '—'}
                        </span>
                      </td>

                      <td className="px-5 py-3 text-right">
                        {isAbsent ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-slate-100 text-slate-600 border border-slate-200">
                            ABSENT
                          </span>
                        ) : !hasAnyMark ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-slate-100 text-slate-500 border border-slate-200">
                            PENDING
                          </span>
                        ) : rowPct >= 60 ? (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-800 border border-emerald-200">
                            PASS
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-200">
                            AT-RISK &lt;60%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function StudentMarksPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-slate-500">
          Loading Student Marks Ledger...
        </div>
      }
    >
      <StudentMarksContent />
    </Suspense>
  );
}
