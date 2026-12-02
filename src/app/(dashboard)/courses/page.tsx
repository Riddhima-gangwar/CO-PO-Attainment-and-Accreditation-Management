'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  X,
  Target,
  Clock,
  Layers,
  ChevronRight,
  Sparkles,
  Archive,
  Edit2,
  Building2,
  GraduationCap,
  Eye,
  RefreshCw,
  FolderTree,
  AlertTriangle,
  Info,
  Users,
  ShieldCheck,
  BarChart4,
  Trash2
} from 'lucide-react';

function formatBloomLevel(level?: string | null): string {
  if (!level) return '—';
  const map: Record<string, string> = {
    L1_REMEMBER: 'Remember (L1)',
    L2_UNDERSTAND: 'Understand (L2)',
    L3_APPLY: 'Apply (L3)',
    L4_ANALYZE: 'Analyze (L4)',
    L5_EVALUATE: 'Evaluate (L5)',
    L6_CREATE: 'Create (L6)',
  };
  return map[level.toUpperCase()] || level;
}

interface CourseOutcomeRecord {
  id: string;
  code: string;
  description: string;
  bloomLevel: string;
  targetPercentage: number;
}

interface FacultyOption {
  id: string;
  fullName: string;
  email: string;
}

interface CourseOfferingSummary {
  id: string;
  section: string;
  academicYear: string;
  faculty: {
    id: string;
    fullName: string;
  } | null;
  enrolledCount: number;
}

interface CourseItem {
  id: string;
  programId: string;
  regulationId?: string | null;
  code: string;
  title?: string;
  name: string;
  semester: number;
  credits: number;
  courseType?: string;
  lectureHours: number;
  tutorialHours: number;
  practicalHours: number;
  type: string;
  isElective: boolean;
  description?: string | null;
  status: string;
  coCount?: number;
  mappedCoCount?: number;
  offerings?: CourseOfferingSummary[];
  readinessStatus?: 'READY' | 'PARTIAL' | 'SETUP_NEEDED';
  program: {
    id: string;
    name: string;
    code: string;
    departmentId: string;
    department?: {
      id: string;
      name: string;
      code: string;
    };
  };
  regulation?: {
    id: string;
    code: string;
    name: string;
  } | null;
  _count?: {
    courseOutcomes: number;
    offerings: number;
  };
}

interface CourseSummary {
  totalCourses: number;
  totalCredits: number;
  accreditationReadyCount: number;
  missingCosCount: number;
}

interface DepartmentOption {
  id: string;
  name: string;
  code: string;
}

interface ProgramOption {
  id: string;
  name: string;
  code: string;
  departmentId: string;
}

interface RegulationOption {
  id: string;
  name: string;
  code: string;
  programId: string;
}

interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  departmentId?: string | null;
}

export default function CoursesPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [summary, setSummary] = useState<CourseSummary>({
    totalCourses: 0,
    totalCredits: 0,
    accreditationReadyCount: 0,
    missingCosCount: 0,
  });
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [regulations, setRegulations] = useState<RegulationOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [readinessFilter, setReadinessFilter] = useState<'ALL' | 'READY' | 'PARTIAL' | 'SETUP_NEEDED'>('ALL');
  const [selectedDept, setSelectedDept] = useState('ALL');
  const [selectedProgram, setSelectedProgram] = useState('ALL');
  const [selectedRegulation, setSelectedRegulation] = useState('ALL');
  const [selectedSemester, setSelectedSemester] = useState('ALL');
  const [selectedType, setSelectedType] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'ARCHIVED' | 'ALL'>('ACTIVE');

  // Modals & Feedback
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Archive confirmation modal
  const [archiveTarget, setArchiveTarget] = useState<CourseItem | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);

  // Manage COs Drawer State
  const [coDrawerCourse, setCoDrawerCourse] = useState<CourseItem | null>(null);
  const [courseOutcomes, setCourseOutcomes] = useState<CourseOutcomeRecord[]>([]);
  const [isLoadingCos, setIsLoadingCos] = useState(false);
  const [isSavingCo, setIsSavingCo] = useState(false);
  const [coFormCode, setCoFormCode] = useState('CO1');
  const [coFormBloom, setCoFormBloom] = useState('L3_APPLY');
  const [coFormDesc, setCoFormDesc] = useState('');

  // Assign Faculty Section Modal State
  const [sectionModalCourse, setSectionModalCourse] = useState<CourseItem | null>(null);
  const [courseOfferings, setCourseOfferings] = useState<any[]>([]);
  const [deptFacultyList, setDeptFacultyList] = useState<FacultyOption[]>([]);
  const [deptStudents, setDeptStudents] = useState<Array<{ id: string; rollNumber: string; fullName: string; email?: string | null }>>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [newStuRoll, setNewStuRoll] = useState('');
  const [newStuName, setNewStuName] = useState('');
  const [isLoadingOfferings, setIsLoadingOfferings] = useState(false);
  const [isSavingSection, setIsSavingSection] = useState(false);
  const [secFormSection, setSecFormSection] = useState('A');
  const [secFormYear, setSecFormYear] = useState('2024-2025');
  const [secFormFacultyId, setSecFormFacultyId] = useState('');

  // Form Fields
  const [formProgId, setFormProgId] = useState('');
  const [formRegId, setFormRegId] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formSemester, setFormSemester] = useState('3');
  const [formCredits, setFormCredits] = useState('4.0');
  const [formType, setFormType] = useState('THEORY');
  const [formL, setFormL] = useState('3');
  const [formT, setFormT] = useState('1');
  const [formP, setFormP] = useState('0');
  const [formIsElective, setFormIsElective] = useState(false);
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    loadInitialData();
  }, [statusFilter, selectedDept]);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);
      const deptParam = selectedDept !== 'ALL' ? `&departmentId=${encodeURIComponent(selectedDept)}` : '';
      const [userRes, deptsRes, progsRes, regsRes, coursesRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/departments'),
        fetch('/api/programs'),
        fetch('/api/academic-regulations'),
        fetch(`/api/courses?status=${statusFilter}${deptParam}`, { cache: 'no-store' }),
      ]);

      if (userRes.ok) {
        const userData = await userRes.json();
        setCurrentUser(userData.user);
      }

      if (deptsRes.ok) {
        const deptsData = await deptsRes.json();
        setDepartments(deptsData.departments || []);
      }

      if (progsRes.ok) {
        const progsData = await progsRes.json();
        setPrograms(progsData.programs || []);
      }

      if (regsRes.ok) {
        const regsData = await regsRes.json();
        setRegulations(regsData.regulations || []);
      }

      if (!coursesRes.ok) {
        const errData = await coursesRes.json().catch(() => ({}));
        throw new Error(errData?.error || 'Failed to load live course catalog');
      }

      const coursesData = await coursesRes.json();
      setCourses(coursesData.courses || []);
      if (coursesData.summary) {
        setSummary(coursesData.summary);
      }
    } catch (err: any) {
      console.error('Failed to load catalog data', err);
      setLoadError(err?.message || 'Failed to load live catalog from database.');
    } finally {
      setIsLoading(false);
    }
  };

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  // Filtered Programs based on Department Selection
  const availablePrograms = useMemo(() => {
    if (selectedDept === 'ALL') return programs;
    return programs.filter((p) => p.departmentId === selectedDept);
  }, [programs, selectedDept]);

  // Filtered Regulations based on Program Selection
  const availableRegulations = useMemo(() => {
    if (selectedProgram === 'ALL') return regulations;
    return regulations.filter((r) => r.programId === selectedProgram);
  }, [regulations, selectedProgram]);

  // Permissions
  const userRole = currentUser?.role || 'AUDITOR';
  const canAddCourse = userRole === 'SUPER_ADMIN' || userRole === 'HOD';

  const canEditCourse = (c: CourseItem) => {
    if (userRole === 'SUPER_ADMIN') return true;
    if (userRole === 'HOD' && currentUser?.departmentId === c.program.departmentId) return true;
    return false;
  };

  // Open modal for Create
  const handleOpenAddModal = () => {
    setIsEditMode(false);
    setEditingCourseId(null);
    setFormError('');
    setFormProgId(programs[0]?.id || '');
    setFormRegId(regulations[0]?.id || '');
    setFormCode('');
    setFormName('');
    setFormSemester('3');
    setFormCredits('4.0');
    setFormType('THEORY');
    setFormL('3');
    setFormT('1');
    setFormP('0');
    setFormIsElective(false);
    setFormDescription('');
    setIsModalOpen(true);
  };

  // Open modal for Edit
  const handleOpenEditModal = (c: CourseItem) => {
    setIsEditMode(true);
    setEditingCourseId(c.id);
    setFormError('');
    setFormProgId(c.programId);
    setFormRegId(c.regulationId || '');
    setFormCode(c.code);
    setFormName(c.name);
    setFormSemester(c.semester.toString());
    setFormCredits(c.credits.toString());
    setFormType(c.type);
    setFormL(c.lectureHours.toString());
    setFormT(c.tutorialHours.toString());
    setFormP(c.practicalHours.toString());
    setFormIsElective(c.isElective);
    setFormDescription(c.description || '');
    setIsModalOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cred = parseFloat(formCredits);
    if (isNaN(cred) || cred <= 0) {
      setFormError('Credits must be an explicit positive number (e.g. 4.0, 3.0, 1.5)');
      return;
    }

    if (!formCode.trim() || !formName.trim() || !formProgId) {
      setFormError('Please fill in all mandatory course fields.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditMode && editingCourseId) {
        // Edit course
        const res = await fetch(`/api/courses/${editingCourseId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            semester: parseInt(formSemester, 10),
            credits: cred,
            lectureHours: parseInt(formL, 10) || 0,
            tutorialHours: parseInt(formT, 10) || 0,
            practicalHours: parseInt(formP, 10) || 0,
            type: formType,
            isElective: formIsElective,
            description: formDescription.trim(),
            regulationId: formRegId || null,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || 'Failed to update course.');
          setIsSubmitting(false);
          return;
        }

        showToast('success', `Course "${formCode}" updated successfully.`);
      } else {
        // Create course
        const res = await fetch('/api/courses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            programId: formProgId,
            regulationId: formRegId || null,
            code: formCode.trim().toUpperCase(),
            name: formName.trim(),
            semester: parseInt(formSemester, 10),
            credits: cred,
            lectureHours: parseInt(formL, 10) || 0,
            tutorialHours: parseInt(formT, 10) || 0,
            practicalHours: parseInt(formP, 10) || 0,
            type: formType,
            isElective: formIsElective,
            description: formDescription.trim(),
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setFormError(data.error || 'Failed to create course.');
          setIsSubmitting(false);
          return;
        }

        showToast('success', `Course "${formCode}" created successfully.`);
      }

      setIsModalOpen(false);
      loadInitialData();
    } catch (err) {
      console.error(err);
      setFormError('Network communication error while saving course.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmArchive = async () => {
    if (!archiveTarget) return;
    setIsArchiving(true);

    try {
      const res = await fetch(`/api/courses/${archiveTarget.id}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        showToast('error', data.error || 'Failed to archive course.');
      } else {
        showToast('success', data.message || `Course ${archiveTarget.code} archived successfully.`);
      }

      setArchiveTarget(null);
      loadInitialData();
    } catch (err) {
      console.error(err);
      showToast('error', 'Network error during course archive operation.');
    } finally {
      setIsArchiving(false);
    }
  };

  // Manage COs Drawer Handlers
  const handleOpenCoDrawer = async (course: CourseItem) => {
    setCoDrawerCourse(course);
    setCoFormDesc('');
    setIsLoadingCos(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/outcomes`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load COs');
      const list: CourseOutcomeRecord[] = data.outcomes || [];
      setCourseOutcomes(list);
      setCoFormCode(`CO${list.length + 1}`);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to load Course Outcomes.');
    } finally {
      setIsLoadingCos(false);
    }
  };

  const handleAutoGenerateCos = async () => {
    if (!coDrawerCourse) return;
    setIsSavingCo(true);
    try {
      const res = await fetch(`/api/courses/${coDrawerCourse.id}/outcomes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ autoGenerate: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to generate COs');
      setCourseOutcomes(data.outcomes || []);
      setCoFormCode(`CO${(data.outcomes?.length || 0) + 1}`);
      showToast('success', `Generated CO1–CO5 for ${coDrawerCourse.code}.`);
      loadInitialData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error generating COs');
    } finally {
      setIsSavingCo(false);
    }
  };

  const handleAddSingleCo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coDrawerCourse || !coFormDesc.trim()) return;
    setIsSavingCo(true);
    try {
      const res = await fetch(`/api/courses/${coDrawerCourse.id}/outcomes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: coFormCode.trim().toUpperCase(),
          bloomLevel: coFormBloom,
          description: coFormDesc.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to add CO');
      const updated = [...courseOutcomes, data.outcome].sort((a, b) =>
        a.code.localeCompare(b.code, undefined, { numeric: true })
      );
      setCourseOutcomes(updated);
      setCoFormCode(`CO${updated.length + 1}`);
      setCoFormDesc('');
      showToast('success', `${data.outcome.code} added to ${coDrawerCourse.code}.`);
      loadInitialData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error adding CO');
    } finally {
      setIsSavingCo(false);
    }
  };

  const handleDeleteCo = async (outcomeId: string) => {
    if (!coDrawerCourse) return;
    setIsSavingCo(true);
    try {
      const res = await fetch(
        `/api/courses/${coDrawerCourse.id}/outcomes?outcomeId=${encodeURIComponent(outcomeId)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Cannot delete CO');
      setCourseOutcomes((prev) => prev.filter((o) => o.id !== outcomeId));
      showToast('success', 'Course Outcome removed.');
      loadInitialData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error deleting CO');
    } finally {
      setIsSavingCo(false);
    }
  };

  // Assign Faculty Section Modal Handlers
  const handleOpenSectionModal = async (course: CourseItem) => {
    setSectionModalCourse(course);
    setSecFormSection('A');
    setSecFormFacultyId('');
    setIsLoadingOfferings(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/offerings`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load offerings');
      setCourseOfferings(data.offerings || []);
      setDeptFacultyList(data.facultyList || []);
      const stuList = data.departmentStudents || [];
      setDeptStudents(stuList);
      setSelectedStudentIds(stuList.map((s: { id: string }) => s.id));
      setNewStuRoll('');
      setNewStuName('');
      if (data.facultyList?.[0]?.id) {
        setSecFormFacultyId(data.facultyList[0].id);
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to load section options.');
    } finally {
      setIsLoadingOfferings(false);
    }
  };

  const handleAssignSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionModalCourse) return;
    setIsSavingSection(true);
    try {
      const res = await fetch(`/api/courses/${sectionModalCourse.id}/offerings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          section: secFormSection,
          academicYear: secFormYear,
          facultyId: secFormFacultyId || null,
          studentIds: selectedStudentIds,
          newStudent:
            newStuRoll.trim() && newStuName.trim()
              ? { rollNumber: newStuRoll.trim(), fullName: newStuName.trim() }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to assign section');
      setCourseOfferings((prev) => [...prev, data.offering]);
      showToast('success', `Section ${secFormSection} assigned for ${sectionModalCourse.code}.`);
      setSectionModalCourse(null);
      loadInitialData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error assigning section');
    } finally {
      setIsSavingSection(false);
    }
  };

  const totalCount = courses.length;
  const readyCount = courses.filter((c) => c.readinessStatus === 'READY').length;
  const partialCount = courses.filter((c) => c.readinessStatus === 'PARTIAL').length;
  const missingCosCount = courses.filter((c) => {
    const coCount = c.coCount ?? c._count?.courseOutcomes ?? 0;
    return (c.readinessStatus || (coCount === 0 ? 'SETUP_NEEDED' : 'PARTIAL')) === 'SETUP_NEEDED';
  }).length;

  // Client-side filtering across dynamic DB records
  const filteredCourses = courses.filter((c) => {
    if (userRole === 'FACULTY') {
      const assignedToMe = c.offerings?.some((o) => o.faculty?.id === currentUser?.id);
      if (!assignedToMe) return false;
    }
    const coCount = c.coCount ?? c._count?.courseOutcomes ?? 0;
    const status = c.readinessStatus || (coCount === 0 ? 'SETUP_NEEDED' : 'PARTIAL');
    if (readinessFilter === 'READY' && status !== 'READY') return false;
    if (readinessFilter === 'PARTIAL' && status !== 'PARTIAL') return false;
    if (readinessFilter === 'SETUP_NEEDED' && status !== 'SETUP_NEEDED') return false;
    if (selectedProgram !== 'ALL' && c.programId !== selectedProgram) return false;
    if (selectedRegulation !== 'ALL' && c.regulationId !== selectedRegulation) return false;
    if (selectedSemester !== 'ALL' && c.semester.toString() !== selectedSemester) return false;
    if (selectedType !== 'ALL' && c.type !== selectedType) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchCode = c.code.toLowerCase().includes(q);
      const matchName = (c.title || c.name).toLowerCase().includes(q);
      if (!matchCode && !matchName) return false;
    }

    return true;
  });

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
      {/* 1. COMMAND HEADER & PLAIN-ENGLISH GUIDE STRIP             */}
      {/* ========================================================= */}
      {loadError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-900">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <div className="text-sm font-black">Unable to load Course Catalog</div>
              <div className="text-xs font-medium text-rose-700">{loadError}</div>
            </div>
          </div>
          <button
            onClick={loadInitialData}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
              <Building2 className="w-3.5 h-3.5 text-[#233876]" />
              <span>Curriculum &amp; Outcome Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Department Course Catalog &amp; OBE Readiness
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={loadInitialData}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Sync Catalog</span>
            </button>

            {canAddCourse && (
              <button
                onClick={handleOpenAddModal}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94E1B] text-white text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-white" />
                <span>Add New Course</span>
              </button>
            )}
          </div>
        </div>

        {/* Plain-English 1-Line Guide Strip */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium">
          Manage department courses, assign faculty sections, and configure Course Outcomes (CO1–CO5) for NBA accreditation.
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. 4 VITAL KPI CARDS                                      */}
      {/* ========================================================= */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 animate-pulse">
              <div className="h-3.5 w-28 bg-slate-200 rounded" />
              <div className="h-8 w-24 bg-slate-200 rounded-lg" />
              <div className="h-3 w-36 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Total Courses</span>
              <span className="p-2 rounded-xl bg-blue-50 text-[#233876]">
                <BookOpen className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-2">{summary.totalCourses}</div>
            <div className="text-xs font-medium text-slate-500 mt-1">Department curriculum catalog</div>
          </div>

          <div className="bg-white rounded-2xl border-t-4 border-t-[#F15A24] border-x border-b border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Total Credits</span>
              <span className="p-2 rounded-xl bg-orange-50 text-[#F15A24]">
                <Layers className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-2">{summary.totalCredits}</div>
            <div className="text-xs font-medium text-slate-500 mt-1">Combined academic weight</div>
          </div>

          <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">OBE Ready Courses</span>
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
                <ShieldCheck className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-black text-emerald-700 mt-2">
              {summary.accreditationReadyCount}{' '}
              <span className="text-base font-bold text-slate-500">/ {summary.totalCourses}</span>
            </div>
            <div className="text-xs font-medium text-slate-500 mt-1">COs + PO Map + Faculty ready</div>
          </div>

          <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Needs CO Setup</span>
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <div className="text-3xl font-black text-amber-700 mt-2">{summary.missingCosCount}</div>
            <div className="text-xs font-medium text-slate-500 mt-1">Courses with 0 Course Outcomes</div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. FILTER BAR & VISUAL-FIRST COURSE CATALOG               */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        
        {/* Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'ALL', label: `All (${totalCount})` },
              { key: 'READY', label: `Ready (${readyCount})` },
              { key: 'PARTIAL', label: `Partial (${partialCount})` },
              { key: 'SETUP_NEEDED', label: `Needs COs (${missingCosCount})` },
            ].map((pill) => (
              <button
                key={pill.key}
                onClick={() => setReadinessFilter(pill.key as 'ALL' | 'READY' | 'PARTIAL' | 'SETUP_NEEDED')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  readinessFilter === pill.key
                    ? pill.key === 'READY'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : pill.key === 'PARTIAL'
                        ? 'bg-[#233876] text-white border-[#233876]'
                        : pill.key === 'SETUP_NEEDED'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {pill.label}
              </button>
            ))}

            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>

            {(userRole === 'SUPER_ADMIN' || userRole === 'INSTITUTION_ADMIN') && departments.length > 0 && (
              <select
                value={selectedDept}
                onChange={(e) => {
                  setSelectedDept(e.target.value);
                  setSelectedProgram('ALL');
                }}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="relative w-full xl:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search course code or title..."
              className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Visual-First Course List/Grid (Zero Horizontal Scroll) */}
        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-20 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-14 text-center space-y-2 px-4">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <div className="text-sm font-black text-slate-900">No courses match your filters</div>
            <div className="text-xs font-medium text-slate-500">
              Adjust your readiness filter, semester, or search query.
            </div>
          </div>
        ) : (
          <div>
            {/* Subtle Column Header Strip */}
            <div className="hidden lg:grid lg:grid-cols-12 px-6 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-50/80 border-b border-slate-200/70">
              <div className="lg:col-span-5">Course &amp; Credits</div>
              <div className="lg:col-span-3">Faculty &amp; Section</div>
              <div className="lg:col-span-2">OBE Setup Progress</div>
              <div className="lg:col-span-2 text-right">Status &amp; Actions</div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredCourses.map((c) => {
                const coCount = c.coCount ?? c._count?.courseOutcomes ?? 0;
                const mappedCoCount = c.mappedCoCount ?? 0;
                const offerings = c.offerings ?? [];
                const primaryOffering = offerings.find((o) => o.faculty) || offerings[0] || null;
                const readiness = c.readinessStatus || (coCount === 0 ? 'SETUP_NEEDED' : 'PARTIAL');

                return (
                  <div
                    key={c.id}
                    className="px-6 py-5 hover:bg-slate-50/70 transition grid grid-cols-1 lg:grid-cols-12 gap-4 items-center"
                  >
                    {/* 1. Course & Credits */}
                    <div className="lg:col-span-5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-[#233876] text-white text-xs font-black tracking-wide">
                          {c.code}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold">
                          Sem {c.semester} • {c.credits} Credits
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#233876] border border-blue-200 text-xs font-bold">
                          {c.courseType || c.type}
                        </span>
                      </div>
                      <Link
                        href={`/courses/${c.id}`}
                        className="block text-[15px] font-semibold text-slate-900 leading-snug mt-1.5 hover:text-[#F15A24] transition truncate"
                      >
                        {c.title || c.name}
                      </Link>
                    </div>

                    {/* 2. Faculty & Section */}
                    <div className="lg:col-span-3 flex flex-wrap items-center gap-2">
                      {primaryOffering?.faculty ? (
                        <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                          <Users className="w-3.5 h-3.5 text-[#233876] shrink-0" />
                          <span className="truncate">
                            {primaryOffering.faculty.fullName} • Sec {primaryOffering.section}
                            {offerings.length > 1 ? ` (+${offerings.length - 1})` : ''}
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Unassigned</span>
                        </span>
                      )}
                    </div>

                    {/* 3. OBE Setup Progress */}
                    <div className="lg:col-span-2 flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-black border ${
                          coCount >= 5
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : coCount > 0
                              ? 'bg-blue-50 text-[#233876] border-blue-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        COs: {coCount}/5
                      </span>
                      {mappedCoCount > 0 ? (
                        <Link
                          href={`/co-po-mapping?courseId=${c.id}`}
                          className="px-2.5 py-1 rounded-lg text-xs font-black border bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 transition"
                        >
                          PO Map: Done
                        </Link>
                      ) : (
                        <Link
                          href={`/co-po-mapping?courseId=${c.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border bg-slate-100 text-slate-700 border-slate-200 hover:bg-orange-50 hover:text-[#F15A24] hover:border-orange-200 transition"
                        >
                          <span>PO Map: Pending</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      )}
                    </div>

                    {/* 4. Status & Actions */}
                    <div className="lg:col-span-2 flex flex-col items-start lg:items-end gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-black border whitespace-nowrap ${
                            readiness === 'READY'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : readiness === 'PARTIAL'
                                ? 'bg-blue-50 text-[#233876] border-blue-200'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {readiness === 'READY'
                            ? 'READY'
                            : readiness === 'PARTIAL'
                              ? 'PARTIAL'
                              : 'SETUP NEEDED'}
                        </span>

                        {canEditCourse(c) && (
                          <div className="inline-flex items-center gap-0.5">
                            <button
                              onClick={() => handleOpenEditModal(c)}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                              title="Edit Course"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            {c.status === 'ACTIVE' && (
                              <button
                                onClick={() => setArchiveTarget(c)}
                                className="p-1.5 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                                title="Archive Course"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center lg:justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenCoDrawer(c)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition whitespace-nowrap cursor-pointer"
                        >
                          Manage COs
                        </button>

                        {userRole !== 'FACULTY' && (
                          <button
                            type="button"
                            onClick={() => handleOpenSectionModal(c)}
                            className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 text-xs font-bold transition whitespace-nowrap cursor-pointer"
                          >
                            Assign Section
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT COURSE                                      */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#233876]/10 text-[#233876] flex items-center justify-center font-black">
                  <BookOpen className="w-5 h-5 text-[#233876]" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {isEditMode ? `Edit Course: ${formCode}` : 'Add Course to Curriculum Catalog'}
                  </h3>
                  <span className="text-xs text-slate-500">
                    Configure program, credits, and L-T-P structure
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="p-6 space-y-5">
              {formError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Program & Regulation Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Degree Program *
                  </label>
                  <select
                    value={formProgId}
                    onChange={(e) => setFormProgId(e.target.value)}
                    disabled={isEditMode}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 disabled:opacity-60"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Regulation
                  </label>
                  <select
                    value={formRegId}
                    onChange={(e) => setFormRegId(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="">No Specific Regulation</option>
                    {regulations.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.code} ({r.name})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Code & Title */}
              <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    disabled={isEditMode}
                    placeholder="e.g. CS301"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 uppercase disabled:opacity-60 font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Course Title *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Data Structures and Algorithms"
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Semester, Credits & Course Type */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Semester *
                  </label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s.toString()}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Credits *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={formCredits}
                    onChange={(e) => setFormCredits(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Course Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    <option value="THEORY">Theory</option>
                    <option value="PRACTICAL">Laboratory</option>
                    <option value="INTEGRATED">Integrated (L+P)</option>
                    <option value="PROJECT">Project Work</option>
                    <option value="SEMINAR">Seminar</option>
                  </select>
                </div>
              </div>

              {/* L-T-P Contact Hours */}
              <div className="pt-4 border-t border-slate-100">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <Clock className="w-4 h-4 text-[#233876]" />
                    <span>Weekly Hours (L-T-P)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Lecture (L)</label>
                      <input
                        type="number"
                        min="0"
                        value={formL}
                        onChange={(e) => setFormL(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Tutorial (T)</label>
                      <input
                        type="number"
                        min="0"
                        value={formT}
                        onChange={(e) => setFormT(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Practical (P)</label>
                      <input
                        type="number"
                        min="0"
                        value={formP}
                        onChange={(e) => setFormP(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Elective Checkbox & Description */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsElective}
                    onChange={(e) => setFormIsElective(e.target.checked)}
                    className="w-4 h-4 rounded text-[#233876] focus:ring-[#233876]"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Elective Course
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Syllabus Summary
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Brief course scope and syllabus overview..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  {isSubmitting ? 'Saving Course...' : isEditMode ? 'Update Course' : 'Create Course'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: SAFE ARCHIVE CONFIRMATION                             */}
      {/* ============================================================ */}
      {archiveTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Archive className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-black text-slate-900">
                Safely Archive Course {archiveTarget.code}?
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Archiving removes <strong>{archiveTarget.name}</strong> from active course selections while 
                preserving all historical course offerings, student enrollment marks, and CO-PO attainment matrices for official accreditation audits.
              </p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 font-medium">
              <span>Code: <strong className="font-mono text-[#233876]">{archiveTarget.code}</strong> • {archiveTarget.credits} Credits • Sem {archiveTarget.semester}</span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                onClick={() => setArchiveTarget(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmArchive}
                disabled={isArchiving}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl transition shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isArchiving ? 'Archiving...' : 'Confirm Safe Archive'}
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* DRAWER: MANAGE COURSE OUTCOMES (CO1–CO5)                     */}
      {/* ============================================================ */}
      {coDrawerCourse && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                    {coDrawerCourse.code}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Sem {coDrawerCourse.semester} • {coDrawerCourse.credits} Credits
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                  Manage Course Outcomes ({courseOutcomes.length}/5)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {coDrawerCourse.title || coDrawerCourse.name}
                </p>
              </div>
              <button
                onClick={() => setCoDrawerCourse(null)}
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {courseOutcomes.length < 5 && (
                <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-black text-slate-900">Quick NBA Bootstrap</div>
                    <div className="text-slate-600 font-medium mt-0.5">
                      Generate Bloom-leveled CO1–CO5 statements in 1 click.
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingCo}
                    onClick={handleAutoGenerateCos}
                    className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>1-Click Generate CO1–CO5</span>
                  </button>
                </div>
              )}

              {isLoadingCos ? (
                <div className="space-y-3 animate-pulse">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : courseOutcomes.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-500">
                  No Course Outcomes defined yet. Use 1-Click Generate or add one below.
                </div>
              ) : (
                <div className="space-y-3">
                  {courseOutcomes.map((co) => (
                    <div
                      key={co.id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                            {co.code}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-xs font-bold">
                            {formatBloomLevel(co.bloomLevel)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                          {co.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isSavingCo}
                        onClick={() => handleDeleteCo(co.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition cursor-pointer shrink-0"
                        title="Delete CO"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-5 border-t border-slate-200">
                <form
                  onSubmit={handleAddSingleCo}
                  className="p-5 rounded-xl bg-white border border-slate-200 space-y-4"
                >
                  <div className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Add Course Outcome
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Code</label>
                      <input
                        type="text"
                        required
                        value={coFormCode}
                        onChange={(e) => setCoFormCode(e.target.value)}
                        placeholder="CO1"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Bloom Level</label>
                      <select
                        value={coFormBloom}
                        onChange={(e) => setCoFormBloom(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                      >
                        <option value="L1_REMEMBER">Remember (L1)</option>
                        <option value="L2_UNDERSTAND">Understand (L2)</option>
                        <option value="L3_APPLY">Apply (L3)</option>
                        <option value="L4_ANALYZE">Analyze (L4)</option>
                        <option value="L5_EVALUATE">Evaluate (L5)</option>
                        <option value="L6_CREATE">Create (L6)</option>
                      </select>
                    </div>
                  </div>
                  <div className="text-xs">
                    <label className="block font-bold text-slate-700 mb-1.5">Outcome Statement</label>
                    <textarea
                      rows={2}
                      required
                      value={coFormDesc}
                      onChange={(e) => setCoFormDesc(e.target.value)}
                      placeholder="Students will be able to..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-slate-900"
                    />
                  </div>
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isSavingCo}
                      className="px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add CO</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* MODAL: ASSIGN FACULTY SECTION                                */}
      {/* ============================================================ */}
      {sectionModalCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                    {sectionModalCourse.code}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Sem {sectionModalCourse.semester}
                  </span>
                </div>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  Assign Faculty Section
                </h3>
                <p className="text-xs text-slate-600">
                  Create a teaching section for {sectionModalCourse.title || sectionModalCourse.name}.
                </p>
              </div>
              <button
                onClick={() => setSectionModalCourse(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isLoadingOfferings && courseOfferings.length > 0 && (
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-slate-600 uppercase tracking-wider">
                  Current Sections
                </div>
                <div className="flex flex-wrap gap-2">
                  {courseOfferings.map((o) => (
                    <span
                      key={o.id}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold text-slate-800"
                    >
                      Sec {o.section} ({o.academicYear}) • {o.faculty?.fullName || 'Unassigned'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleAssignSection} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Section</label>
                  <select
                    value={secFormSection}
                    onChange={(e) => setSecFormSection(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                  >
                    {['A', 'B', 'C', 'D'].map((s) => (
                      <option key={s} value={s}>
                        Section {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Academic Year</label>
                  <select
                    value={secFormYear}
                    onChange={(e) => setSecFormYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                  >
                    <option value="2024-2025">2024-2025</option>
                    <option value="2025-2026">2025-2026</option>
                    <option value="2026-2027">2026-2027</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Assign Faculty</label>
                {isLoadingOfferings ? (
                  <div className="h-9 bg-slate-100 rounded-xl animate-pulse" />
                ) : (
                  <select
                    value={secFormFacultyId}
                    onChange={(e) => setSecFormFacultyId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
                  >
                    <option value="">Unassigned</option>
                    {deptFacultyList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.fullName} ({f.email})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Student Batch Enrollment */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-700">
                    Student Batch Enrollment ({selectedStudentIds.length}/{deptStudents.length})
                  </label>
                  {deptStudents.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStudentIds(
                          selectedStudentIds.length === deptStudents.length
                            ? []
                            : deptStudents.map((s) => s.id)
                        )
                      }
                      className="text-[11px] font-bold text-[#233876] hover:underline cursor-pointer"
                    >
                      {selectedStudentIds.length === deptStudents.length ? 'Clear All' : 'Select All'}
                    </button>
                  )}
                </div>
                {deptStudents.length > 0 && (
                  <div className="max-h-32 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 space-y-1">
                    {deptStudents.map((s) => {
                      const checked = selectedStudentIds.includes(s.id);
                      return (
                        <label
                          key={s.id}
                          className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-white cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedStudentIds((prev) =>
                                checked ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                              )
                            }
                            className="rounded text-[#233876]"
                          />
                          <span className="font-mono font-bold text-[#233876]">{s.rollNumber}</span>
                          <span className="font-medium text-slate-800 truncate">{s.fullName}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="text"
                    value={newStuRoll}
                    onChange={(e) => setNewStuRoll(e.target.value.toUpperCase())}
                    placeholder="New Roll No (e.g. 22CSE011)"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-mono text-slate-900"
                  />
                  <input
                    type="text"
                    value={newStuName}
                    onChange={(e) => setNewStuName(e.target.value)}
                    placeholder="New Student Name"
                    className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSectionModalCourse(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingSection}
                  className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSavingSection ? 'Assigning...' : 'Assign Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}