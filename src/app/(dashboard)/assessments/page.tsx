'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ClipboardList,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Target,
  Layers,
  Award,
  TrendingUp,
  Info,
  Trash2,
  ArrowRight,
  Calendar,
} from 'lucide-react';

interface OfferingOption {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  academicYear: string;
  facultyName: string;
  enrolledCount: number;
}

interface CourseOutcomeOption {
  id: string;
  code: string;
  description: string;
  bloomLevel: string;
}

interface AssessmentQuestionItem {
  id: string;
  questionNumber: string;
  text: string;
  maxMarks: number;
  courseOutcomeId: string;
  coCode: string;
  bloomLevel: string;
  correctOption?: string;
}

interface AssessmentItem {
  id: string;
  name: string;
  code: string;
  type: string;
  maxMarks: number;
  weightage: number;
  conductedDate: string | null;
  questions: AssessmentQuestionItem[];
  marksCompletionPercent: number;
  hasMarks?: boolean;
}

interface CoDistributionItem {
  coCode: string;
  totalMarks: number;
  questionCount: number;
}

interface DraftQuestionRow {
  questionNumber: string;
  text: string;
  maxMarks: string;
  courseOutcomeId: string;
  bloomLevel: string;
}

function formatAssessmentTypeBadge(type: string): { label: string; style: string } {
  const t = (type || '').toUpperCase().replace(/-/g, '');
  if (t === 'CA1' || t === 'IA1') {
    return { label: 'CA-1', style: 'bg-blue-50 text-[#233876] border-blue-200' };
  }
  if (t === 'CA2' || t === 'IA2') {
    return { label: 'CA-2', style: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  }
  if (t === 'CA3' || t === 'CAS') {
    return { label: 'CA-3', style: 'bg-sky-50 text-sky-700 border-sky-200' };
  }
  if (t === 'MTE') {
    return { label: 'MTE', style: 'bg-amber-50 text-amber-800 border-amber-200' };
  }
  if (t === 'ETE' || t === 'SEE') {
    return { label: 'ETE', style: 'bg-orange-50 text-[#F15A24] border-orange-200' };
  }
  return { label: t || 'CA-1', style: 'bg-slate-100 text-slate-700 border-slate-200' };
}

function AssessmentsContent() {
  const searchParams = useSearchParams();
  const initialOfferingId = searchParams.get('offeringId') || '';

  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(initialOfferingId);
  const [courseOutcomes, setCourseOutcomes] = useState<CourseOutcomeOption[]>([]);
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [coDistribution, setCoDistribution] = useState<CoDistributionItem[]>([]);
  const [userRole, setUserRole] = useState<string>('');

  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create Assessment Blueprint Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formType, setFormType] = useState<'CA1' | 'CA2' | 'CA3' | 'MTE' | 'ETE'>('CA1');
  const [formName, setFormName] = useState('Continuous Assessment 1 (CA-1)');
  const [formWeightage, setFormWeightage] = useState('10');
  const [formDate, setFormDate] = useState('');
  const [formQuestions, setFormQuestions] = useState<DraftQuestionRow[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [formError, setFormError] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAssessments = async (offeringId?: string) => {
    try {
      setIsLoading(true);
      const query = offeringId ? `?offeringId=${encodeURIComponent(offeringId)}` : '';
      const res = await fetch(`/api/assessments${query}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load assessments.');

      setOfferings(data.offerings || []);
      if (data.selectedOfferingId) {
        setSelectedOfferingId(data.selectedOfferingId);
      }
      setCourseOutcomes(data.courseOutcomes || []);
      setAssessments(data.assessments || []);
      setCoDistribution(data.coDistribution || []);
    } catch (err: any) {
      showToast('error', err?.message || 'Error loading assessment blueprints');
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
    loadAssessments(initialOfferingId || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isHodReadOnly = userRole === 'HOD';

  const handleOfferingChange = (nextOfferingId: string) => {
    setSelectedOfferingId(nextOfferingId);
    loadAssessments(nextOfferingId);
  };

  const activeOffering = offerings.find((o) => o.id === selectedOfferingId) || null;

  // 4 Vital KPI metrics + total weightage
  const kpis = useMemo(() => {
    const totalAssessments = assessments.length;
    const totalBlueprintMarks = assessments.reduce((sum, a) => sum + (a.maxMarks || 0), 0);
    const totalWeightage = assessments.reduce((sum, a) => sum + (a.weightage || 0), 0);
    const totalCos = courseOutcomes.length;
    const assessedCos = coDistribution.filter((d) => d.totalMarks > 0).length;
    const avgMarksEntry =
      totalAssessments > 0
        ? Math.round(
            assessments.reduce((sum, a) => sum + (a.marksCompletionPercent || 0), 0) /
              totalAssessments
          )
        : 0;
    return {
      totalAssessments,
      totalBlueprintMarks,
      totalWeightage,
      assessedCos,
      totalCos,
      avgMarksEntry,
    };
  }, [assessments, courseOutcomes, coDistribution]);

  const handleDeleteAssessment = async (assessment: AssessmentItem) => {
    if (!window.confirm(`Delete assessment "${assessment.name}"?`)) return;
    setDeletingId(assessment.id);
    try {
      const res = await fetch(`/api/assessments?id=${encodeURIComponent(assessment.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to delete assessment.');
      showToast('success', `Deleted "${assessment.name}".`);
      loadAssessments(selectedOfferingId);
    } catch (err: any) {
      showToast('error', err?.message || 'Error deleting assessment');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenCreateModal = () => {
    setFormError('');
    setFormType('CA1');
    setFormName('Continuous Assessment 1 (CA-1)');
    setFormWeightage('10');
    setFormDate('');

    const defaultCo = courseOutcomes[0];
    const secondCo = courseOutcomes[1] || defaultCo;
    setFormQuestions([
      {
        questionNumber: 'Q1',
        text: '',
        maxMarks: '10',
        courseOutcomeId: defaultCo?.id || '',
        bloomLevel: defaultCo?.bloomLevel || 'L2_UNDERSTAND',
      },
      {
        questionNumber: 'Q2',
        text: '',
        maxMarks: '10',
        courseOutcomeId: secondCo?.id || '',
        bloomLevel: secondCo?.bloomLevel || 'L3_APPLY',
      },
    ]);
    setIsModalOpen(true);
  };

  const handleTypeSelect = (nextType: 'CA1' | 'CA2' | 'CA3' | 'MTE' | 'ETE') => {
    setFormType(nextType);
    const titleMap: Record<'CA1' | 'CA2' | 'CA3' | 'MTE' | 'ETE', string> = {
      CA1: 'Continuous Assessment 1 (CA-1)',
      CA2: 'Continuous Assessment 2 (CA-2)',
      CA3: 'Continuous Assessment 3 (CA-3)',
      MTE: 'Mid-Term Exam (MTE)',
      ETE: 'End-Term Exam (ETE)',
    };
    const weightMap: Record<'CA1' | 'CA2' | 'CA3' | 'MTE' | 'ETE', string> = {
      CA1: '10',
      CA2: '10',
      CA3: '10',
      MTE: '20',
      ETE: '50',
    };
    setFormName(titleMap[nextType]);
    setFormWeightage(weightMap[nextType]);
  };

  const handleAddQuestionRow = () => {
    const nextIdx = formQuestions.length + 1;
    const co = courseOutcomes[(nextIdx - 1) % Math.max(1, courseOutcomes.length)];
    setFormQuestions((prev) => [
      ...prev,
      {
        questionNumber: `Q${nextIdx}`,
        text: '',
        maxMarks: '10',
        courseOutcomeId: co?.id || '',
        bloomLevel: co?.bloomLevel || 'L3_APPLY',
      },
    ]);
  };

  const handleRemoveQuestionRow = (idx: number) => {
    setFormQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleQuestionChange = (idx: number, field: keyof DraftQuestionRow, value: string) => {
    setFormQuestions((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (field === 'courseOutcomeId') {
          const matchedCo = courseOutcomes.find((co) => co.id === value);
          return {
            ...row,
            courseOutcomeId: value,
            bloomLevel: matchedCo?.bloomLevel || row.bloomLevel,
          };
        }
        return { ...row, [field]: value };
      })
    );
  };

  const draftTotalMarks = formQuestions.reduce((sum, q) => sum + (Number(q.maxMarks) || 0), 0);

  const handleCreateBlueprint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOfferingId) return;

    if (formQuestions.length === 0) {
      setFormError('Add at least one question mapped to a Course Outcome.');
      return;
    }

    setIsSaving(true);
    setFormError('');
    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseOfferingId: selectedOfferingId,
          name: formName.trim(),
          type: formType,
          weightage: Number(formWeightage) || 20,
          conductedDate: formDate || null,
          questions: formQuestions.map((q) => ({
            questionNumber: q.questionNumber.trim(),
            text: q.text.trim(),
            maxMarks: Number(q.maxMarks),
            courseOutcomeId: q.courseOutcomeId,
            bloomLevel: q.bloomLevel,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to create assessment blueprint.');

      setIsModalOpen(false);
      showToast('success', `Assessment "${formName}" created with ${formQuestions.length} questions.`);
      loadAssessments(selectedOfferingId);
    } catch (err: any) {
      setFormError(err?.message || 'Error saving assessment blueprint');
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
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Assessments &amp; Question-to-CO Blueprints
              </h1>
              <div className="text-xs font-medium text-slate-500 mt-0.5">
                {activeOffering
                  ? `${activeOffering.courseCode} — Sec ${activeOffering.section} • ${activeOffering.facultyName} (${activeOffering.enrolledCount} Students)`
                  : 'Select a course section to manage CIE & SEE blueprints'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedOfferingId}
              onChange={(e) => handleOfferingChange(e.target.value)}
              disabled={isLoading || offerings.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#233876]/20 min-w-[260px] cursor-pointer"
            >
              {offerings.length === 0 ? (
                <option value="">No active course sections</option>
              ) : (
                offerings.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.courseCode} (Sec {o.section}) — {o.courseTitle} • {o.facultyName}
                  </option>
                ))
              )}
            </select>

            {isHodReadOnly ? (
              <span className="px-3.5 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
                HOD Audit Mode (Read-Only)
              </span>
            ) : (
              <button
                type="button"
                onClick={handleOpenCreateModal}
                disabled={!selectedOfferingId || courseOutcomes.length === 0}
                className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>Create Assessment Blueprint</span>
              </button>
            )}
          </div>
        </div>

        {/* 1-Line Plain-English Guide Strip */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-slate-700">
          <Info className="w-4 h-4 text-[#233876] shrink-0" />
          <span>
            LPU Evaluation Structure: 3 Continuous Assessments (CA-1, CA-2, CA-3), 1 Mid-Term Exam (MTE), and 1 End-Term Exam (ETE). Map each question to CO1–CO5.
          </span>
        </div>
      </div>

      {/* 2. 4 Vital KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Total Assessments
            </span>
            <span className="p-2 rounded-xl bg-blue-50 text-[#233876]">
              <ClipboardList className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{kpis.totalAssessments}</div>
          <div className="text-xs font-medium text-slate-500 mt-1">Active CIE &amp; SEE blueprints</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-[#F15A24] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Total Blueprint Marks
            </span>
            <span className="p-2 rounded-xl bg-orange-50 text-[#F15A24]">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{kpis.totalBlueprintMarks}M</div>
          <div className="text-xs font-medium text-slate-500 mt-1">Combined question weight</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              COs Assessed
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Target className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-emerald-700 mt-2">
            {kpis.assessedCos}{' '}
            <span className="text-base font-bold text-slate-500">/ {kpis.totalCos || 5}</span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Outcomes tested by questions</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-sky-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Avg Marks Entry %
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{kpis.avgMarksEntry}%</div>
          <div className="text-xs font-medium text-slate-500 mt-1">Student scores recorded</div>
        </div>
      </div>

      {/* 3. Visual CO Coverage Strip */}
      {courseOutcomes.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-wider">
              <Layers className="w-4 h-4 text-[#233876]" />
              <span>CO Marks Distribution Strip</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`px-3 py-1 rounded-full text-xs font-black border ${
                  kpis.totalBlueprintMarks > 0
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                Total Marks: {kpis.totalBlueprintMarks}M (100% Share)
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {kpis.totalBlueprintMarks} Total Marks across {courseOutcomes.length} COs
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {coDistribution.map((item) => {
              const isUnassessed = item.totalMarks === 0;
              const sharePct =
                kpis.totalBlueprintMarks > 0
                  ? Math.round((item.totalMarks / kpis.totalBlueprintMarks) * 100)
                  : 0;
              return (
                <div
                  key={item.coCode}
                  className={`p-3 rounded-xl border ${
                    isUnassessed
                      ? 'bg-amber-50/80 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-black ${
                        isUnassessed
                          ? 'bg-amber-200 text-amber-900'
                          : 'bg-[#233876] text-white'
                      }`}
                    >
                      {item.coCode}
                    </span>
                    <span
                      className={`text-xs font-black ${
                        isUnassessed ? 'text-amber-800' : 'text-slate-900'
                      }`}
                    >
                      {item.totalMarks}M
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isUnassessed ? 'bg-amber-400' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.max(isUnassessed ? 0 : 8, sharePct)}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] font-semibold text-slate-500 flex items-center justify-between">
                    <span>{item.questionCount} Qs</span>
                    <span>{isUnassessed ? 'Unassessed' : `${sharePct}%`}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Visual-First Assessment Cards */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-32 bg-white rounded-2xl border border-slate-200" />
            ))}
          </div>
        ) : assessments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-14 text-center space-y-3">
            <ClipboardList className="w-9 h-9 text-slate-400 mx-auto" />
            <div className="text-sm font-black text-slate-900">
              No assessment blueprints created for {activeOffering?.courseCode || 'this section'}
            </div>
            <div className="text-xs font-medium text-slate-500">
              {courseOutcomes.length === 0
                ? 'Generate CO1–CO5 on the Courses page first, then create CIE/SEE blueprints.'
                : 'Click "Create Assessment Blueprint" above to map questions to Course Outcomes.'}
            </div>
          </div>
        ) : (
          assessments.map((assessment) => {
            const badge = formatAssessmentTypeBadge(assessment.type);
            return (
              <div
                key={assessment.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4 hover:border-slate-300 transition"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-xs font-black border ${badge.style}`}
                      >
                        {badge.label}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                        {assessment.maxMarks} / {kpis.totalBlueprintMarks}M ({kpis.totalBlueprintMarks > 0 ? Math.round((assessment.maxMarks / kpis.totalBlueprintMarks) * 100) : 0}% Share)
                      </span>
                      {assessment.conductedDate && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(assessment.conductedDate).toLocaleDateString()}</span>
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-900">{assessment.name}</h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {/* Marks Entry Progress */}
                    <div className="w-44 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-slate-500">Marks Entry</span>
                        <span
                          className={
                            assessment.marksCompletionPercent >= 100
                              ? 'text-emerald-700'
                              : 'text-slate-800'
                          }
                        >
                          {assessment.marksCompletionPercent}%
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            assessment.marksCompletionPercent >= 100
                              ? 'bg-emerald-500'
                              : assessment.marksCompletionPercent > 0
                                ? 'bg-[#233876]'
                                : 'bg-slate-300'
                          }`}
                          style={{ width: `${assessment.marksCompletionPercent}%` }}
                        />
                      </div>
                    </div>

                    <Link
                      href={`/student-marks?offeringId=${selectedOfferingId}&assessmentId=${assessment.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition whitespace-nowrap shadow-xs"
                    >
                      <span>Enter Marks</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {!isHodReadOnly && !assessment.hasMarks && assessment.marksCompletionPercent === 0 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteAssessment(assessment)}
                        disabled={deletingId === assessment.id}
                        title="Delete Assessment Blueprint"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Question-to-CO Chips */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  {assessment.questions.map((q) => (
                    <span
                      key={q.id}
                      title={q.text || `${q.questionNumber} mapped to ${q.coCode}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      <span className="text-slate-900 font-black">
                        {q.text ? `${q.questionNumber}: ${q.text}` : q.questionNumber}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-[#233876] font-black">{q.coCode}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-emerald-700 font-black">{q.maxMarks}M</span>
                      {q.correctOption && (
                        <>
                          <span className="text-slate-400">•</span>
                          <span className="text-orange-700 font-black">Key: {q.correctOption}</span>
                        </>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL: CREATE ASSESSMENT BLUEPRINT                           */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-black text-slate-900">
                  Create Assessment Blueprint
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeOffering?.courseCode} (Sec {activeOffering?.section}) — Map questions to CO1–CO5
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBlueprint} className="p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Assessment Type Pills */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  LPU Assessment Type
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {(['CA1', 'CA2', 'CA3', 'MTE', 'ETE'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => handleTypeSelect(t)}
                      className={`py-2 rounded-xl text-xs font-black border transition cursor-pointer ${
                        formType === t
                          ? 'bg-[#233876] text-white border-[#233876]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t === 'CA1' ? 'CA-1' : t === 'CA2' ? 'CA-2' : t === 'CA3' ? 'CA-3' : t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title, Weightage & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Assessment Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Internal Assessment 1"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Weightage (%) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    required
                    value={formWeightage}
                    onChange={(e) => setFormWeightage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Exam Date
                  </label>
                  <input
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Dynamic Question-to-CO Rows */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Questions ({formQuestions.length}) • Total: {draftTotalMarks}M
                  </div>
                  <button
                    type="button"
                    onClick={handleAddQuestionRow}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {formQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <div className="grid grid-cols-12 gap-2.5 items-center">
                        <div className="col-span-3 sm:col-span-2">
                          <input
                            type="text"
                            required
                            value={q.questionNumber}
                            onChange={(e) =>
                              handleQuestionChange(idx, 'questionNumber', e.target.value)
                            }
                            placeholder="Q1"
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-900"
                          />
                        </div>

                        <div className="col-span-5 sm:col-span-3">
                          <select
                            value={q.courseOutcomeId}
                            onChange={(e) =>
                              handleQuestionChange(idx, 'courseOutcomeId', e.target.value)
                            }
                            required
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-bold text-[#233876]"
                          >
                            {courseOutcomes.map((co) => (
                              <option key={co.id} value={co.id}>
                                {co.code}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="col-span-4 sm:col-span-2">
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            required
                            value={q.maxMarks}
                            onChange={(e) => handleQuestionChange(idx, 'maxMarks', e.target.value)}
                            placeholder="10"
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-black text-slate-900 font-mono"
                          />
                        </div>

                        <div className="col-span-10 sm:col-span-4">
                          <select
                            value={q.bloomLevel}
                            onChange={(e) =>
                              handleQuestionChange(idx, 'bloomLevel', e.target.value)
                            }
                            className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700"
                          >
                            <option value="L1_REMEMBER">Remember (L1)</option>
                            <option value="L2_UNDERSTAND">Understand (L2)</option>
                            <option value="L3_APPLY">Apply (L3)</option>
                            <option value="L4_ANALYZE">Analyze (L4)</option>
                            <option value="L5_EVALUATE">Evaluate (L5)</option>
                            <option value="L6_CREATE">Create (L6)</option>
                          </select>
                        </div>

                        <div className="col-span-2 sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleRemoveQuestionRow(idx)}
                            disabled={formQuestions.length <= 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer disabled:opacity-30"
                            title="Remove question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={q.text}
                        onChange={(e) => handleQuestionChange(idx, 'text', e.target.value)}
                        placeholder="Question topic (e.g., Sorting & Complexity)"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 placeholder-slate-400"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2.5 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? 'Creating...' : `Save Blueprint (${draftTotalMarks}M)`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AssessmentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-slate-500">
          Loading Assessments &amp; Question Blueprints...
        </div>
      }
    >
      <AssessmentsContent />
    </Suspense>
  );
}
