'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardList,
  Plus,
  BookOpen,
  Calendar,
  CheckCircle2,
  AlertCircle,
  X,
  Target,
  PenTool,
  ChevronRight,
  HelpCircle,
  Layers,
  Sparkles,
  Lock,
  Unlock,
  Trash2,
  FileSpreadsheet,
  Award,
  ArrowRight,
  Scale,
} from 'lucide-react';
import Link from 'next/link';

interface QuestionItem {
  id: string;
  questionNumber: string;
  maxMarks: number;
  bloomLevel?: string;
  description?: string;
  courseOutcome: {
    id: string;
    code: string;
    bloomLevel: string;
    description: string;
  };
  _count?: {
    studentMarks: number;
  };
}

interface AssessmentItem {
  id: string;
  courseOfferingId: string;
  name: string;
  code: string;
  type: string;
  maxMarks: number;
  weightage: number;
  examDate?: string;
  status: string;
  courseOffering: {
    academicYear: string;
    semester: number;
    section: string;
    course: {
      id: string;
      code: string;
      name: string;
      semester: number;
      credits: number;
      type: string;
      program: {
        id: string;
        code: string;
        name: string;
      };
    };
    faculty?: {
      id: string;
      fullName: string;
      email: string;
    };
    _count?: {
      enrollments: number;
      studentMarks: number;
    };
  };
  questions: QuestionItem[];
}

interface OfferingItem {
  id: string;
  academicYear: string;
  semester: number;
  section: string;
  course: {
    id: string;
    code: string;
    name: string;
    semester: number;
    credits: number;
    courseOutcomes: Array<{
      id: string;
      code: string;
      bloomLevel: string;
      description: string;
    }>;
  };
  faculty?: {
    id: string;
    fullName: string;
    email: string;
  };
  _count: {
    enrollments: number;
    assessments: number;
  };
}

interface NewQuestionDraft {
  questionNumber: string;
  maxMarks: number;
  courseOutcomeId: string;
  bloomLevel: string;
  description: string;
}

const BLOOM_LEVELS = [
  { value: 'L1_REMEMBER', label: 'L1: Remember' },
  { value: 'L2_UNDERSTAND', label: 'L2: Understand' },
  { value: 'L3_APPLY', label: 'L3: Apply' },
  { value: 'L4_ANALYZE', label: 'L4: Analyze' },
  { value: 'L5_EVALUATE', label: 'L5: Evaluate' },
  { value: 'L6_CREATE', label: 'L6: Create' },
];

export default function AssessmentsPage() {
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [offerings, setOfferings] = useState<OfferingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userRole, setUserRole] = useState<string>('FACULTY');

  // Filters
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [formOfferingId, setFormOfferingId] = useState('');
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('IA1');
  const [formType, setFormType] = useState<'CIE' | 'SEE'>('CIE');
  const [formMaxMarks, setFormMaxMarks] = useState<number>(30);
  const [formWeightage, setFormWeightage] = useState<number>(0.2);
  const [formQuestions, setFormQuestions] = useState<NewQuestionDraft[]>([]);

  // Lock State Modal
  const [lockModalTarget, setLockModalTarget] = useState<AssessmentItem | null>(null);
  const [isLocking, setIsLocking] = useState(false);

  useEffect(() => {
    fetchSession();
    loadAssessments();
  }, []);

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

  const loadAssessments = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/assessments');
      const data = await res.json();

      if (res.ok) {
        setAssessments(data.assessments || []);
        setOfferings(data.offerings || []);
        if (data.offerings?.length > 0 && !formOfferingId) {
          setFormOfferingId(data.offerings[0].id);
          initDefaultQuestions(data.offerings[0]);
        }
      } else {
        setErrorMsg(data.error || 'Failed to load assessments');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to communicate with assessment services');
    } finally {
      setIsLoading(false);
    }
  };

  const initDefaultQuestions = (offering: OfferingItem) => {
    const cos = offering?.course?.courseOutcomes || [];
    if (cos.length > 0) {
      setFormQuestions([
        {
          questionNumber: 'Q1a',
          maxMarks: 5,
          courseOutcomeId: cos[0]?.id || '',
          bloomLevel: cos[0]?.bloomLevel || 'L2_UNDERSTAND',
          description: '',
        },
        {
          questionNumber: 'Q1b',
          maxMarks: 5,
          courseOutcomeId: cos[0]?.id || '',
          bloomLevel: cos[0]?.bloomLevel || 'L2_UNDERSTAND',
          description: '',
        },
        {
          questionNumber: 'Q2',
          maxMarks: 10,
          courseOutcomeId: cos[1]?.id || cos[0]?.id || '',
          bloomLevel: cos[1]?.bloomLevel || 'L3_APPLY',
          description: '',
        },
        {
          questionNumber: 'Q3',
          maxMarks: 10,
          courseOutcomeId: cos[2]?.id || cos[0]?.id || '',
          bloomLevel: cos[2]?.bloomLevel || 'L4_ANALYZE',
          description: '',
        },
      ]);
    }
  };

  const selectedOfferingForModal = offerings.find((o) => o.id === formOfferingId);
  const availableCOs = selectedOfferingForModal?.course?.courseOutcomes || [];

  const handleAddQuestionRow = () => {
    const nextNum = `Q${formQuestions.length + 1}`;
    const defaultCO = availableCOs[0]?.id || '';
    setFormQuestions((prev) => [
      ...prev,
      {
        questionNumber: nextNum,
        maxMarks: 5,
        courseOutcomeId: defaultCO,
        bloomLevel: 'L2_UNDERSTAND',
        description: '',
      },
    ]);
  };

  const handleRemoveQuestionRow = (index: number) => {
    setFormQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleQuestionFieldChange = (
    index: number,
    field: keyof NewQuestionDraft,
    val: any
  ) => {
    setFormQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, [field]: val } : q))
    );
  };

  const totalQuestionMarks = useMemo(() => {
    return formQuestions.reduce((sum, q) => sum + (Number(q.maxMarks) || 0), 0);
  }, [formQuestions]);

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setIsSubmitting(true);

    if (!formOfferingId || !formName.trim() || !formCode.trim()) {
      setFormError('Please select a course offering and enter assessment name & code.');
      setIsSubmitting(false);
      return;
    }

    if (formQuestions.length === 0) {
      setFormError('Please add at least one question to the assessment blueprint.');
      setIsSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseOfferingId: formOfferingId,
          name: formName.trim(),
          code: formCode.trim().toUpperCase(),
          type: formType,
          maxMarks: formMaxMarks,
          weightage: formWeightage,
          questions: formQuestions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Failed to create assessment blueprint');
        return;
      }

      setSuccessMsg(`Assessment blueprint "${data.assessment.name}" created successfully!`);
      setIsModalOpen(false);
      setFormName('');
      setFormCode('IA2');
      loadAssessments();
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setFormError('Network error while saving assessment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleLock = async (assessment: AssessmentItem) => {
    const isCurrentlyLocked = assessment.status === 'LOCKED';
    const action = isCurrentlyLocked ? 'UNLOCK' : 'LOCK';

    try {
      setIsLocking(true);
      const res = await fetch('/api/assessments/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentId: assessment.id,
          action,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Failed to ${action.toLowerCase()} assessment`);
        return;
      }

      setSuccessMsg(data.message);
      setLockModalTarget(null);
      loadAssessments();
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error updating assessment lock');
    } finally {
      setIsLocking(false);
    }
  };

  const handleDeleteAssessment = async (assessment: AssessmentItem) => {
    if (
      !confirm(
        `Are you sure you want to delete assessment blueprint "${assessment.code}: ${assessment.name}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/assessments/${assessment.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to delete assessment');
        return;
      }
      setSuccessMsg(`Assessment ${assessment.code} successfully removed.`);
      loadAssessments();
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error deleting assessment');
    }
  };

  const isHODorAdmin = userRole === 'HOD' || userRole === 'SUPER_ADMIN';
  const isReadOnly = userRole === 'AUDITOR' || userRole === 'ACCREDITATION_COORDINATOR';

  const filteredAssessments = assessments.filter((a) => {
    if (selectedOfferingId !== 'ALL' && a.courseOfferingId !== selectedOfferingId) {
      return false;
    }
    if (selectedType !== 'ALL' && a.type !== selectedType) {
      return false;
    }
    return true;
  });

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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F1F5F9] border border-[#233876]/20 flex items-center justify-center text-[#233876] shadow-xs">
            <ClipboardList className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#233876] tracking-tight">
                Assessments &amp; Question Blueprints
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                CIE + SEE
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              Lovely Professional University &bull; Continuous Evaluation Scheme &amp; Question-to-CO Blueprints
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/student-marks"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#233876] font-bold text-xs rounded-xl shadow-xs transition-all"
          >
            <PenTool className="w-4 h-4 text-[#233876]" />
            Student Marks Ledger
          </Link>

          {!isReadOnly && (
            <button
              onClick={() => {
                setFormError('');
                setIsModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#F15A24]" />
              New Assessment Blueprint
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              Course Offering:
            </span>
            <select
              value={selectedOfferingId}
              onChange={(e) => setSelectedOfferingId(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
            >
              <option value="ALL">All Course Offerings</option>
              {offerings.map((off) => (
                <option key={off.id} value={off.id}>
                  {off.course.code} - {off.course.name} (AY {off.academicYear}, Sec {off.section})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              Type:
            </span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
            >
              <option value="ALL">All Components</option>
              <option value="CIE">CIE (Internal Assessments)</option>
              <option value="SEE">SEE (Semester End Exam)</option>
            </select>
          </div>
        </div>

        <span className="text-xs text-slate-500 font-medium">
          Showing <strong>{filteredAssessments.length}</strong> assessment blueprints
        </span>
      </div>

      {/* Assessment Blueprints Cards Grid */}
      {isLoading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Loading assessment blueprints from database...</p>
        </div>
      ) : filteredAssessments.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Assessments Configured</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            Define continuous evaluation and semester end examination blueprints with question-to-CO mappings.
          </p>
          {!isReadOnly && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] text-white rounded-xl text-xs font-bold hover:bg-[#1A2B5C] transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#F15A24]" />
              Create Assessment Blueprint Now
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {filteredAssessments.map((a) => {
            // Compute CO Question Distribution
            const coDistribution: Record<string, { marks: number; count: number }> = {};
            a.questions.forEach((q) => {
              const code = q.courseOutcome?.code || 'CO?';
              if (!coDistribution[code]) {
                coDistribution[code] = { marks: 0, count: 0 };
              }
              coDistribution[code].marks += q.maxMarks;
              coDistribution[code].count += 1;
            });

            const isLocked = a.status === 'LOCKED';

            return (
              <div
                key={a.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden hover:border-[#233876]/30 transition-all"
              >
                {/* Assessment Header */}
                <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-linear-to-r from-white via-white to-[#F8FAFC]">
                  <div>
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-lg bg-[#233876] text-[#F15A24]">
                        {a.code}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border ${
                          a.type === 'SEE'
                            ? 'bg-purple-50 text-purple-800 border-purple-200'
                            : 'bg-[#F1F5F9] text-[#233876] border-[#233876]/20'
                        }`}
                      >
                        {a.type === 'SEE' ? 'Semester End Exam (SEE)' : 'Continuous Internal Evaluation (CIE)'}
                      </span>
                      {isLocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-300">
                          <Lock className="w-3 h-3 text-amber-700" />
                          Locked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Active
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-black text-[#233876]">{a.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Course: <strong>{a.courseOffering.course.code} &ndash; {a.courseOffering.course.name}</strong> &bull; Semester {a.courseOffering.course.semester} &bull; Section {a.courseOffering.section} &bull; AY {a.courseOffering.academicYear}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right px-3 py-1 bg-[#F8FAFC] rounded-xl border border-slate-200/60">
                      <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">
                        Weight / Max
                      </span>
                      <span className="text-sm font-black text-[#233876]">
                        {(a.weightage * 100).toFixed(0)}% <span className="text-xs font-semibold text-slate-500">({a.maxMarks} Marks)</span>
                      </span>
                    </div>

                    <Link
                      href={`/student-marks?offeringId=${a.courseOfferingId}&assessmentId=${a.id}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-xs rounded-xl shadow-xs transition-all"
                    >
                      <PenTool className="w-3.5 h-3.5 text-[#F15A24]" />
                      Enter Marks
                    </Link>

                    {isHODorAdmin && (
                      <button
                        onClick={() => handleToggleLock(a)}
                        disabled={isLocking}
                        className={`p-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                          isLocked
                            ? 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                        title={isLocked ? 'Unlock assessment' : 'Lock assessment'}
                      >
                        {isLocked ? <Unlock className="w-4 h-4 text-amber-800" /> : <Lock className="w-4 h-4 text-slate-600" />}
                      </button>
                    )}

                    {!isReadOnly && !isLocked && (
                      <button
                        onClick={() => handleDeleteAssessment(a)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all cursor-pointer"
                        title="Delete Assessment Blueprint"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* CO Coverage Distribution Bar */}
                <div className="px-5 py-2.5 bg-[#F8FAFC] border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <Scale className="w-3.5 h-3.5 text-[#233876]" />
                    <span className="font-bold text-[#233876]">Target Course Outcomes:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {Object.entries(coDistribution).map(([coCode, info]) => (
                        <span
                          key={coCode}
                          className="px-2 py-0.5 rounded-md bg-[#F1F5F9] text-[#233876] font-bold border border-[#233876]/15"
                        >
                          {coCode}: {info.marks}M ({info.count}Q)
                        </span>
                      ))}
                    </div>
                  </div>

                  <span className="text-slate-500 font-medium text-xs font-semibold">
                    {a.questions.length} Question items defined
                  </span>
                </div>

                {/* Question Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 text-slate-500 font-bold border-b border-slate-100">
                        <th className="px-5 py-2.5 w-24">Q#</th>
                        <th className="px-4 py-2.5 w-24">Max Marks</th>
                        <th className="px-4 py-2.5 w-32">Mapped CO</th>
                        <th className="px-4 py-2.5 w-36">Bloom&apos;s Level</th>
                        <th className="px-4 py-2.5">Question Focus / Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {a.questions.map((q) => (
                        <tr key={q.id} className="hover:bg-slate-50/50">
                          <td className="px-5 py-2.5 font-mono font-bold text-[#233876]">
                            {q.questionNumber}
                          </td>
                          <td className="px-4 py-2.5 font-black text-slate-800">
                            {q.maxMarks.toFixed(1)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="font-mono text-xs font-semibold font-bold px-2 py-0.5 rounded bg-[#F1F5F9] text-[#233876] border border-[#233876]/15">
                              {q.courseOutcome?.code || '—'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-slate-600 font-medium">
                            {q.bloomLevel ? q.bloomLevel.replace('L', 'Level ').replace('_', ': ') : '—'}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500 italic font-medium">
                            {q.description || q.courseOutcome?.description || 'Standard evaluation criterion'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE ASSESSMENT BLUEPRINT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#233876] text-base">Create Assessment Blueprint</h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Configure CIE/SEE components and map questions to Course Outcomes
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-800 p-3 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateAssessment} className="space-y-4 mt-4 text-xs">
              {/* Offering Selection */}
              <div>
                <label className="block font-bold text-[#233876] mb-1">Target Course Offering *</label>
                <select
                  value={formOfferingId}
                  onChange={(e) => {
                    setFormOfferingId(e.target.value);
                    const chosen = offerings.find((o) => o.id === e.target.value);
                    if (chosen) initDefaultQuestions(chosen);
                  }}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-semibold bg-[#F8FAFC] text-[#233876] focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                >
                  {offerings.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.course.code} - {o.course.name} (AY {o.academicYear}, Sec {o.section})
                    </option>
                  ))}
                </select>
              </div>

              {/* Assessment Meta */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#233876] mb-1">Assessment Code *</label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    placeholder="e.g. IA1, IA2, SEE"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#233876] mb-1">Component Type *</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as 'CIE' | 'SEE')}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  >
                    <option value="CIE">CIE (Internal Assessment)</option>
                    <option value="SEE">SEE (Semester End Exam)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#233876] mb-1">Max Exam Marks *</label>
                  <input
                    type="number"
                    required
                    min="5"
                    max="100"
                    value={formMaxMarks}
                    onChange={(e) => setFormMaxMarks(parseFloat(e.target.value) || 30)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#233876] mb-1">Assessment Name *</label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Internal Assessment 1 (IA-1)"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#233876] mb-1">Curriculum Weightage (0.1 to 1.0) *</label>
                  <input
                    type="number"
                    step="0.05"
                    min="0.05"
                    max="1.0"
                    required
                    value={formWeightage}
                    onChange={(e) => setFormWeightage(parseFloat(e.target.value) || 0.2)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl font-bold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
              </div>

              {/* Question Blueprint Builder Section */}
              <div className="pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <h4 className="font-black text-[#233876] text-sm">Question Paper Blueprint</h4>
                    <p className="text-xs font-semibold text-slate-500 font-medium">
                      Map each question to target Course Outcome and Bloom&apos;s cognitive level.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg ${
                        totalQuestionMarks === formMaxMarks
                          ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      Total: {totalQuestionMarks} / {formMaxMarks} Marks
                    </span>
                    <button
                      type="button"
                      onClick={handleAddQuestionRow}
                      className="px-2.5 py-1 bg-[#233876] text-white rounded-lg font-bold hover:bg-[#1A2B5C] transition-all cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#F15A24]" />
                      Add Q
                    </button>
                  </div>
                </div>

                <div className="space-y-2 max-h-56 overflow-y-auto p-1">
                  {formQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-[#F8FAFC] rounded-xl border border-slate-200/80 flex flex-wrap items-center gap-2"
                    >
                      <input
                        type="text"
                        placeholder="Q#"
                        value={q.questionNumber}
                        onChange={(e) => handleQuestionFieldChange(idx, 'questionNumber', e.target.value)}
                        className="w-16 px-2 py-1 font-mono font-bold text-center border border-slate-200 rounded-lg bg-white"
                      />
                      <input
                        type="number"
                        placeholder="Marks"
                        value={q.maxMarks}
                        onChange={(e) => handleQuestionFieldChange(idx, 'maxMarks', parseFloat(e.target.value) || 0)}
                        className="w-16 px-2 py-1 font-bold text-center border border-slate-200 rounded-lg bg-white"
                      />
                      <select
                        value={q.courseOutcomeId}
                        onChange={(e) => handleQuestionFieldChange(idx, 'courseOutcomeId', e.target.value)}
                        className="px-2 py-1 font-bold border border-slate-200 rounded-lg bg-white flex-1"
                      >
                        {availableCOs.map((co) => (
                          <option key={co.id} value={co.id}>
                            {co.code} - {co.bloomLevel.replace('L', 'L').split('_')[0]}
                          </option>
                        ))}
                      </select>
                      <select
                        value={q.bloomLevel}
                        onChange={(e) => handleQuestionFieldChange(idx, 'bloomLevel', e.target.value)}
                        className="px-2 py-1 font-medium border border-slate-200 rounded-lg bg-white w-32"
                      >
                        {BLOOM_LEVELS.map((b) => (
                          <option key={b.value} value={b.value}>
                            {b.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveQuestionRow(idx)}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Remove question"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit / Cancel Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? 'Creating Blueprint...' : 'Save Assessment Blueprint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
