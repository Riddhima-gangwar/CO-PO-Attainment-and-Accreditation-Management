'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen,
  Target,
  BarChart4,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Plus,
  Edit2,
  Send,
  Lock,
  RotateCcw,
  Shield,
  Eye,
  FileCheck,
  AlertTriangle,
  Layers,
  GraduationCap,
  Building2,
  Archive,
  X
} from 'lucide-react';

interface CourseOutcome {
  id: string;
  code: string;
  description: string;
  bloomLevel: string;
  targetPercentage: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    coPoMappings: number;
    coPsoMappings: number;
    assessmentQuestions: number;
  };
}

interface AssessmentItem {
  id: string;
  name: string;
  code: string;
  type: string;
  maxMarks: number;
  weightage: number;
  status: string;
}

interface OfferingItem {
  id: string;
  academicYear: string;
  semester: number;
  section: string;
  status: string;
  faculty?: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  assessments: AssessmentItem[];
  _count?: {
    enrollments: number;
    studentMarks: number;
  };
}

interface CourseDetails {
  id: string;
  code: string;
  name: string;
  semester: number;
  credits: number;
  lectureHours: number;
  tutorialHours: number;
  practicalHours: number;
  type: string;
  isElective: boolean;
  description?: string | null;
  status: string;
  program: {
    id: string;
    code: string;
    name: string;
    department: {
      id: string;
      code: string;
      name: string;
      institutionId: string;
    };
  };
  regulation?: {
    id: string;
    code: string;
    name: string;
    totalCreditsRequired: number;
  } | null;
  courseOutcomes: CourseOutcome[];
  offerings: OfferingItem[];
}

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  departmentId?: string | null;
}

const BLOOM_LEVELS = [
  { value: 'L1_REMEMBER', label: 'L1 - Remember', desc: 'Recall facts and basic concepts' },
  { value: 'L2_UNDERSTAND', label: 'L2 - Understand', desc: 'Explain ideas or concepts' },
  { value: 'L3_APPLY', label: 'L3 - Apply', desc: 'Use information in new situations' },
  { value: 'L4_ANALYZE', label: 'L4 - Analyze', desc: 'Draw connections among ideas' },
  { value: 'L5_EVALUATE', label: 'L5 - Evaluate', desc: 'Justify a stand or decision' },
  { value: 'L6_CREATE', label: 'L6 - Create', desc: 'Produce new or original work' },
];

export default function CourseDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const courseId = params?.id as string;

  const [course, setCourse] = useState<CourseDetails | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<'syllabus' | 'outcomes' | 'assessments' | 'cohorts'>('syllabus');
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // CO Modal State
  const [isCoModalOpen, setIsCoModalOpen] = useState(false);
  const [editingCo, setEditingCo] = useState<CourseOutcome | null>(null);
  const [coCode, setCoCode] = useState('CO1');
  const [coDesc, setCoDesc] = useState('');
  const [coBloom, setCoBloom] = useState('L3_APPLY');
  const [coBenchmark, setCoBenchmark] = useState('60');
  const [isSubmittingCo, setIsSubmittingCo] = useState(false);

  // Revision Request Note Modal
  const [revisionTarget, setRevisionTarget] = useState<CourseOutcome | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);

  useEffect(() => {
    if (courseId) {
      loadCourseData();
    }
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      setIsLoading(true);
      const [userRes, courseRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch(`/api/courses/${courseId}`),
      ]);

      if (userRes.ok) {
        const userData = await userRes.json();
        setCurrentUser(userData.user);
      }

      if (courseRes.ok) {
        const courseData = await courseRes.json();
        setCourse(courseData.course);
      } else {
        const err = await courseRes.json();
        setFeedback({ type: 'error', message: err.error || 'Failed to load course details.' });
      }
    } catch (err) {
      console.error(err);
      setFeedback({ type: 'error', message: 'Network error fetching course details.' });
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const userRole = currentUser?.role || 'AUDITOR';
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const isHod = userRole === 'HOD' && currentUser?.departmentId === course?.program.department.id;
  const isAssignedFaculty = userRole === 'FACULTY' && (
    course?.offerings.some((o) => o.faculty?.id === currentUser?.id) ||
    currentUser?.departmentId === course?.program.department.id
  );

  // Workflow Action Handlers (Approved Decision 2)
  const handleCoAction = async (coId: string, action: 'SUBMIT' | 'APPROVE' | 'LOCK', note?: string) => {
    try {
      const res = await fetch('/api/co', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: coId,
          action,
          reviewNote: note,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || `Failed to perform ${action} on Course Outcome.`);
      } else {
        showToast('success', data.message || `Course Outcome status updated.`);
        loadCourseData();
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error updating Course Outcome status.');
    }
  };

  const handleConfirmRevisionRequest = async () => {
    if (!revisionTarget) return;
    setIsSubmittingRevision(true);

    try {
      const res = await fetch('/api/co', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: revisionTarget.id,
          action: 'REQUEST_REVISION',
          reviewNote: revisionNote.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Failed to request revision.');
      } else {
        showToast('success', `Course Outcome ${revisionTarget.code} returned for revision with reviewer note.`);
        setRevisionTarget(null);
        setRevisionNote('');
        loadCourseData();
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error requesting revision.');
    } finally {
      setIsSubmittingRevision(false);
    }
  };

  const handleOpenAddCo = () => {
    setEditingCo(null);
    const existingCodes = course?.courseOutcomes.map((co) => co.code) || [];
    const nextNum = existingCodes.length + 1;
    setCoCode(`CO${nextNum}`);
    setCoDesc('');
    setCoBloom('L3_APPLY');
    setCoBenchmark('60');
    setIsCoModalOpen(true);
  };

  const handleOpenEditCo = (co: CourseOutcome) => {
    setEditingCo(co);
    setCoCode(co.code);
    setCoDesc(co.description);
    setCoBloom(co.bloomLevel);
    setCoBenchmark(co.targetPercentage.toString());
    setIsCoModalOpen(true);
  };

  const handleSaveCo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coDesc.trim()) {
      showToast('error', 'Outcome statement cannot be empty.');
      return;
    }

    setIsSubmittingCo(true);

    try {
      if (editingCo) {
        const res = await fetch('/api/co', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingCo.id,
            description: coDesc.trim(),
            bloomLevel: coBloom,
            targetPercentage: parseFloat(coBenchmark) || 60.0,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          showToast('error', data.error || 'Failed to update Course Outcome.');
        } else {
          showToast('success', `Course Outcome ${coCode} updated.`);
          setIsCoModalOpen(false);
          loadCourseData();
        }
      } else {
        const res = await fetch('/api/co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: course?.id,
            code: coCode,
            description: coDesc.trim(),
            bloomLevel: coBloom,
            targetPercentage: parseFloat(coBenchmark) || 60.0,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          showToast('error', data.error || 'Failed to create Course Outcome.');
        } else {
          showToast('success', `Course Outcome ${data.courseOutcome.code} created as DRAFT.`);
          setIsCoModalOpen(false);
          loadCourseData();
        }
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error saving Course Outcome.');
    } finally {
      setIsSubmittingCo(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return { label: 'Draft', bg: 'bg-amber-100', text: 'text-amber-800', border: 'border-amber-200' };
      case 'SUBMITTED':
        return { label: 'Submitted (Pending HOD Review)', bg: 'bg-blue-100', text: 'text-blue-800', border: 'border-blue-200' };
      case 'APPROVED':
      case 'ACTIVE':
        return { label: 'Approved (Controlled Record)', bg: 'bg-[#E8F5EF]', text: 'text-[#0E382F]', border: 'border-[#0E382F]/20' };
      case 'REVISION_REQUESTED':
        return { label: 'Revision Requested', bg: 'bg-rose-100', text: 'text-rose-800', border: 'border-rose-200' };
      case 'LOCKED':
        return { label: 'Locked (Semester Active)', bg: 'bg-purple-100', text: 'text-purple-800', border: 'border-purple-200' };
      default:
        return { label: status, bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200' };
    }
  };

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-3">
        <div className="w-10 h-10 border-3 border-[#0E382F] border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-bold text-[#52665C]">Loading Course Master Dossier...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="py-20 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-base font-black text-[#0E382F]">Course not found or access restricted</h2>
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0E382F] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Course Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16">
      
      {/* Toast Notification */}
      {feedback && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border animate-in fade-in slide-in-from-bottom-2 duration-150 ${
          feedback.type === 'success'
            ? 'bg-[#0E382F] text-white border-emerald-400/30'
            : 'bg-red-900 text-white border-red-400/30'
        }`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* BACK NAVIGATION & BREADCRUMB */}
      <div className="flex items-center justify-between">
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 text-xs font-bold text-[#0E382F] hover:text-emerald-700 transition group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition transform" />
          <span>Back to Course Catalog</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#52665C]">
          <span>{course.program.department.name}</span>
          <span className="text-slate-300">•</span>
          <span className="font-bold text-[#0E382F]">{course.program.code}</span>
        </div>
      </div>

      {/* HEADER HERO: Course Dossier Master Banner */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full bg-[#E8F5EF] text-[#0E382F] text-xs font-black">
              {course.code}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#F1F4EE] text-[#0E382F] text-xs font-extrabold border border-[#0E382F]/10">
              Semester {course.semester}
            </span>
            <span className="px-3 py-1 rounded-full bg-[#FAFBF9] text-slate-700 text-xs font-bold border border-slate-200">
              {course.type}
            </span>
            {course.regulation && (
              <span className="px-3 py-1 rounded-full bg-[#E5A93C]/15 text-[#B8801C] text-xs font-bold border border-[#E5A93C]/30">
                {course.regulation.code} Regulation
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            {course.name}
          </h1>

          <p className="text-xs sm:text-sm text-[#52665C] max-w-3xl leading-relaxed">
            {course.description || 'Comprehensive university engineering curriculum dossier. Includes syllabus units, action-oriented Course Outcomes (COs) mapped to revised Bloom’s taxonomy, and assessment schemes.'}
          </p>
        </div>

        {/* Quick KPI Overview Card (Approved Decision 1: Explicit Credits & Separate L-T-P) */}
        <div className="bg-[#FAFBF9] rounded-2xl border border-[#E4ECE7] p-5 shrink-0 flex items-center gap-6">
          <div className="text-center">
            <span className="text-[10px] font-extrabold text-[#52665C] uppercase tracking-wider block">
              Explicit Credits
            </span>
            <div className="text-3xl font-black text-[#0E382F] mt-1">
              {course.credits}
            </div>
            <span className="text-[10px] text-slate-400 font-semibold block">LPU Gazette</span>
          </div>

          <div className="w-px h-12 bg-slate-200"></div>

          <div className="space-y-1 text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#52665C]">Lecture (L):</span>
              <strong className="text-[#0E382F]">{course.lectureHours} hrs/wk</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#52665C]">Tutorial (T):</span>
              <strong className="text-[#0E382F]">{course.tutorialHours} hrs/wk</strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#52665C]">Practical (P):</span>
              <strong className="text-[#0E382F]">{course.practicalHours} hrs/wk</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 4-TAB NAVIGATION BAR */}
      <div className="flex items-center gap-2 border-b border-[#E4ECE7] pb-1 overflow-x-auto scrollbar-none">
        
        <button
          onClick={() => setActiveTab('syllabus')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black transition whitespace-nowrap ${
            activeTab === 'syllabus'
              ? 'bg-[#0E382F] text-white shadow-xs'
              : 'text-[#52665C] hover:text-[#0E382F] hover:bg-white'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Tab 1: Syllabus & Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('outcomes')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black transition whitespace-nowrap ${
            activeTab === 'outcomes'
              ? 'bg-[#0E382F] text-white shadow-xs'
              : 'text-[#52665C] hover:text-[#0E382F] hover:bg-white'
          }`}
        >
          <Target className="w-4 h-4" />
          <span>Tab 2: Course Outcomes ({course.courseOutcomes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('assessments')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black transition whitespace-nowrap ${
            activeTab === 'assessments'
              ? 'bg-[#0E382F] text-white shadow-xs'
              : 'text-[#52665C] hover:text-[#0E382F] hover:bg-white'
          }`}
        >
          <BarChart4 className="w-4 h-4" />
          <span>Tab 3: Assessment Scheme</span>
        </button>

        <button
          onClick={() => setActiveTab('cohorts')}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs font-black transition whitespace-nowrap ${
            activeTab === 'cohorts'
              ? 'bg-[#0E382F] text-white shadow-xs'
              : 'text-[#52665C] hover:text-[#0E382F] hover:bg-white'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Tab 4: Cohorts & Faculty ({course.offerings.length})</span>
        </button>

      </div>

      {/* ============================================================ */}
      {/* TAB 1: SYLLABUS & COURSE OVERVIEW                             */}
      {/* ============================================================ */}
      {activeTab === 'syllabus' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
            
            <div className="border-b border-[#EEF3F0] pb-4">
              <h2 className="text-base font-black text-[#0E382F]">
                Curriculum Structure & Academic Compliance
              </h2>
              <p className="text-xs text-[#52665C]">
                Official curriculum specification approved by Lovely Professional University Board of Studies (BOS).
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7]">
                <span className="text-[10px] font-extrabold uppercase text-[#52665C] block">Academic School</span>
                <span className="text-xs font-black text-[#0E382F] mt-1 block">{course.program.department.name}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7]">
                <span className="text-[10px] font-extrabold uppercase text-[#52665C] block">Degree & Program</span>
                <span className="text-xs font-black text-[#0E382F] mt-1 block">{course.program.name}</span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7]">
                <span className="text-[10px] font-extrabold uppercase text-[#52665C] block">Total Contact Hours</span>
                <span className="text-xs font-black text-[#0E382F] mt-1 block">
                  {course.lectureHours + course.tutorialHours + course.practicalHours} Hours / Week
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7]">
                <span className="text-[10px] font-extrabold uppercase text-[#52665C] block">Elective Status</span>
                <span className="text-xs font-black text-[#0E382F] mt-1 block">
                  {course.isElective ? 'Elective Course' : 'Core Compulsory Course'}
                </span>
              </div>
            </div>

            {/* Prescribed Syllabus Units */}
            <div className="space-y-4 pt-2">
              <h3 className="text-sm font-black text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0E382F]"></span>
                Prescribed Syllabus Modular Breakdown
              </h3>

              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0E382F]">
                    <span>Unit I: Foundations & Asymptotic Complexity</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">8 Lectures</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Mathematical induction, recurrence relations, Master Theorem, asymptotic notations (Big-O, Omega, Theta), time and space complexity models.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0E382F]">
                    <span>Unit II: Linear Data Structures & Dynamic Arrays</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">10 Lectures</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Singly and doubly linked lists, circular buffers, stack applications (infix-to-postfix conversion, expression evaluation), queues and double-ended queues.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0E382F]">
                    <span>Unit III: Non-Linear Hierarchies & Balanced Trees</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">10 Lectures</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Binary search trees, AVL rotations, Red-Black tree insertion invariants, B-Trees and B+ Trees for database indexing, priority queues and Fibonacci heaps.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0E382F]">
                    <span>Unit IV: Graph Algorithms & Network Routing</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">8 Lectures</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Adjacency matrices vs lists, Depth-First Search, Breadth-First Search, topological sorting, Dijkstra single-source shortest path, Bellman-Ford, Prim & Kruskal minimum spanning trees.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#0E382F]">
                    <span>Unit V: Hashing, Collision Resolution & Disjoint Sets</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">9 Lectures</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Hash functions, load factor thresholds, separate chaining, open addressing (linear probing, quadratic probing, double hashing), union-find with path compression.
                  </p>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 2: COURSE OUTCOMES & APPROVAL WORKFLOW                   */}
      {/* ============================================================ */}
      {activeTab === 'outcomes' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
              <div>
                <h2 className="text-base font-black text-[#0E382F]">
                  Course Outcomes (COs) & Revised Bloom's Taxonomy Matrix
                </h2>
                <p className="text-xs text-[#52665C]">
                  Controlled academic outcome statements. Workflow: Draft → Submitted → Approved → Locked.
                </p>
              </div>

              {(isSuperAdmin || isHod || isAssignedFaculty) && (
                <button
                  onClick={handleOpenAddCo}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-black rounded-xl transition shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5 text-[#E5A93C]" />
                  <span>Draft New Outcome</span>
                </button>
              )}
            </div>

            {course.courseOutcomes.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Target className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">No Course Outcomes formulated yet for {course.code}.</p>
                {(isSuperAdmin || isHod || isAssignedFaculty) && (
                  <button
                    onClick={handleOpenAddCo}
                    className="text-xs text-[#0E382F] font-black underline"
                  >
                    Click here to draft CO1
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {course.courseOutcomes.map((co) => {
                  const badge = getStatusBadge(co.status);
                  const isApproved = co.status === 'APPROVED' || co.status === 'ACTIVE';
                  const isLocked = co.status === 'LOCKED';
                  const isSubmitted = co.status === 'SUBMITTED';
                  const isDraft = co.status === 'DRAFT' || co.status === 'REVISION_REQUESTED';

                  return (
                    <div 
                      key={co.id}
                      className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-3 hover:border-[#0E382F]/30 transition"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-9 h-9 rounded-xl bg-[#0E382F] text-white flex items-center justify-center font-black text-xs">
                            {co.code}
                          </span>
                          <div>
                            <span className="text-xs font-black text-[#0E382F]">
                              {BLOOM_LEVELS.find((b) => b.value === co.bloomLevel)?.label || co.bloomLevel}
                            </span>
                            <span className="text-[11px] text-[#52665C] ml-2">
                              Benchmark: <strong>{co.targetPercentage}% Target</strong>
                            </span>
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${badge.bg} ${badge.text} ${badge.border}`}>
                            {badge.label}
                          </span>
                        </div>
                      </div>

                      {/* Outcome Statement */}
                      <p className="text-xs text-slate-700 leading-relaxed font-medium pl-1">
                        {co.description}
                      </p>

                      {/* Dependent mapping count */}
                      <div className="flex items-center justify-between pt-2 border-t border-[#EEF3F0] text-[11px] text-[#52665C]">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Layers className="w-3.5 h-3.5 text-slate-400" />
                          Linked PO Mappings: <strong>{co._count?.coPoMappings || 0} correlations</strong>
                        </span>

                        {/* Workflow Action Buttons */}
                        <div className="flex items-center gap-2">
                          
                          {/* Faculty Action: Submit draft */}
                          {isDraft && (isAssignedFaculty || isHod || isSuperAdmin) && (
                            <>
                              <button
                                onClick={() => handleOpenEditCo(co)}
                                className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Edit2 className="w-3 h-3" /> Edit Draft
                              </button>
                              <button
                                onClick={() => handleCoAction(co.id, 'SUBMIT')}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <Send className="w-3 h-3" /> Submit to HOD
                              </button>
                            </>
                          )}

                          {/* HOD Action: Approve or Request Revision */}
                          {isSubmitted && (isHod || isSuperAdmin) && (
                            <>
                              <button
                                onClick={() => {
                                  setRevisionTarget(co);
                                  setRevisionNote('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 hover:bg-amber-100 text-[11px] font-bold inline-flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3 text-amber-700" /> Request Revision
                              </button>

                              <button
                                onClick={() => handleCoAction(co.id, 'APPROVE')}
                                className="px-3 py-1 rounded-lg bg-[#0E382F] hover:bg-[#164E41] text-white text-[11px] font-black inline-flex items-center gap-1"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Formally Approve CO
                              </button>
                            </>
                          )}

                          {/* HOD / Super Admin Action: Lock for Semester */}
                          {isApproved && !isLocked && (isHod || isSuperAdmin) && (
                            <button
                              onClick={() => handleCoAction(co.id, 'LOCK')}
                              className="px-2.5 py-1 rounded-lg bg-purple-700 hover:bg-purple-800 text-white text-[11px] font-bold inline-flex items-center gap-1"
                              title="Lock outcome for semester commencement"
                            >
                              <Lock className="w-3 h-3 text-purple-200" /> Lock for Semester
                            </button>
                          )}

                          {/* Locked Badge */}
                          {isLocked && (
                            <span className="text-[10px] text-purple-700 font-extrabold flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Controlled Record
                            </span>
                          )}

                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 3: ASSESSMENT SCHEME BLUEPRINT                           */}
      {/* ============================================================ */}
      {activeTab === 'assessments' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
            
            <div className="border-b border-[#EEF3F0] pb-4">
              <h2 className="text-base font-black text-[#0E382F]">
                Course Assessment Blueprint & Examination Architecture
              </h2>
              <p className="text-xs text-[#52665C]">
                Configured continuous evaluation (CIE) and semester end (SEE) assessment items for active offerings.
              </p>
            </div>

            {course.offerings.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No active assessment blueprints configured for this course yet.
              </div>
            ) : (
              <div className="space-y-6">
                {course.offerings.map((offering) => (
                  <div key={offering.id} className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black text-[#0E382F]">
                          Academic Year {offering.academicYear} • Section {offering.section}
                        </span>
                        <span className="text-[11px] text-[#52665C] ml-2">
                          Instructor: <strong>{offering.faculty?.fullName || 'Unassigned'}</strong>
                        </span>
                      </div>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F]">
                        {offering.status}
                      </span>
                    </div>

                    {offering.assessments.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No itemized assessment records generated.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 text-[10px] font-black text-[#52665C] uppercase">
                              <th className="py-2 px-3">Assessment Code</th>
                              <th className="py-2 px-3">Name</th>
                              <th className="py-2 px-3">Type</th>
                              <th className="py-2 px-3">Max Marks</th>
                              <th className="py-2 px-3">Weightage</th>
                              <th className="py-2 px-3">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {offering.assessments.map((a) => (
                              <tr key={a.id}>
                                <td className="py-2.5 px-3 font-mono font-bold text-[#0E382F]">{a.code}</td>
                                <td className="py-2.5 px-3 font-bold text-slate-800">{a.name}</td>
                                <td className="py-2.5 px-3">
                                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                    a.type === 'CIE' ? 'bg-blue-50 text-blue-800' : 'bg-emerald-50 text-emerald-800'
                                  }`}>
                                    {a.type}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 font-semibold text-slate-700">{a.maxMarks} Marks</td>
                                <td className="py-2.5 px-3 font-semibold text-slate-700">{a.weightage}</td>
                                <td className="py-2.5 px-3">
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                    {a.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* TAB 4: COHORTS & FACULTY OFFERINGS                           */}
      {/* ============================================================ */}
      {activeTab === 'cohorts' && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
            
            <div className="border-b border-[#EEF3F0] pb-4">
              <h2 className="text-base font-black text-[#0E382F]">
                Course Offerings, Student Cohorts & Teaching Assignments
              </h2>
              <p className="text-xs text-[#52665C]">
                Active teaching sections and assigned instructors at Lovely Professional University.
              </p>
            </div>

            {course.offerings.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No active course offerings recorded in the database.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {course.offerings.map((o) => (
                  <div key={o.id} className="p-5 rounded-2xl bg-[#FAFBF9] border border-[#E4ECE7] space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="text-[10px] font-black uppercase text-[#52665C] block">
                          Academic Year {o.academicYear}
                        </span>
                        <h3 className="text-base font-black text-[#0E382F] mt-0.5">
                          Section {o.section} (Semester {o.semester})
                        </h3>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-[#E8F5EF] text-[#0E382F]">
                        {o.status}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#EEF3F0] space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#52665C]">Assigned Faculty:</span>
                        <strong className="text-[#0E382F]">{o.faculty?.fullName || 'Not Assigned'}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#52665C]">Faculty Email:</span>
                        <span className="text-slate-600 font-mono text-[11px]">{o.faculty?.email || '—'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#52665C]">Enrolled Students:</span>
                        <strong className="text-emerald-700">{o._count?.enrollments || 0} Students</strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#52665C]">Marks Records:</span>
                        <span className="text-slate-700 font-bold">{o._count?.studentMarks || 0} Marks Logged</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: DRAFT / EDIT COURSE OUTCOME                           */}
      {/* ============================================================ */}
      {isCoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5">
            
            <div className="flex items-center justify-between pb-3 border-b border-[#EEF3F0]">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#0E382F]" />
                <h3 className="text-base font-black text-[#0E382F]">
                  {editingCo ? `Edit Outcome: ${coCode}` : `Draft Outcome for ${course.code}`}
                </h3>
              </div>
              <button
                onClick={() => setIsCoModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCo} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-[#0E382F] mb-1">
                    Outcome Code *
                  </label>
                  <input
                    type="text"
                    value={coCode}
                    onChange={(e) => setCoCode(e.target.value.toUpperCase())}
                    disabled={Boolean(editingCo)}
                    required
                    placeholder="e.g. CO1"
                    className="w-full px-3 py-2 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs font-black text-[#0E382F] disabled:opacity-60 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-[#0E382F] mb-1">
                    Benchmark Target % *
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="100"
                    value={coBenchmark}
                    onChange={(e) => setCoBenchmark(e.target.value)}
                    required
                    placeholder="60"
                    className="w-full px-3 py-2 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs font-black text-[#0E382F]"
                  />
                  <span className="text-[10px] text-[#52665C]">Provisional setting</span>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-[#0E382F] mb-1">
                  Revised Bloom’s Taxonomy Cognitive Level *
                </label>
                <select
                  value={coBloom}
                  onChange={(e) => setCoBloom(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs font-bold text-[#0E382F]"
                >
                  {BLOOM_LEVELS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label} — {b.desc}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-black uppercase text-[#0E382F] mb-1">
                  Action-Oriented Outcome Statement *
                </label>
                <textarea
                  rows={4}
                  value={coDesc}
                  onChange={(e) => setCoDesc(e.target.value)}
                  placeholder="e.g. Analyze time and space complexity of sorting and graph algorithms under worst-case scenarios..."
                  required
                  className="w-full px-3 py-2 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs text-slate-800"
                />
                <span className="text-[10px] text-[#52665C] block mt-1">
                  Use active verbs (Analyze, Design, Evaluate, Formulate). Outcomes start in DRAFT status until approved by HOD.
                </span>
              </div>

              <div className="pt-3 border-t border-[#EEF3F0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCoModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCo}
                  className="px-5 py-2.5 rounded-xl bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-black transition disabled:opacity-50"
                >
                  {isSubmittingCo ? 'Saving...' : editingCo ? 'Update Outcome' : 'Save as Draft'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: HOD REVISION REQUEST WITH REVIEW NOTE                  */}
      {/* ============================================================ */}
      {revisionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] max-w-md w-full p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-base font-black text-[#0E382F]">
                  Request Revision for {revisionTarget.code}
                </h3>
                <span className="text-xs text-[#52665C]">HOD Quality Review Note</span>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Provide specific feedback to the course instructor on what needs improvement in this Course Outcome statement.
            </p>

            <textarea
              rows={3}
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="e.g. Action verb does not align with L4_ANALYZE. Please refine the statement to clearly assess complexity analysis..."
              required
              className="w-full px-3 py-2 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs text-slate-800"
            />

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                onClick={() => setRevisionTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRevisionRequest}
                disabled={isSubmittingRevision || !revisionNote.trim()}
                className="px-4 py-2 bg-amber-700 hover:bg-amber-800 text-white text-xs font-black rounded-xl transition shadow-xs disabled:opacity-50"
              >
                {isSubmittingRevision ? 'Returning...' : 'Send Revision Request'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
