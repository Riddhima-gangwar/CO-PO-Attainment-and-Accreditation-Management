'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Target,
  Plus,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  Layers,
  ArrowRight,
  Send,
  Lock,
  RotateCcw,
  Edit2,
  Filter,
  Search,
  ShieldCheck,
  CheckCheck,
  Eye,
  Building2,
  Info
} from 'lucide-react';

interface CourseOption {
  id: string;
  code: string;
  name: string;
  semester: number;
  credits: number;
  type: string;
  program: {
    code: string;
    name: string;
    departmentId: string;
    department?: {
      id: string;
      code: string;
      name: string;
    };
  };
}

interface CourseOutcomeItem {
  id: string;
  courseId: string;
  code: string;
  description: string;
  bloomLevel: string;
  targetPercentage: number;
  status: string;
  createdAt: string;
  course?: {
    id: string;
    code: string;
    name: string;
    semester: number;
    program?: {
      code: string;
      department?: {
        id: string;
        code: string;
        name: string;
      };
    };
  };
  _count?: {
    coPoMappings: number;
    assessmentQuestions: number;
  };
}

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  departmentId?: string | null;
}

const BLOOM_LEVELS = [
  { value: 'L1_REMEMBER', label: 'L1 Remember', color: 'bg-slate-100 text-slate-800' },
  { value: 'L2_UNDERSTAND', label: 'L2 Understand', color: 'bg-sky-50 text-sky-800' },
  { value: 'L3_APPLY', label: 'L3 Apply', color: 'bg-blue-50 text-blue-800' },
  { value: 'L4_ANALYZE', label: 'L4 Analyze', color: 'bg-indigo-50 text-indigo-800' },
  { value: 'L5_EVALUATE', label: 'L5 Evaluate', color: 'bg-purple-50 text-purple-800' },
  { value: 'L6_CREATE', label: 'L6 Create', color: 'bg-rose-50 text-rose-800' },
];

function CourseOutcomesContent() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get('courseId');

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || 'ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedBloom, setSelectedBloom] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [outcomes, setOutcomes] = useState<CourseOutcomeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Batch Selection (for HOD batch approvals)
  const [selectedOutcomeIds, setSelectedOutcomeIds] = useState<string[]>([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);

  // Feedback Toast
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Revision Modal State
  const [revisionTarget, setRevisionTarget] = useState<CourseOutcomeItem | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);

  // CO Edit/Draft Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOutcome, setEditingOutcome] = useState<CourseOutcomeItem | null>(null);
  const [modalCourseId, setModalCourseId] = useState('');
  const [modalCode, setModalCode] = useState('CO1');
  const [modalDesc, setModalDesc] = useState('');
  const [modalBloom, setModalBloom] = useState('L3_APPLY');
  const [modalBenchmark, setModalBenchmark] = useState('60');
  const [isSubmittingModal, setIsSubmittingModal] = useState(false);

  useEffect(() => {
    loadData();
  }, [selectedCourseId, selectedStatus]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [userRes, coursesRes, outcomesRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/courses'),
        fetch(`/api/co?${selectedCourseId !== 'ALL' ? `courseId=${selectedCourseId}` : ''}&status=${selectedStatus}`),
      ]);

      if (userRes.ok) {
        const u = await userRes.json();
        setCurrentUser(u.user);
      }

      if (coursesRes.ok) {
        const c = await coursesRes.json();
        setCourses(c.courses || []);
      }

      if (outcomesRes.ok) {
        const o = await outcomesRes.json();
        setOutcomes(o.courseOutcomes || []);
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Failed to load course outcomes data.');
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
  const isHod = userRole === 'HOD';
  const isFaculty = userRole === 'FACULTY';
  const isCoordinator = userRole === 'ACCREDITATION_COORDINATOR';
  const isAuditor = userRole === 'AUDITOR';

  // Bloom's Cognitive Distribution Summary
  const bloomDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      L1_REMEMBER: 0,
      L2_UNDERSTAND: 0,
      L3_APPLY: 0,
      L4_ANALYZE: 0,
      L5_EVALUATE: 0,
      L6_CREATE: 0,
    };

    outcomes.forEach((o) => {
      if (counts[o.bloomLevel] !== undefined) {
        counts[o.bloomLevel]++;
      }
    });

    const total = outcomes.length || 1;
    const higherOrderCount = (counts.L4_ANALYZE || 0) + (counts.L5_EVALUATE || 0) + (counts.L6_CREATE || 0);
    const higherOrderPercent = Math.round((higherOrderCount / total) * 100);

    return { counts, total: outcomes.length, higherOrderPercent };
  }, [outcomes]);

  // Filtered Outcomes List
  const filteredOutcomes = useMemo(() => {
    return outcomes.filter((o) => {
      if (selectedBloom !== 'ALL' && o.bloomLevel !== selectedBloom) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchCode = o.code.toLowerCase().includes(q);
        const matchDesc = o.description.toLowerCase().includes(q);
        const matchCourse = o.course?.code.toLowerCase().includes(q) || o.course?.name.toLowerCase().includes(q);
        if (!matchCode && !matchDesc && !matchCourse) return false;
      }
      return true;
    });
  }, [outcomes, selectedBloom, searchQuery]);

  // Single Action Handler
  const handleAction = async (coId: string, action: 'SUBMIT' | 'APPROVE' | 'LOCK', note?: string) => {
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
        showToast('error', data.error || `Failed to perform ${action}.`);
      } else {
        showToast('success', data.message || `Course Outcome status updated.`);
        loadData();
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error.');
    }
  };

  // Batch Approval for HOD / Super Admin
  const handleBatchApprove = async () => {
    if (selectedOutcomeIds.length === 0) return;
    setIsBatchProcessing(true);

    try {
      let approvedCount = 0;
      for (const id of selectedOutcomeIds) {
        const res = await fetch('/api/co', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, action: 'APPROVE' }),
        });
        if (res.ok) approvedCount++;
      }

      showToast('success', `Batch approved ${approvedCount} Course Outcomes.`);
      setSelectedOutcomeIds([]);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('error', 'Error executing batch approval.');
    } finally {
      setIsBatchProcessing(false);
    }
  };

  const handleConfirmRevision = async () => {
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
        showToast('success', `Returned ${revisionTarget.code} for revision.`);
        setRevisionTarget(null);
        setRevisionNote('');
        loadData();
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error.');
    } finally {
      setIsSubmittingRevision(false);
    }
  };

  const handleOpenNewDraft = () => {
    setEditingOutcome(null);
    setModalCourseId(courses[0]?.id || '');
    setModalCode('CO1');
    setModalDesc('');
    setModalBloom('L3_APPLY');
    setModalBenchmark('60');
    setIsModalOpen(true);
  };

  const handleOpenEditDraft = (co: CourseOutcomeItem) => {
    setEditingOutcome(co);
    setModalCourseId(co.courseId);
    setModalCode(co.code);
    setModalDesc(co.description);
    setModalBloom(co.bloomLevel);
    setModalBenchmark(co.targetPercentage.toString());
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalDesc.trim()) {
      showToast('error', 'Outcome statement cannot be empty.');
      return;
    }

    setIsSubmittingModal(true);

    try {
      if (editingOutcome) {
        const res = await fetch('/api/co', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingOutcome.id,
            description: modalDesc.trim(),
            bloomLevel: modalBloom,
            targetPercentage: parseFloat(modalBenchmark) || 60.0,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          showToast('error', data.error || 'Failed to update Course Outcome.');
        } else {
          showToast('success', `Course Outcome ${modalCode} updated.`);
          setIsModalOpen(false);
          loadData();
        }
      } else {
        const res = await fetch('/api/co', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: modalCourseId,
            code: modalCode,
            description: modalDesc.trim(),
            bloomLevel: modalBloom,
            targetPercentage: parseFloat(modalBenchmark) || 60.0,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          showToast('error', data.error || 'Failed to create Course Outcome.');
        } else {
          showToast('success', `Created draft ${data.courseOutcome.code}.`);
          setIsModalOpen(false);
          loadData();
        }
      }
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error.');
    } finally {
      setIsSubmittingModal(false);
    }
  };

  const toggleSelectOutcome = (id: string) => {
    setSelectedOutcomeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      
      {/* Toast Notification */}
      {feedback && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border animate-in fade-in slide-in-from-bottom-2 duration-150 ${
          feedback.type === 'success'
            ? 'bg-[#1E293B] text-white border-slate-700'
            : 'bg-rose-900 text-white border-rose-700'
        }`}>
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HEADER: Course Outcomes Studio Hub                     */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
            <Building2 className="w-3.5 h-3.5 text-[#233876]" />
            <span>Lovely Professional University • OBE Outcome Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Course Outcomes Governance &amp; Approval Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
            Formulate, review, and approve action-oriented Course Outcomes (COs) mapped to the Revised Bloom’s Taxonomy. Review submission queues, inspect cognitive level distributions, and manage controlled outcome records.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {(isSuperAdmin || isHod || isFaculty) && (
            <button
              onClick={handleOpenNewDraft}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94E1B] text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Draft New Outcome</span>
            </button>
          )}

          {isCoordinator && (
            <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Accreditation Verification Mode</span>
            </div>
          )}

          {isAuditor && (
            <div className="px-4 py-2 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-700 flex items-center gap-1.5">
              <Lock className="w-4 h-4" />
              <span>Auditor Read-Only Inspection</span>
            </div>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. BLOOM'S TAXONOMY DISTRIBUTION WIDGET                   */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#233876]"></span>
              Revised Bloom’s Cognitive Domain Distribution
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total Active Outcomes: <strong>{bloomDistribution.total}</strong> • Higher-Order Cognitive Skills (L4–L6): <strong className="text-[#233876]">{bloomDistribution.higherOrderPercent}%</strong>
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
            NBA Recommended Target: ≥ 40% Higher Order (L4-L6)
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {BLOOM_LEVELS.map((b) => {
            const count = (bloomDistribution.counts as any)[b.value] || 0;
            const pct = bloomDistribution.total > 0 ? Math.round((count / bloomDistribution.total) * 100) : 0;
            const isSelected = selectedBloom === b.value;
            return (
              <div 
                key={b.value}
                onClick={() => setSelectedBloom(selectedBloom === b.value ? 'ALL' : b.value)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-[#233876] text-white border-[#233876] shadow-xs ring-2 ring-[#233876]/20'
                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                <span className={`text-xs font-bold uppercase block ${isSelected ? 'text-white' : 'text-slate-500'}`}>
                  {b.label}
                </span>
                <div className="text-xl font-black mt-1 font-mono">
                  {count} <span className={`text-xs font-semibold ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>({pct}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. FILTER CONTROLS & BATCH ACTIONS                        */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search outcome statement, code or course..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#233876]/20 focus:border-[#233876]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            {/* Course Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Course:</span>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
              >
                <option value="ALL">All Courses ({courses.length})</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Pending Approval (SUBMITTED)</option>
                <option value="DRAFT">Drafts</option>
                <option value="APPROVED">Approved / Active</option>
                <option value="REVISION_REQUESTED">Revision Requested</option>
                <option value="LOCKED">Locked</option>
              </select>
            </div>
          </div>
        </div>

        {/* HOD Batch Approval Toolbar */}
        {(isHod || isSuperAdmin) && selectedOutcomeIds.length > 0 && (
          <div className="p-3 bg-slate-100 border border-slate-300 rounded-xl flex items-center justify-between animate-in fade-in">
            <span className="text-xs font-bold text-slate-800">
              {selectedOutcomeIds.length} outcomes selected for batch endorsement
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSelectedOutcomeIds([])}
                className="px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
              >
                Clear Selection
              </button>
              <button
                onClick={handleBatchApprove}
                disabled={isBatchProcessing}
                className="px-4 py-1.5 bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>{isBatchProcessing ? 'Approving...' : 'Approve Selected Outcomes'}</span>
              </button>
            </div>
          </div>
        )}

      </div>

      {/* ========================================================= */}
      {/* 4. OUTCOMES QUEUE / TABLE                                 */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Outcome Statements Ledger ({filteredOutcomes.length} Outcomes)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review CO formulation quality, cognitive domain alignment, and approval states.
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-bold text-slate-500">Loading outcomes ledger...</p>
          </div>
        ) : filteredOutcomes.length === 0 ? (
          <div className="py-16 text-center space-y-3 max-w-sm mx-auto">
            <Target className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-sm font-black text-slate-900">No outcomes match your filter</h3>
            <p className="text-xs text-slate-500">
              Try adjusting the course filter or status dropdown to inspect outcomes.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50/50">
                  {(isHod || isSuperAdmin) && <th className="py-3 px-3 w-8"></th>}
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">CO Code</th>
                  <th className="py-3 px-4">Bloom Level</th>
                  <th className="py-3 px-4">Action-Oriented Statement</th>
                  <th className="py-3 px-4">Benchmark</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOutcomes.map((co) => {
                  const isSubmitted = co.status === 'SUBMITTED';
                  const isApproved = co.status === 'APPROVED' || co.status === 'ACTIVE';
                  const isDraft = co.status === 'DRAFT' || co.status === 'REVISION_REQUESTED';
                  const isLocked = co.status === 'LOCKED';

                  return (
                    <tr key={co.id} className="hover:bg-slate-50/70 transition">
                      {(isHod || isSuperAdmin) && (
                        <td className="py-3.5 px-3">
                          {isSubmitted && (
                            <input
                              type="checkbox"
                              checked={selectedOutcomeIds.includes(co.id)}
                              onChange={() => toggleSelectOutcome(co.id)}
                              className="w-4 h-4 rounded text-[#233876] focus:ring-[#233876]"
                            />
                          )}
                        </td>
                      )}

                      <td className="py-3.5 px-4 font-black text-[#233876] font-mono">
                        <Link href={`/courses/${co.courseId}`} className="hover:underline">
                          {co.course?.code || 'CS301'}
                        </Link>
                      </td>

                      <td className="py-3.5 px-4 font-black text-slate-900 font-mono">
                        {co.code}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200">
                          {BLOOM_LEVELS.find((b) => b.value === co.bloomLevel)?.label || co.bloomLevel}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 max-w-md leading-relaxed">
                        {co.description}
                      </td>

                      <td className="py-3.5 px-4 font-black text-slate-900 font-mono">
                        {co.targetPercentage}%
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                          isApproved ? 'bg-emerald-50 text-emerald-800 border-emerald-200' :
                          isSubmitted ? 'bg-blue-50 text-blue-800 border-blue-200' :
                          isLocked ? 'bg-purple-50 text-purple-800 border-purple-200' :
                          co.status === 'REVISION_REQUESTED' ? 'bg-rose-50 text-rose-800 border-rose-200' :
                          'bg-amber-50 text-amber-800 border-amber-200'
                        }`}>
                          {co.status === 'ACTIVE' ? 'APPROVED' : co.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Faculty: Submit draft */}
                          {isDraft && (isFaculty || isHod || isSuperAdmin) && (
                            <>
                              <button
                                onClick={() => handleOpenEditDraft(co)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                                title="Edit Draft"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleAction(co.id, 'SUBMIT')}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="w-3 h-3" /> Submit
                              </button>
                            </>
                          )}

                          {/* HOD / Super Admin: Approve or Revision */}
                          {isSubmitted && (isHod || isSuperAdmin) && (
                            <>
                              <button
                                onClick={() => {
                                  setRevisionTarget(co);
                                  setRevisionNote('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 text-xs font-bold cursor-pointer"
                              >
                                Revise
                              </button>
                              <button
                                onClick={() => handleAction(co.id, 'APPROVE')}
                                className="px-3 py-1 rounded-lg bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold cursor-pointer"
                              >
                                Approve
                              </button>
                            </>
                          )}

                          {/* HOD / Super Admin: Lock for Semester */}
                          {isApproved && !isLocked && (isHod || isSuperAdmin) && (
                            <button
                              onClick={() => handleAction(co.id, 'LOCK')}
                              className="p-1.5 text-purple-700 hover:bg-purple-50 rounded-lg cursor-pointer"
                              title="Lock outcome for semester"
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <Link
                            href={`/courses/${co.courseId}`}
                            className="p-1.5 text-slate-400 hover:text-[#233876] rounded-lg"
                            title="Open Course Master Dossier"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </Link>

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* ============================================================ */}
      {/* MODAL: CREATE / EDIT DRAFT                                   */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#233876]" />
                <h3 className="text-base font-black text-slate-900">
                  {editingOutcome ? `Edit Outcome: ${modalCode}` : 'Draft New Course Outcome'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              
              {!editingOutcome && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Select Target Course *
                  </label>
                  <select
                    value={modalCourseId}
                    onChange={(e) => setModalCourseId(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} - {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Outcome Code *
                  </label>
                  <input
                    type="text"
                    value={modalCode}
                    onChange={(e) => setModalCode(e.target.value.toUpperCase())}
                    disabled={Boolean(editingOutcome)}
                    required
                    placeholder="e.g. CO1"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 disabled:opacity-60 uppercase font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Benchmark Target % *
                  </label>
                  <input
                    type="number"
                    min="30"
                    max="100"
                    value={modalBenchmark}
                    onChange={(e) => setModalBenchmark(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Revised Bloom’s Taxonomy Cognitive Level *
                </label>
                <select
                  value={modalBloom}
                  onChange={(e) => setModalBloom(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                >
                  {BLOOM_LEVELS.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Action-Oriented Outcome Statement *
                </label>
                <textarea
                  rows={4}
                  value={modalDesc}
                  onChange={(e) => setModalDesc(e.target.value)}
                  placeholder="e.g. Analyze time and space complexity of sorting and graph algorithms under worst-case scenarios..."
                  required
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                />
                <span className="text-[11px] text-slate-500 block mt-1">
                  Use active measurable verbs. Outcomes remain DRAFT until submitted and approved by HOD.
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingModal}
                  className="px-5 py-2.5 rounded-xl bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {isSubmittingModal ? 'Saving...' : editingOutcome ? 'Update Outcome' : 'Save as Draft'}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <RotateCcw className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Request Revision for {revisionTarget.code}
                </h3>
                <span className="text-xs text-slate-500">HOD Quality Review Note</span>
              </div>
            </div>

            <p className="text-xs text-slate-600">
              Provide actionable guidance to the instructor on refining this outcome statement.
            </p>

            <textarea
              rows={3}
              value={revisionNote}
              onChange={(e) => setRevisionNote(e.target.value)}
              placeholder="e.g. Cognitive verb does not reflect L4_ANALYZE. Please reformulate with clear algorithmic evaluation criteria..."
              required
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
            />

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                onClick={() => setRevisionTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRevision}
                disabled={isSubmittingRevision || !revisionNote.trim()}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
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

export default function CourseOutcomesPage() {
  return (
    <Suspense fallback={
      <div className="py-24 text-center space-y-3 font-sans">
        <div className="w-10 h-10 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-xs font-bold text-slate-500">Loading Course Outcomes Hub...</p>
      </div>
    }>
      <CourseOutcomesContent />
    </Suspense>
  );
}