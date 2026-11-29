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
  Info
} from 'lucide-react';

interface CourseItem {
  id: string;
  programId: string;
  regulationId?: string | null;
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
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [regulations, setRegulations] = useState<RegulationOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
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
  }, [statusFilter]);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      const [userRes, deptsRes, progsRes, regsRes, coursesRes] = await Promise.all([
        fetch('/api/auth/me'),
        fetch('/api/departments'),
        fetch('/api/programs'),
        fetch('/api/academic-regulations'),
        fetch(`/api/courses?status=${statusFilter}`),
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

      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setCourses(coursesData.courses || []);
      }
    } catch (err) {
      console.error('Failed to load catalog data', err);
      setFeedback({ type: 'error', message: 'Failed to load live catalog from database.' });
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

  // Client-side filtering across dynamic DB records
  const filteredCourses = courses.filter((c) => {
    if (selectedDept !== 'ALL' && c.program.departmentId !== selectedDept) return false;
    if (selectedProgram !== 'ALL' && c.programId !== selectedProgram) return false;
    if (selectedRegulation !== 'ALL' && c.regulationId !== selectedRegulation) return false;
    if (selectedSemester !== 'ALL' && c.semester.toString() !== selectedSemester) return false;
    if (selectedType !== 'ALL' && c.type !== selectedType) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchCode = c.code.toLowerCase().includes(q);
      const matchName = c.name.toLowerCase().includes(q);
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
      {/* 1. HEADER: Course Catalog Hub                             */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
            <Building2 className="w-3.5 h-3.5 text-[#233876]" />
            <span>Lovely Professional University • Curriculum Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Institutional Course Catalog &amp; Master Files
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
            Manage degree programs, credit structures, L-T-P contact hours, and Washington Accord course outcomes across university schools. All catalogs and academic regulations are loaded live from the university database.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={loadInitialData}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
            title="Reload live database catalog"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Sync Catalog</span>
          </button>

          {canAddCourse && (
            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94E1B] text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-white" />
              <span>Add New Course</span>
            </button>
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. FILTER CONTROLS BAR                                    */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        
        {/* Top Row: Search & Status Toggle */}
        <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search course code (e.g. CS301) or title..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#233876]/20 focus:border-[#233876]"
            />
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Status:</span>
            <div className="inline-flex rounded-xl p-1 bg-slate-100 border border-slate-200">
              <button
                onClick={() => setStatusFilter('ACTIVE')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'ACTIVE'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Active
              </button>
              <button
                onClick={() => setStatusFilter('ARCHIVED')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'ARCHIVED'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Archived
              </button>
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                  statusFilter === 'ALL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                All
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Row: Dynamic Dropdown Selectors */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
          
          {/* Department Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Department / School
            </label>
            <select
              value={selectedDept}
              onChange={(e) => {
                setSelectedDept(e.target.value);
                setSelectedProgram('ALL');
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
            >
              <option value="ALL">All Departments ({departments.length})</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          {/* Program Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Degree Program
            </label>
            <select
              value={selectedProgram}
              onChange={(e) => {
                setSelectedProgram(e.target.value);
                setSelectedRegulation('ALL');
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
            >
              <option value="ALL">All Programs ({availablePrograms.length})</option>
              {availablePrograms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} - {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Academic Regulation Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Academic Regulation
            </label>
            <select
              value={selectedRegulation}
              onChange={(e) => setSelectedRegulation(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
            >
              <option value="ALL">All Regulations ({availableRegulations.length})</option>
              {availableRegulations.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code} ({r.name})
                </option>
              ))}
            </select>
          </div>

          {/* Course Type Filter */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Course Type
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#233876]"
            >
              <option value="ALL">All Course Types</option>
              <option value="THEORY">Theory</option>
              <option value="PRACTICAL">Laboratory</option>
              <option value="INTEGRATED">Integrated (L+P)</option>
              <option value="PROJECT">Project Work</option>
              <option value="SEMINAR">Seminar</option>
            </select>
          </div>

        </div>

        {/* Semester Filter Pills */}
        <div className="pt-2 flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 mr-2">Semester:</span>
          {['ALL', '1', '2', '3', '4', '5', '6', '7', '8'].map((sem) => (
            <button
              key={sem}
              onClick={() => setSelectedSemester(sem)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedSemester === sem
                  ? 'bg-[#233876] text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-slate-200'
              }`}
            >
              {sem === 'ALL' ? 'All Semesters' : `Sem ${sem}`}
            </button>
          ))}
        </div>

      </div>

      {/* ========================================================= */}
      {/* 3. COURSE LISTING TABLE                                   */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-black text-slate-900">
              Academic Course Catalog ({filteredCourses.length} Courses Found)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click on any course row to open the complete 4-tab Course Master Dossier.
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-[#233876]/10 text-[#233876] border border-[#233876]/20">
            LPU CBCS Framework
          </span>
        </div>

        {isLoading ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-xs font-bold text-slate-500">Loading courses from database...</p>
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-16 text-center space-y-3 max-w-sm mx-auto">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-black text-slate-900">No courses match your criteria</h3>
            <p className="text-xs text-slate-500">
              Try resetting your search query, department, or semester filters to view catalog entries.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50/50">
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Course Title</th>
                  <th className="py-3 px-4">Sem</th>
                  <th className="py-3 px-4">Credits</th>
                  <th className="py-3 px-4">L-T-P</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Outcomes</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCourses.map((c) => (
                  <tr 
                    key={c.id}
                    className="hover:bg-slate-50/70 transition group cursor-pointer"
                  >
                    <td className="py-3.5 px-4 font-black text-[#233876] font-mono">
                      <Link href={`/courses/${c.id}`} className="hover:underline flex items-center gap-1.5">
                        <span>{c.code}</span>
                      </Link>
                    </td>

                    <td className="py-3.5 px-4">
                      <Link href={`/courses/${c.id}`} className="block">
                        <div className="font-bold text-slate-900 group-hover:text-[#233876] transition text-sm">
                          {c.name}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold flex items-center gap-1.5 mt-0.5">
                          <span>{c.program.code}</span>
                          {c.regulation && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span>{c.regulation.code}</span>
                            </>
                          )}
                        </div>
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-slate-700">
                      Sem {c.semester}
                    </td>

                    <td className="py-3.5 px-4 font-black text-slate-900">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200">
                        {c.credits}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-slate-600 font-mono">
                      {c.lectureHours}-{c.tutorialHours}-{c.practicalHours}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {c.type}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#233876]">
                        <Target className="w-3.5 h-3.5 text-[#233876]" />
                        {c._count?.courseOutcomes || 0} COs
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                        c.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {c.status === 'ACTIVE' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            Active
                          </>
                        ) : (
                          <>
                            <Archive className="w-3.5 h-3.5 text-amber-700" />
                            Archived
                          </>
                        )}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/courses/${c.id}`}
                          className="px-2.5 py-1 text-xs font-bold text-[#233876] hover:bg-[#233876]/10 rounded-lg transition inline-flex items-center gap-1"
                          title="Open Master Dossier"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Dossier</span>
                        </Link>

                        {canEditCourse(c) && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleOpenEditModal(c);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                              title="Edit Course Metadata"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>

                            {c.status === 'ACTIVE' && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setArchiveTarget(c);
                                }}
                                className="p-1.5 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                                title="Safely Archive Course"
                              >
                                <Archive className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      {/* ============================================================ */}
      {/* MODAL: ADD / EDIT COURSE                                      */}
      {/* ============================================================ */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#233876]/10 text-[#233876] flex items-center justify-center font-black">
                  <BookOpen className="w-5 h-5 text-[#233876]" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {isEditMode ? `Edit Course: ${formCode}` : 'Add Course to Curriculum Catalog'}
                  </h3>
                  <span className="text-xs text-slate-500">
                    Lovely Professional University Academic Structure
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

            {formError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveCourse} className="space-y-4">
              
              {/* Program & Regulation Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Degree Program *
                  </label>
                  <select
                    value={formProgId}
                    onChange={(e) => setFormProgId(e.target.value)}
                    disabled={isEditMode}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 disabled:opacity-60"
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Academic Regulation
                  </label>
                  <select
                    value={formRegId}
                    onChange={(e) => setFormRegId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Course Code *
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value.toUpperCase())}
                    disabled={isEditMode}
                    placeholder="e.g. CS301"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 uppercase disabled:opacity-60 font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Course Title *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="e.g. Data Structures and Algorithms"
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
                  />
                </div>
              </div>

              {/* Semester, Credits & Course Type */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Semester *
                  </label>
                  <select
                    value={formSemester}
                    onChange={(e) => setFormSemester(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s.toString()}>
                        Semester {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Credits (Explicit) *
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={formCredits}
                    onChange={(e) => setFormCredits(e.target.value)}
                    required
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-black text-slate-900 font-mono"
                  />
                  <span className="text-[11px] text-slate-500 block mt-0.5">As per LPU Gazette</span>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Course Type
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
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
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Clock className="w-4 h-4 text-[#233876]" />
                  <span>Contact Hours per Week (L-T-P Structure)</span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500">Lecture (L)</label>
                    <input
                      type="number"
                      min="0"
                      value={formL}
                      onChange={(e) => setFormL(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500">Tutorial (T)</label>
                    <input
                      type="number"
                      min="0"
                      value={formT}
                      onChange={(e) => setFormT(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500">Practical (P)</label>
                    <input
                      type="number"
                      min="0"
                      value={formP}
                      onChange={(e) => setFormP(e.target.value)}
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Elective Checkbox & Description */}
              <div className="space-y-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsElective}
                    onChange={(e) => setFormIsElective(e.target.checked)}
                    className="w-4 h-4 rounded text-[#233876] focus:ring-[#233876]"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Mark as Departmental or Open Elective Course
                  </span>
                </label>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Course Description &amp; Syllabus Summary
                  </label>
                  <textarea
                    rows={3}
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Enter course scope, prerequisites, and syllabus units overview..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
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

    </div>
  );
}