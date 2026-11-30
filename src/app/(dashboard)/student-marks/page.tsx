'use client';

import React, { useState, useEffect, useMemo, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  PenTool,
  Save,
  CheckCircle2,
  AlertCircle,
  X,
  BookOpen,
  Award,
  Users,
  TrendingUp,
  Percent,
  ArrowRight,
  ShieldAlert,
  UserCheck,
  UserX,
  Download,
  Upload,
  Lock,
  Unlock,
  Sparkles,
  ClipboardList,
  FileSpreadsheet,
} from 'lucide-react';
import Link from 'next/link';

interface OfferingOption {
  id: string;
  course: {
    id: string;
    code: string;
    name: string;
    semester: number;
  };
  academicYear: string;
  section: string;
  faculty?: {
    id: string;
    fullName: string;
    email: string;
  };
  assessments: {
    id: string;
    code: string;
    name: string;
    maxMarks: number;
    type: string;
    status: string;
    weightage: number;
  }[];
}

interface QuestionDef {
  id: string;
  questionNumber: string;
  maxMarks: number;
  courseOutcome: {
    id: string;
    code: string;
    bloomLevel: string;
  };
}

interface StudentItem {
  id: string;
  rollNumber: string;
  registerNumber: string;
  fullName: string;
  email?: string;
}

interface MarkCell {
  marksObtained: number;
  status: string; // PRESENT, ABSENT, EXEMPT
}

function StudentMarksContent() {
  const searchParams = useSearchParams();
  const queryOfferingId = searchParams.get('offeringId');
  const queryAssessmentId = searchParams.get('assessmentId');

  const [userRole, setUserRole] = useState<string>('FACULTY');
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(queryOfferingId || '');
  const [selectedAssessmentId, setSelectedAssessmentId] = useState<string>(queryAssessmentId || '');

  // Ledger Data
  const [assessmentInfo, setAssessmentInfo] = useState<any>(null);
  const [questions, setQuestions] = useState<QuestionDef[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [marksGrid, setMarksGrid] = useState<Record<string, Record<string, MarkCell>>>({});
  const [isLocked, setIsLocked] = useState(false);

  // Loading & Action states
  const [isLoading, setIsLoading] = useState(true);
  const [isLedgerLoading, setIsLedgerLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [validationError, setValidationError] = useState('');

  // CSV Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importSummary, setImportSummary] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSession();
    loadOfferings();
  }, []);

  useEffect(() => {
    if (selectedOfferingId && selectedAssessmentId) {
      loadLedger(selectedOfferingId, selectedAssessmentId);
    }
  }, [selectedOfferingId, selectedAssessmentId]);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUserRole(data.user.role || 'FACULTY');
        }
      }
    } catch {
      // fallback
    }
  };

  const loadOfferings = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/marks');
      const data = await res.json();

      if (res.ok && data.offerings?.length > 0) {
        setOfferings(data.offerings);

        let initialOff = data.offerings[0];
        if (selectedOfferingId) {
          const match = data.offerings.find((o: any) => o.id === selectedOfferingId);
          if (match) initialOff = match;
        } else {
          setSelectedOfferingId(initialOff.id);
        }

        if (initialOff.assessments?.length > 0) {
          if (selectedAssessmentId) {
            const hasAss = initialOff.assessments.some((a: any) => a.id === selectedAssessmentId);
            if (!hasAss) {
              setSelectedAssessmentId(initialOff.assessments[0].id);
            }
          } else {
            setSelectedAssessmentId(initialOff.assessments[0].id);
          }
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load course offerings');
    } finally {
      setIsLoading(false);
    }
  };

  const loadLedger = async (offeringId: string, assessmentId: string) => {
    try {
      setIsLedgerLoading(true);
      setHasUnsavedChanges(false);
      setValidationError('');

      const res = await fetch(`/api/marks?offeringId=${offeringId}&assessmentId=${assessmentId}`);
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to load ledger data');
        return;
      }

      setAssessmentInfo(data.assessment);
      setQuestions(data.questions || []);
      setStudents(data.students || []);
      setMarksGrid(data.marksMap || {});
      setIsLocked(data.isLocked || false);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error loading marks ledger');
    } finally {
      setIsLedgerLoading(false);
    }
  };

  const handleOfferingChange = (offId: string) => {
    setSelectedOfferingId(offId);
    const chosen = offerings.find((o) => o.id === offId);
    if (chosen && chosen.assessments?.length > 0) {
      setSelectedAssessmentId(chosen.assessments[0].id);
    } else {
      setSelectedAssessmentId('');
    }
  };

  const isReadOnly = userRole === 'AUDITOR' || userRole === 'ACCREDITATION_COORDINATOR';
  const canEditLedger = !isReadOnly && !isLocked;
  const isHODorAdmin = userRole === 'HOD' || userRole === 'SUPER_ADMIN';

  const handleMarkChange = (studentId: string, questionId: string, valStr: string, maxMarks: number) => {
    if (!canEditLedger) return;
    setValidationError('');
    const val = parseFloat(valStr) || 0;

    if (val < 0) return;
    if (val > maxMarks) {
      setValidationError(`Entered mark (${val}) exceeds question ceiling (${maxMarks})!`);
    }

    setMarksGrid((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        [questionId]: {
          ...prev[studentId]?.[questionId],
          marksObtained: val,
          status: 'PRESENT',
        },
      },
    }));
    setHasUnsavedChanges(true);
  };

  const toggleStudentAttendance = (studentId: string) => {
    if (!canEditLedger) return;
    setMarksGrid((prev) => {
      const studentCells = prev[studentId] || {};
      const firstQ = Object.keys(studentCells)[0];
      const currentStatus = studentCells[firstQ]?.status || 'PRESENT';
      const newStatus = currentStatus === 'PRESENT' ? 'ABSENT' : 'PRESENT';

      const updatedStudentCells: Record<string, MarkCell> = {};
      Object.keys(studentCells).forEach((qId) => {
        updatedStudentCells[qId] = {
          marksObtained: newStatus === 'ABSENT' ? 0 : studentCells[qId].marksObtained,
          status: newStatus,
        };
      });

      setHasUnsavedChanges(true);
      return {
        ...prev,
        [studentId]: updatedStudentCells,
      };
    });
  };

  // Save full marks ledger
  const handleSaveLedger = async () => {
    if (!canEditLedger) return;
    try {
      setIsSaving(true);
      setValidationError('');

      const marksPayload: any[] = [];
      Object.keys(marksGrid).forEach((studentId) => {
        Object.keys(marksGrid[studentId]).forEach((questionId) => {
          const cell = marksGrid[studentId][questionId];
          marksPayload.push({
            studentId,
            questionId,
            marksObtained: cell.marksObtained,
            status: cell.status,
          });
        });
      });

      const res = await fetch('/api/marks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId: selectedOfferingId,
          assessmentId: selectedAssessmentId,
          marks: marksPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to save marks');
        return;
      }

      setSuccessMsg(`Marks ledger saved successfully for ${students.length} students!`);
      setHasUnsavedChanges(false);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while saving marks ledger');
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle Lock
  const handleToggleLock = async () => {
    if (!isHODorAdmin || !selectedAssessmentId) return;
    const action = isLocked ? 'UNLOCK' : 'LOCK';

    try {
      setIsLocking(true);
      const res = await fetch('/api/assessments/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentId: selectedAssessmentId,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Failed to ${action.toLowerCase()} assessment`);
        return;
      }

      setIsLocked(data.isLocked);
      setSuccessMsg(data.message);
      loadLedger(selectedOfferingId, selectedAssessmentId);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error updating lock status');
    } finally {
      setIsLocking(false);
    }
  };

  // Class Analytics Calculations
  const classAnalytics = useMemo(() => {
    let totalScoreSum = 0;
    let evaluatedStudentsCount = 0;
    let highestScore = 0;
    let lowestScore = assessmentInfo?.maxMarks || 30;
    let presentCount = 0;
    let absentCount = 0;
    let passCount = 0;

    const maxMarks = assessmentInfo?.maxMarks || 30;

    students.forEach((s) => {
      let studentTotal = 0;
      let isPresent = true;

      questions.forEach((q) => {
        const markCell = marksGrid[s.id]?.[q.id];
        if (markCell) {
          if (markCell.status === 'ABSENT') {
            isPresent = false;
          } else {
            studentTotal += markCell.marksObtained;
          }
        }
      });

      if (isPresent) {
        presentCount++;
        totalScoreSum += studentTotal;
        evaluatedStudentsCount++;
        if (studentTotal > highestScore) highestScore = studentTotal;
        if (studentTotal < lowestScore) lowestScore = studentTotal;
        if (studentTotal >= maxMarks * 0.5) passCount++;
      } else {
        absentCount++;
      }
    });

    const averageScore =
      evaluatedStudentsCount > 0 ? parseFloat((totalScoreSum / evaluatedStudentsCount).toFixed(2)) : 0;
    const passPercentage =
      evaluatedStudentsCount > 0 ? Math.round((passCount / evaluatedStudentsCount) * 100) : 0;
    const attainmentPercentage =
      maxMarks > 0 ? Math.round((averageScore / maxMarks) * 100) : 0;

    return {
      totalStudents: students.length,
      presentCount,
      absentCount,
      averageScore,
      highestScore,
      lowestScore: evaluatedStudentsCount > 0 ? lowestScore : 0,
      passCount,
      passPercentage,
      attainmentPercentage,
    };
  }, [students, questions, marksGrid, assessmentInfo]);

  // CSV Template Export
  const downloadCsvTemplate = () => {
    if (!assessmentInfo || students.length === 0) return;
    const headers = [
      'Roll Number',
      'Register Number',
      'Student Name',
      'Status (PRESENT/ABSENT)',
      ...questions.map((q) => `${q.questionNumber} (Max: ${q.maxMarks})`),
    ];

    const rows = students.map((s) => {
      const studentCells = marksGrid[s.id] || {};
      const status = studentCells[questions[0]?.id]?.status || 'PRESENT';
      return [
        s.rollNumber,
        s.registerNumber,
        `"${s.fullName}"`,
        status,
        ...questions.map((q) => studentCells[q.id]?.marksObtained ?? 0),
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(',')), ].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Marks_${assessmentInfo.code}_${assessmentInfo.courseOffering.course.code}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // CSV Import Parser
  const handleProcessCsvImport = () => {
    if (!csvText.trim()) return;
    try {
      const lines = csvText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        setImportSummary('Error: CSV file must contain a header line and at least one student row.');
        return;
      }

      const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
      const rollIdx = headers.findIndex((h) => h.toLowerCase().includes('roll'));
      const statusIdx = headers.findIndex((h) => h.toLowerCase().includes('status'));

      if (rollIdx === -1) {
        setImportSummary('Error: Missing "Roll Number" column in CSV header.');
        return;
      }

      // Map question headers
      const questionCols: Array<{ index: number; question: QuestionDef }> = [];
      headers.forEach((h, idx) => {
        questions.forEach((q) => {
          if (h.toUpperCase().startsWith(q.questionNumber.toUpperCase())) {
            questionCols.push({ index: idx, question: q });
          }
        });
      });

      let updatedCount = 0;
      const newGrid = { ...marksGrid };

      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',').map((p) => p.trim().replace(/^"|"$/g, ''));
        const roll = parts[rollIdx];
        const student = students.find((s) => s.rollNumber.trim().toUpperCase() === roll.toUpperCase());

        if (student) {
          const isAbsent = statusIdx !== -1 && parts[statusIdx]?.toUpperCase() === 'ABSENT';
          const studentCells = { ...(newGrid[student.id] || {}) };

          questionCols.forEach(({ index, question }) => {
            const rawVal = parseFloat(parts[index]) || 0;
            const capped = Math.min(Math.max(rawVal, 0), question.maxMarks);
            studentCells[question.id] = {
              marksObtained: isAbsent ? 0 : capped,
              status: isAbsent ? 'ABSENT' : 'PRESENT',
            };
          });

          newGrid[student.id] = studentCells;
          updatedCount++;
        }
      }

      setMarksGrid(newGrid);
      setHasUnsavedChanges(true);
      setImportSummary(`Successfully parsed marks for ${updatedCount} students. Review and click "Save Marks Ledger" to finalize.`);
      setTimeout(() => {
        setIsImportModalOpen(false);
        setImportSummary('');
        setCsvText('');
      }, 2500);
    } catch (err: any) {
      setImportSummary(`Parsing error: ${err.message || 'Invalid CSV format'}`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setCsvText(text || '');
      };
      reader.readAsText(file);
    }
  };

  const activeOffering = offerings.find((o) => o.id === selectedOfferingId);

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="bg-[#F1F5F9] border border-[#233876]/20 text-[#233876] px-4 py-3 rounded-2xl flex items-center justify-between text-sm shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5 text-[#233876] shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-[#233876]/70 hover:text-[#233876]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-2xl flex items-center justify-between text-sm shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {validationError && (
        <div className="bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 rounded-2xl flex items-center justify-between text-sm shadow-xs animate-pulse">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />
            <span>{validationError}</span>
          </div>
          <button onClick={() => setValidationError('')} className="text-amber-800 hover:text-amber-950">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F1F5F9] border border-[#233876]/20 flex items-center justify-center text-[#233876] shadow-xs">
            <PenTool className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#233876] tracking-tight">
                Student Marks Ledger
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                LPU Punjab
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              Question-wise mark entry, batch CSV imports, and Continuous Evaluation audit trail
            </p>
          </div>
        </div>

        {/* Global Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isLocked && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              Marks Formally Locked
            </span>
          )}

          {hasUnsavedChanges && !isLocked && (
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#F15A24]/20 text-[#C04113] border border-[#F15A24]/40 animate-pulse">
              ● Unsaved Marks
            </span>
          )}

          {/* Save Ledger Button */}
          {canEditLedger && (
            <button
              onClick={handleSaveLedger}
              disabled={isSaving || students.length === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#F15A24]" />
              {isSaving ? 'Saving Ledger...' : 'Save Marks Ledger'}
            </button>
          )}

          {/* HOD Lock / Unlock Button */}
          {isHODorAdmin && (
            <button
              onClick={handleToggleLock}
              disabled={isLocking || students.length === 0}
              className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                isLocked
                  ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                  : 'bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border-[#233876]/20'
              }`}
            >
              {isLocked ? <Unlock className="w-3.5 h-3.5 text-slate-600" /> : <Lock className="w-3.5 h-3.5 text-[#233876]" />}
              {isLocked ? 'Unlock for Revision' : 'Approve & Lock Marks'}
            </button>
          )}
        </div>
      </div>

      {/* Selectors Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Offering */}
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              Offering:
            </span>
            <select
              value={selectedOfferingId}
              onChange={(e) => handleOfferingChange(e.target.value)}
              className="w-full sm:w-80 px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
            >
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.course.code} - {o.course.name} (AY {o.academicYear}, Sec {o.section})
                </option>
              ))}
            </select>
          </div>

          {/* Assessment Component */}
          {activeOffering && activeOffering.assessments?.length > 0 && (
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                Exam:
              </span>
              <select
                value={selectedAssessmentId}
                onChange={(e) => setSelectedAssessmentId(e.target.value)}
                className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
              >
                {activeOffering.assessments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} - {a.name} ({a.maxMarks} Marks)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* CSV Batch Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={downloadCsvTemplate}
            disabled={!assessmentInfo || students.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/20 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
            title="Download pre-populated CSV template with students and questions"
          >
            <Download className="w-3.5 h-3.5" />
            Template (CSV)
          </button>

          {canEditLedger && (
            <button
              onClick={() => {
                setImportSummary('');
                setIsImportModalOpen(true);
              }}
              disabled={students.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
              title="Upload batch marks from CSV"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500" />
              Import CSV
            </button>
          )}
        </div>
      </div>

      {/* Class Performance KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {/* Cohort Size */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-[#F1F5F9] text-[#233876] rounded-xl border border-[#233876]/15">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">Cohort</span>
            <span className="text-base font-black text-[#233876]">
              {classAnalytics.presentCount} <span className="text-xs font-semibold text-slate-400">/ {classAnalytics.totalStudents} Present</span>
            </span>
          </div>
        </div>

        {/* Class Average */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">Class Average</span>
            <span className="text-base font-black text-emerald-900">
              {classAnalytics.averageScore} <span className="text-xs font-semibold text-slate-500">/ {assessmentInfo?.maxMarks || 30}</span>
            </span>
          </div>
        </div>

        {/* Attainment % */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-[#F15A24]/15 text-[#C04113] rounded-xl border border-[#F15A24]/30">
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">Attainment Rate</span>
            <span className="text-base font-black text-[#C04113]">
              {classAnalytics.attainmentPercentage}% <span className="text-xs font-semibold text-slate-500">Benchmark</span>
            </span>
          </div>
        </div>

        {/* Range */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
          <div className="p-2.5 bg-purple-50 text-purple-700 rounded-xl border border-purple-200">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">Score Range</span>
            <span className="text-base font-black text-purple-900">
              {classAnalytics.highestScore} <span className="text-xs font-semibold text-slate-400">(Low: {classAnalytics.lowestScore})</span>
            </span>
          </div>
        </div>
      </div>

      {/* Marks Ledger Table */}
      {isLedgerLoading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Loading student marks ledger...</p>
        </div>
      ) : students.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Enrolled Students</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            This course offering does not have any students enrolled yet.
          </p>
        </div>
      ) : questions.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Question Items in Assessment</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            Please define the question blueprint before recording student scores.
          </p>
          <Link
            href="/assessments"
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] text-white rounded-xl text-xs font-bold hover:bg-[#1A2B5C] transition-all"
          >
            Go to Assessments Blueprint
            <ArrowRight className="w-4 h-4 text-[#F15A24]" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#233876] text-white font-bold">
                  <th className="px-4 py-3.5 w-12 text-center sticky left-0 bg-[#233876] z-10 border-r border-[#233876]/30">
                    #
                  </th>
                  <th className="px-4 py-3.5 w-28 sticky left-12 bg-[#233876] z-10 border-r border-[#233876]/30">
                    Roll Number
                  </th>
                  <th className="px-4 py-3.5 w-44 sticky left-40 bg-[#233876] z-10 border-r border-[#233876]/30">
                    Student Name
                  </th>
                  <th className="px-3 py-3.5 w-24 text-center border-r border-[#233876]/30">
                    Attendance
                  </th>
                  {questions.map((q) => (
                    <th
                      key={q.id}
                      className="px-3 py-3.5 text-center w-24 border-r border-[#233876]/30"
                      title={`${q.questionNumber}: Max ${q.maxMarks} Marks &bull; ${q.courseOutcome?.code}`}
                    >
                      <div className="font-mono font-black text-slate-100">{q.questionNumber}</div>
                      <div className="text-xs font-semibold text-[#F15A24] font-semibold">
                        {q.maxMarks}M &bull; {q.courseOutcome?.code}
                      </div>
                    </th>
                  ))}
                  <th className="px-4 py-3.5 w-24 text-center border-r border-[#233876]/30">
                    Total ({assessmentInfo?.maxMarks || 30})
                  </th>
                  <th className="px-4 py-3.5 w-24 text-center">
                    Percentage
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student, idx) => {
                  const studentCells = marksGrid[student.id] || {};
                  let totalMarks = 0;
                  let isAbsent = false;

                  questions.forEach((q) => {
                    const c = studentCells[q.id];
                    if (c?.status === 'ABSENT') {
                      isAbsent = true;
                    } else if (c?.marksObtained) {
                      totalMarks += c.marksObtained;
                    }
                  });

                  const maxPossible = assessmentInfo?.maxMarks || 30;
                  const pct = maxPossible > 0 ? Math.round((totalMarks / maxPossible) * 100) : 0;
                  const isPassed = !isAbsent && totalMarks >= maxPossible * 0.5;

                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-[#F1F5F9]/10 transition-colors ${
                        isAbsent ? 'bg-red-50/40 opacity-70' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-center text-slate-400 font-mono font-medium sticky left-0 bg-white z-10 border-r border-slate-100">
                        {idx + 1}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#233876] sticky left-12 bg-white z-10 border-r border-slate-100">
                        {student.rollNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 sticky left-40 bg-white z-10 border-r border-slate-100 truncate max-w-xs">
                        {student.fullName}
                      </td>

                      {/* Attendance Toggle */}
                      <td className="px-3 py-3 text-center border-r border-slate-100">
                        <button
                          type="button"
                          onClick={() => toggleStudentAttendance(student.id)}
                          disabled={!canEditLedger}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold font-bold inline-flex items-center gap-1 transition-all ${
                            isAbsent
                              ? 'bg-red-100 text-red-800 hover:bg-red-200'
                              : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                          } ${canEditLedger ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          {isAbsent ? <UserX className="w-3 h-3" /> : <UserCheck className="w-3 h-3" />}
                          {isAbsent ? 'Absent' : 'Present'}
                        </button>
                      </td>

                      {/* Question Marks Inputs */}
                      {questions.map((q) => {
                        const cell = studentCells[q.id] || { marksObtained: 0, status: 'PRESENT' };
                        const isOverCeiling = cell.marksObtained > q.maxMarks;

                        return (
                          <td key={q.id} className="p-1 text-center border-r border-slate-100">
                            <input
                              type="number"
                              step="0.5"
                              min="0"
                              max={q.maxMarks}
                              disabled={!canEditLedger || isAbsent}
                              value={isAbsent ? '' : cell.marksObtained}
                              onChange={(e) =>
                                handleMarkChange(student.id, q.id, e.target.value, q.maxMarks)
                              }
                              className={`w-16 px-2 py-1.5 text-center font-mono font-bold text-xs rounded-lg border transition-all ${
                                isOverCeiling
                                  ? 'border-red-500 bg-red-50 text-red-900 ring-2 ring-red-400'
                                  : isAbsent
                                  ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : 'border-slate-200 bg-[#F8FAFC] text-slate-900 focus:bg-white focus:border-[#233876] focus:ring-2 focus:ring-[#233876]/20'
                              }`}
                            />
                          </td>
                        );
                      })}

                      {/* Total Marks */}
                      <td className="px-4 py-3 text-center font-mono font-black text-sm text-[#233876] border-r border-slate-100 bg-[#F8FAFC]/40">
                        {isAbsent ? '0.0' : totalMarks.toFixed(1)}
                      </td>

                      {/* Percentage & Badge */}
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-lg text-xs font-mono font-bold ${
                            isAbsent
                              ? 'bg-red-100 text-red-800'
                              : isPassed
                              ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/15'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {isAbsent ? 'AB' : `${pct}%`}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#233876] text-base">Import Marks from CSV</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Auto-populate question scores for {assessmentInfo?.code}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {importSummary && (
              <div
                className={`mt-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
                  importSummary.startsWith('Error') || importSummary.startsWith('Parsing')
                    ? 'bg-red-50 text-red-800 border border-red-200'
                    : 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 font-bold'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{importSummary}</span>
              </div>
            )}

            <div className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-[#233876] mb-1">Upload CSV File:</label>
                <input
                  type="file"
                  accept=".csv"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#F1F5F9] file:text-[#233876] hover:file:bg-[#d8ece2] cursor-pointer"
                />
              </div>

              <div>
                <label className="block font-bold text-[#233876] mb-1">Or Paste CSV Data Directly:</label>
                <textarea
                  rows={6}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={`Roll Number,Status,${questions.map((q) => q.questionNumber).join(',')}\n22CSE001,PRESENT,${questions.map(() => '4.5').join(',')}`}
                  className="w-full p-3 font-mono text-xs font-semibold border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleProcessCsvImport}
                  disabled={!csvText.trim()}
                  className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Parse &amp; Populate Ledger
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentMarksPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-bold text-[#64748B]">Loading Student Marks Ledger...</p>
        </div>
      }
    >
      <StudentMarksContent />
    </Suspense>
  );
}
