'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { 
  FolderTree, 
  BookOpen, 
  Users, 
  BarChart4, 
  PieChart, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  RefreshCw, 
  Layers,
  ChevronRight,
  AlertTriangle,
  Search,
  GraduationCap,
  UserCheck,
  ArrowLeft,
  X,
  Clock,
  Award,
  BookMarked,
  SlidersHorizontal,
  ChevronDown,
  Building
} from 'lucide-react';

interface SuggestionItem {
  type: 'STUDENT' | 'FACULTY';
  id: string;
  uid: string;
  registerNumber?: string;
  name: string;
  department: string;
  departmentCode: string;
  subtitle: string;
}

export default function HodDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLocking, setIsLocking] = useState(false);

  // Omnisearch State
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Active Dossier State (null = default department view)
  const [selectedEntity, setSelectedEntity] = useState<{ type: 'STUDENT' | 'FACULTY'; data: any } | null>(null);
  const [isLoadingDossier, setIsLoadingDossier] = useState(false);
  const [activeStudentSem, setActiveStudentSem] = useState<number>(3);
  const [studentViewTab, setStudentViewTab] = useState<'courses' | 'pos'>('courses');
  const [expandedCourseCo, setExpandedCourseCo] = useState<string | null>('CS301');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleLockBatch = () => {
    setIsLocking(true);
    setTimeout(() => {
      setIsLocking(false);
      showToast('Department Attainment Snapshot for AY 2026-27 Odd Semester LOCKED for NBA Inspection.');
    }, 1200);
  };

  // Click outside to dismiss suggestions dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced search suggestions
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/hod/omnisearch?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.suggestions || []);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Failed to fetch suggestions:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Load Full Dossier for selected entity
  const handleSelectEntity = async (type: 'STUDENT' | 'FACULTY', id: string) => {
    setShowDropdown(false);
    setIsLoadingDossier(true);
    try {
      const res = await fetch(`/api/hod/omnisearch?entityType=${type}&id=${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedEntity({ type, data });
        if (type === 'STUDENT' && data.semesters?.length > 0) {
          // Default to latest semester
          const maxSem = Math.max(...data.semesters.map((s: any) => s.semester));
          setActiveStudentSem(maxSem);
        }
      } else {
        showToast('Failed to load dossier');
      }
    } catch (err) {
      console.error('Failed to load dossier:', err);
      showToast('Error loading dossier');
    } finally {
      setIsLoadingDossier(false);
    }
  };

  const handleQuickSearch = (query: string) => {
    setSearchQuery(query);
  };

  const handleClearDossier = () => {
    setSelectedEntity(null);
    setSearchQuery('');
  };

  // Department Courses Attainment & CQI Analysis (Ground Truth Table)
  const courseAttainmentList = [
    { 
      code: 'CS301', 
      name: 'Data Structures & Algorithms', 
      faculty: 'Prof. David Chen', 
      credits: 4.0, 
      direct: 83.5, 
      indirect: 88.0, 
      final: 84.4, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Target exceeded; introduce competitive programming modules'
    },
    { 
      code: 'CS302', 
      name: 'Database Management Systems', 
      faculty: 'Prof. Ananya Roy', 
      credits: 4.0, 
      direct: 80.2, 
      indirect: 85.0, 
      final: 81.2, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Maintain query optimization laboratory rubrics'
    },
    { 
      code: 'CS303', 
      name: 'Operating Systems & Systems Prog.', 
      faculty: 'Prof. Vikram Joshi', 
      credits: 4.0, 
      direct: 76.0, 
      indirect: 82.0, 
      final: 77.2, 
      target: 80.0, 
      status: 'GAP',
      cqi: 'CQI Mandate: Add remedial process scheduling tutorials'
    },
    { 
      code: 'CS304', 
      name: 'Computer Networks & Protocols', 
      faculty: 'Prof. Sneha Verma', 
      credits: 3.0, 
      direct: 83.0, 
      indirect: 87.5, 
      final: 83.9, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Wireshark packet capture practical sessions effective'
    },
    { 
      code: 'CS305', 
      name: 'Theory of Computation', 
      faculty: 'Dr. Sarah Jenkins', 
      credits: 3.0, 
      direct: 81.0, 
      indirect: 84.0, 
      final: 81.6, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Automata proofs tutorial coverage met criteria'
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER: HOD Department Control */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0E382F]/10 text-[#0E382F] text-xs font-extrabold border border-[#0E382F]/20">
            <FolderTree className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>School of Computer Science & Engineering (SCSE) • HOD Intelligence Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Department Academic & Outcome Oversight
          </h1>
          <p className="text-xs sm:text-sm text-[#52665C] max-w-2xl leading-relaxed">
            Manage course outcome attainments, verify continuous assessments, inspect multi-section faculty performance, and access student 360° academic ledgers for Lovely Professional University.
          </p>
        </div>

        {/* Quick HOD Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleLockBatch}
            disabled={isLocking}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>{isLocking ? 'Locking Snapshot...' : 'Lock Department Attainment'}</span>
          </button>
          
          <Link
            href="/co-po-mapping"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <PieChart className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Audit Matrices</span>
          </Link>
        </div>
      </div>

      {/* UNIVERSAL SMART OMNISEARCH BAR */}
      <div className="bg-gradient-to-r from-[#0E382F] via-[#124238] to-[#164E41] rounded-3xl p-6 sm:p-7 text-white shadow-xl space-y-4 border border-[#0A2922]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 text-[11px] font-black text-[#E8F5EF] border border-white/15">
              <Sparkles className="w-3 h-3 text-[#E5A93C]" />
              <span>Universal Entity Intelligence</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white">
              Instant 360° Dossier Search
            </h2>
          </div>
          <span className="text-xs text-[#C5E4D4] font-medium hidden sm:inline">
            Auto-detects Student UIDs &amp; Faculty Names
          </span>
        </div>

        {/* Search Input Container */}
        <div ref={searchContainerRef} className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search Student UID (e.g. 22CSE001), Faculty (e.g. Prof. David Chen), or Name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (suggestions.length > 0) setShowDropdown(true);
              }}
              className="w-full pl-11 pr-24 py-3.5 bg-white text-slate-900 placeholder-slate-400 rounded-2xl text-xs sm:text-sm font-semibold shadow-inner focus:outline-none focus:ring-2 focus:ring-[#E5A93C]"
            />
            {isSearching ? (
              <RefreshCw className="w-4 h-4 absolute right-4 text-slate-400 animate-spin" />
            ) : searchQuery ? (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSuggestions([]);
                  setShowDropdown(false);
                }}
                className="absolute right-4 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          {/* Typeahead Suggestions Dropdown */}
          {showDropdown && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 text-slate-900 divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="p-2.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Matching Institutional Records</span>
                <span>Select to open 360° Dossier</span>
              </div>
              {suggestions.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  onClick={() => handleSelectEntity(item.type, item.id)}
                  className="w-full px-4 py-3 text-left hover:bg-[#F2F7F4] flex items-center justify-between transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl text-white ${
                      item.type === 'STUDENT' ? 'bg-[#0E382F]' : 'bg-[#E5A93C]'
                    }`}>
                      {item.type === 'STUDENT' ? (
                        <GraduationCap className="w-4 h-4" />
                      ) : (
                        <UserCheck className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-[#0E382F] group-hover:text-emerald-800">
                          {item.name}
                        </span>
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                          item.type === 'STUDENT'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-100 text-amber-900 border border-amber-200'
                        }`}>
                          {item.type === 'STUDENT' ? 'STUDENT' : 'FACULTY'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
                        UID: <span className="font-bold text-slate-700">{item.uid}</span> • {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#0E382F] transition" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Sample Chips for Immediate Testing */}
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span className="text-[#C5E4D4] font-semibold text-[11px]">Quick Samples:</span>
          <button
            onClick={() => handleQuickSearch('22CSE001')}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8F5EF] text-[11px] font-bold border border-white/10 transition cursor-pointer"
          >
            🎓 22CSE001 (Aarav Sharma)
          </button>
          <button
            onClick={() => handleQuickSearch('22CSE002')}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8F5EF] text-[11px] font-bold border border-white/10 transition cursor-pointer"
          >
            🎓 22CSE002 (Ananya Verma)
          </button>
          <button
            onClick={() => handleQuickSearch('David Chen')}
            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#E8F5EF] text-[11px] font-bold border border-white/10 transition cursor-pointer"
          >
            👨‍🏫 Prof. David Chen (Faculty)
          </button>
        </div>
      </div>

      {/* ============================================================= */}
      {/* CASE A: STUDENT 360° ACADEMIC & OUTCOME DOSSIER              */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'STUDENT' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Back button & Dossier header */}
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2 rounded-xl bg-[#F8F9F5] border border-slate-200 text-[#0E382F] hover:bg-[#E8F5EF] transition cursor-pointer"
                  title="Back to Department Courses"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black border border-emerald-200">
                    <GraduationCap className="w-3 h-3 text-emerald-700" />
                    <span>Active Undergraduate Student • B.Tech CSE</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0E382F] tracking-tight">
                    {selectedEntity.data.student.fullName}
                  </h2>
                  <p className="text-xs text-[#52665C]">
                    UID: <span className="font-bold text-[#0E382F]">{selectedEntity.data.student.uid}</span> • Reg No: <span className="font-bold text-[#0E382F]">{selectedEntity.data.student.registerNumber}</span> • Batch: <span className="font-bold text-[#0E382F]">{selectedEntity.data.student.batch}</span>
                  </p>
                </div>
              </div>

              {/* Student Highlights */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="px-3.5 py-2 rounded-2xl bg-[#F8F9F5] border border-slate-200 text-right">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Current CGPA</div>
                  <div className="text-lg font-black text-[#0E382F]">
                    {selectedEntity.data.student.cgpa} <span className="text-xs font-semibold text-slate-400">/ 10</span>
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">CO Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.student.overallCoAttainment}
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-[#0E382F] text-white border border-[#0E382F] text-right shadow-xs">
                  <div className="text-[10px] font-black text-[#E5A93C] uppercase tracking-wide">PO Attainment %</div>
                  <div className="text-lg font-black text-white flex items-center justify-end gap-1.5">
                    <span>{selectedEntity.data.student.poAttainmentPercentage || '92.9%'}</span>
                    <span className="text-[10px] font-semibold text-emerald-300">
                      ({selectedEntity.data.programOutcomes?.summary?.met || 13}/{selectedEntity.data.programOutcomes?.summary?.total || 14} Met)
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* STUDENT VIEW MODE SUB-TABS */}
            <div className="flex items-center gap-3 border-b border-[#EEF3F0] pb-3">
              <button
                onClick={() => setStudentViewTab('courses')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  studentViewTab === 'courses'
                    ? 'bg-[#0E382F] text-white shadow-xs'
                    : 'text-[#52665C] hover:bg-[#F8F9F5] hover:text-[#0E382F]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Semester Courses &amp; Course Outcomes (COs)</span>
              </button>
              <button
                onClick={() => setStudentViewTab('pos')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  studentViewTab === 'pos'
                    ? 'bg-[#0E382F] text-white shadow-xs'
                    : 'text-[#52665C] hover:bg-[#F8F9F5] hover:text-[#0E382F]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Program Outcomes (PO1–PO12 &amp; PSOs) Competency Ledger</span>
              </button>
            </div>

            {/* TAB 1: SEMESTER-WISE COURSES & FULL CO DESCRIPTIONS */}
            {studentViewTab === 'courses' && (
              <div className="space-y-6">
                {/* Semester Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {selectedEntity.data.semesters?.map((semGroup: any) => (
                    <button
                      key={semGroup.semester}
                      onClick={() => setActiveStudentSem(semGroup.semester)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                        activeStudentSem === semGroup.semester
                          ? 'bg-[#0E382F] text-white shadow-xs'
                          : 'bg-[#F8F9F5] text-slate-600 hover:bg-[#E8F5EF] hover:text-[#0E382F]'
                      }`}
                    >
                      <span>Semester {semGroup.semester}</span>
                      <span className="text-[10px] font-normal opacity-80">({semGroup.academicYear || 'AY 2024-25'})</span>
                      {semGroup.sgpa && (
                        <span className="px-1.5 py-0.2 rounded text-[10px] font-extrabold bg-white/20">
                          SGPA: {semGroup.sgpa}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Semester Course Marks & CO Table */}
                {selectedEntity.data.semesters
                  ?.filter((s: any) => s.semester === activeStudentSem)
                  .map((semGroup: any) => (
                    <div key={semGroup.semester} className="space-y-6">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                              <th className="py-3 px-4">Course &amp; Title</th>
                              <th className="py-3 px-4">Instructor &amp; Sec</th>
                              <th className="py-3 px-4">IA-1 (30)</th>
                              <th className="py-3 px-4">IA-2 (30)</th>
                              <th className="py-3 px-4">CAS (20)</th>
                              <th className="py-3 px-4">SEE (70)</th>
                              <th className="py-3 px-4">Total &amp; Grade</th>
                              <th className="py-3 px-4">CO Attainment</th>
                              <th className="py-3 px-4 text-right">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EEF3F0]">
                            {semGroup.courses.map((course: any) => {
                              const isExpanded = expandedCourseCo === course.courseCode;

                              return (
                                <React.Fragment key={course.courseCode}>
                                  <tr className="hover:bg-[#FAFBF9] transition">
                                    <td className="py-3.5 px-4 font-bold text-[#0E382F]">
                                      <div className="font-extrabold">{course.courseCode}</div>
                                      <div className="text-[10px] text-[#52665C] font-semibold">{course.courseName}</div>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <div className="font-semibold text-slate-800">{course.instructor}</div>
                                      <div className="text-[10px] text-slate-500">{course.section}</div>
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.ia1}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.ia2}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.cas}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.see}</td>
                                    <td className="py-3.5 px-4">
                                      <div className="font-black text-[#0E382F]">{course.marks.percentage}%</div>
                                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                                        Grade {course.marks.grade}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E8F5EF] text-[#0E382F] border border-[#0E382F]/15">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        {course.coSummary}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <button
                                        onClick={() => setExpandedCourseCo(isExpanded ? null : course.courseCode)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#0E382F] hover:bg-[#E8F5EF] rounded-lg transition cursor-pointer"
                                      >
                                        <span>{isExpanded ? 'Hide COs' : 'View Full COs'}</span>
                                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                      </button>
                                    </td>
                                  </tr>

                                  {/* EXPANDABLE FULL COURSE OUTCOMES DESCRIPTIONS LEDGER */}
                                  {isExpanded && (
                                    <tr className="bg-[#F8F9F5]">
                                      <td colSpan={9} className="p-4 sm:p-5 border-t border-[#EEF3F0]">
                                        <div className="space-y-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <span className="font-black text-xs text-[#0E382F] uppercase tracking-wider">
                                                {course.courseCode} Course Outcomes Mastery &amp; Bloom's Taxonomy Breakdown
                                              </span>
                                              <span className="text-[10px] text-slate-500 font-semibold">
                                                (Target Threshold $\ge$ 60%)
                                              </span>
                                            </div>
                                            <span className="text-[10px] font-bold text-slate-600">
                                              Evaluated across CIA Quizzes, Midterms, &amp; End-Semester Examination
                                            </span>
                                          </div>

                                          <div className="space-y-2.5">
                                            {course.coDetails?.map((co: any) => (
                                              <div
                                                key={co.coCode}
                                                className={`p-3.5 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                                                  co.status === 'MET'
                                                    ? 'bg-white border-emerald-200'
                                                    : 'bg-amber-50/70 border-amber-300'
                                                }`}
                                              >
                                                <div className="space-y-1 max-w-3xl">
                                                  <div className="flex items-center gap-2">
                                                    <span className={`px-2 py-0.5 rounded-md text-[11px] font-black ${
                                                      co.status === 'MET'
                                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                                        : 'bg-amber-200 text-amber-900 border border-amber-400'
                                                    }`}>
                                                      {co.coCode}
                                                    </span>
                                                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                                      Bloom's: {co.bloomLevel}
                                                    </span>
                                                  </div>
                                                  <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                                                    {co.description}
                                                  </p>
                                                </div>

                                                <div className="flex items-center gap-4 shrink-0">
                                                  <div className="text-right">
                                                    <div className="text-[10px] font-bold text-slate-500 uppercase">Student Score</div>
                                                    <div className={`text-base font-black ${
                                                      co.status === 'MET' ? 'text-emerald-700' : 'text-amber-700'
                                                    }`}>
                                                      {co.percentage}%
                                                    </div>
                                                  </div>
                                                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black ${
                                                    co.status === 'MET'
                                                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                                      : 'bg-amber-100 text-amber-900 border border-amber-400'
                                                  }`}>
                                                    {co.status === 'MET' ? (
                                                      <>
                                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                        BENCHMARK MET
                                                      </>
                                                    ) : (
                                                      <>
                                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                                        GAP DETECTED
                                                      </>
                                                    )}
                                                  </span>
                                                </div>
                                              </div>
                                            ))}
                                          </div>
                                        </div>
                                      </td>
                                    </tr>
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* TAB 2: COMPLETE 14 NBA PROGRAM OUTCOMES (PO1–PO12 & PSOs) COMPETENCY LEDGER */}
            {studentViewTab === 'pos' && (
              <div className="space-y-6">
                
                {/* PO Overall Attainment KPI Cards */}
                {selectedEntity.data.programOutcomes?.summary && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Outcomes Evaluated</span>
                      <div className="text-xl font-black text-[#0E382F] mt-1">
                        {selectedEntity.data.programOutcomes.summary.total} (12 POs + 2 PSOs)
                      </div>
                      <span className="text-[10px] text-slate-500">NBA Washington Accord Standard</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                      <span className="text-[10px] font-bold text-emerald-800 uppercase">PO Attainment Rate</span>
                      <div className="text-2xl font-black text-emerald-800 mt-1 flex items-baseline gap-1.5">
                        <span>{selectedEntity.data.programOutcomes.summary.percentageAttained}%</span>
                        <span className="text-xs font-bold text-emerald-700">
                          ({selectedEntity.data.programOutcomes.summary.met}/{selectedEntity.data.programOutcomes.summary.total} Met)
                        </span>
                      </div>
                      <div className="w-full bg-emerald-200/70 rounded-full h-1.5 mt-2.5 overflow-hidden">
                        <div 
                          className="bg-emerald-600 h-full rounded-full transition-all" 
                          style={{ width: `${selectedEntity.data.programOutcomes.summary.percentageAttained}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-[#F8F9F5] border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Average Outcome Score</span>
                      <div className="text-2xl font-black text-[#0E382F] mt-1 flex items-baseline gap-1.5">
                        <span>{((selectedEntity.data.programOutcomes.summary.averageScore / 3.0) * 100).toFixed(1)}%</span>
                        <span className="text-xs font-semibold text-slate-400">
                          ({selectedEntity.data.programOutcomes.summary.averageScore} / 3.0)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2.5 overflow-hidden">
                        <div 
                          className="bg-[#0E382F] h-full rounded-full transition-all" 
                          style={{ width: `${(selectedEntity.data.programOutcomes.summary.averageScore / 3.0) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
                      <span className="text-[10px] font-bold text-amber-800 uppercase">Pending Gaps / CQI</span>
                      <div className="text-xl font-black text-amber-800 mt-1">
                        {selectedEntity.data.programOutcomes.summary.gaps} Outcome
                      </div>
                      <span className="text-[10px] text-amber-700 font-bold">PO11 (Capstones in Sem 7)</span>
                    </div>
                  </div>
                )}

                {/* Visual Color Legend for Course Benchmark Attainment */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7]">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#E5A93C]" />
                    <span className="text-xs font-black text-[#0E382F] uppercase tracking-wider">
                      Curriculum Course Mapping &amp; Student Attainment Status
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs">
                    <span className="text-[11px] font-semibold text-slate-500">Course Status:</span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      Benchmark Met (≥60%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-950 border border-rose-300 text-[10px] font-black">
                      <AlertTriangle className="w-3 h-3 text-rose-600" />
                      Score Less / Benchmark Not Met (&lt;60%)
                    </span>
                  </div>
                </div>

                {/* 14 POs Full Table with Semester Breakdown */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                        <th className="py-3 px-4">Program Outcome &amp; Title</th>
                        <th className="py-3 px-4">Sem 1 Contrib</th>
                        <th className="py-3 px-4">Sem 2 Contrib</th>
                        <th className="py-3 px-4">Sem 3 Contrib</th>
                        <th className="py-3 px-4">PO Attainment % &amp; Score</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Contributing Curriculum Courses</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF3F0]">
                      {selectedEntity.data.programOutcomes?.outcomes?.map((po: any) => (
                        <tr key={po.code} className="hover:bg-[#FAFBF9] transition">
                          <td className="py-3.5 px-4 max-w-sm">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded font-black text-[11px] bg-[#0E382F] text-white">
                                {po.code}
                              </span>
                              <span className="font-extrabold text-[#0E382F]">{po.title}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                              {po.description}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700">{po.sem1Contrib}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700">{po.sem2Contrib}</td>
                          <td className="py-3.5 px-4 font-semibold text-slate-700">{po.sem3Contrib}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-baseline gap-1.5">
                              <span className={`text-sm font-black ${
                                po.status === 'MET' ? 'text-emerald-800' : 'text-amber-800'
                              }`}>
                                {po.studentPercentage}%
                              </span>
                              <span className="text-[10px] font-bold text-slate-400">
                                ({po.studentScore}/3.0)
                              </span>
                            </div>
                            <div className="w-20 bg-slate-200 rounded-full h-1 mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  po.status === 'MET' ? 'bg-emerald-600' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(100, po.studentPercentage)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                              po.status === 'MET'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}>
                              {po.status === 'MET' ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  BENCHMARK MET
                                </>
                              ) : (
                                <>
                                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                                  GAP DETECTED
                                </>
                              )}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5 max-w-sm">
                              {po.contributingCourses?.map((cc: any, ccIdx: number) => {
                                const isObj = typeof cc === 'object' && cc !== null;
                                const courseCode = isObj ? cc.code : cc;
                                const isMet = isObj 
                                  ? cc.benchmarkMet !== false && cc.status !== 'GAP'
                                  : courseCode !== 'CS303';
                                const reason = isObj ? cc.reason : (courseCode === 'CS303' ? 'CO3 (54.0%) below 60% benchmark' : 'Benchmark Met');
                                const scoreText = isObj ? `${cc.percentage}%` : (courseCode === 'CS303' ? '63.3%' : '84%');

                                return (
                                  <span
                                    key={ccIdx}
                                    title={`${courseCode}: ${isMet ? `Benchmark Met (${scoreText})` : `Score was less - ${reason}`}`}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all shadow-2xs ${
                                      isMet
                                        ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
                                        : 'bg-rose-100 text-rose-950 border border-rose-400 hover:bg-rose-200 font-black ring-1 ring-rose-300'
                                    }`}
                                  >
                                    {isMet ? (
                                      <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                                    ) : (
                                      <AlertTriangle className="w-2.5 h-2.5 text-rose-600 shrink-0" />
                                    )}
                                    <span className="font-extrabold">{courseCode}</span>
                                    {!isMet ? (
                                      <span className="px-1 py-0.2 rounded text-[9px] font-black bg-rose-200 text-rose-950 border border-rose-300">
                                        GAP
                                      </span>
                                    ) : (
                                      <span className="text-[9px] text-emerald-700/90 font-medium">
                                        {scoreText}
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* CASE B: FACULTY 360° TEACHING & MULTI-SECTION PORTFOLIO       */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'FACULTY' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Back button & Faculty Header */}
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2 rounded-xl bg-[#F8F9F5] border border-slate-200 text-[#0E382F] hover:bg-[#E8F5EF] transition cursor-pointer"
                  title="Back to Department Courses"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-black border border-amber-200">
                    <UserCheck className="w-3 h-3 text-amber-800" />
                    <span>{selectedEntity.data.faculty.designation}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0E382F] tracking-tight">
                    {selectedEntity.data.faculty.fullName}
                  </h2>
                  <p className="text-xs text-[#52665C]">
                    Email: <span className="font-bold text-[#0E382F]">{selectedEntity.data.faculty.email}</span> • Dept: <span className="font-bold text-[#0E382F]">{selectedEntity.data.faculty.department}</span>
                  </p>
                </div>
              </div>

              {/* Faculty Key Metrics */}
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 rounded-2xl bg-[#F8F9F5] border border-slate-200 text-right">
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Active Sections</div>
                  <div className="text-lg font-black text-[#0E382F]">
                    {selectedEntity.data.faculty.activeCoursesCount} Sections
                  </div>
                </div>
                <div className="px-4 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">Course Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.faculty.combinedCourseAttainment}
                  </div>
                </div>
              </div>
            </div>

            {/* MULTI-SECTION COMBINED PERFORMANCE HIGHLIGHT CARD */}
            {selectedEntity.data.multiSectionSummary && (
              <div className="p-5 rounded-2xl bg-[#E8F5EF]/60 border border-[#C5E4D4] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black text-[#0E382F] uppercase tracking-wider">
                      Multi-Section Aggregated Teaching Load
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-700 text-white">
                      Benchmark Met
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-[#0E382F]">
                    {selectedEntity.data.multiSectionSummary.courseCode} — {selectedEntity.data.multiSectionSummary.courseName}
                  </div>
                  <div className="text-xs text-[#52665C]">
                    Sections Taught: <span className="font-bold text-[#0E382F]">{selectedEntity.data.multiSectionSummary.sectionsTaught.join(' & ')}</span> • Total Cohort: <span className="font-bold text-[#0E382F]">{selectedEntity.data.multiSectionSummary.totalStudents} Students</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Combined Score</div>
                    <div className="text-2xl font-black text-emerald-800">
                      {selectedEntity.data.multiSectionSummary.combinedAttainmentScore}%
                    </div>
                  </div>
                  <div className="text-right border-l border-emerald-200 pl-4">
                    <div className="text-[10px] font-bold text-slate-500 uppercase">Target</div>
                    <div className="text-2xl font-black text-slate-600">
                      {selectedEntity.data.multiSectionSummary.nbaBenchmark}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION-BY-SECTION CURRENT OFFERINGS */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-black text-[#0E382F] uppercase tracking-wider">
                Current Term Offerings (AY 2024–2025 • Odd Semester)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedEntity.data.currentOfferings?.map((offering: any) => (
                  <div
                    key={offering.offeringId}
                    className="p-4 rounded-2xl bg-[#F8F9F5] border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-black text-xs text-[#0E382F]">
                        {offering.courseCode} • {offering.section}
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {offering.overallAttainment}% Met
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      {offering.courseName}
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Students</span>
                        <span className="font-bold text-slate-700">{offering.studentCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Direct Exam</span>
                        <span className="font-bold text-slate-700">{offering.directScore}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Marks Status</span>
                        <span className="font-bold text-emerald-700">100% Synced</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* HISTORICAL TEACHING PORTFOLIO TABLE */}
            <div className="space-y-3 pt-4 border-t border-[#EEF3F0]">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-[#0E382F] uppercase tracking-wider">
                  Previous Semesters Teaching History &amp; CO Attainments
                </h3>
                <span className="text-[11px] text-slate-500 font-medium">Longitudinal Accreditation Record</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                      <th className="py-3 px-4">Academic Term</th>
                      <th className="py-3 px-4">Course & Title</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Students</th>
                      <th className="py-3 px-4">Direct (80%)</th>
                      <th className="py-3 px-4">Indirect (20%)</th>
                      <th className="py-3 px-4">Overall Score</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF3F0]">
                    {selectedEntity.data.historicalOfferings?.map((hist: any, idx: number) => (
                      <tr key={idx} className="hover:bg-[#FAFBF9] transition">
                        <td className="py-3 px-4 font-bold text-[#0E382F]">{hist.academicYear}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{hist.courseCode}</div>
                          <div className="text-[10px] text-slate-500">{hist.courseName}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.section}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.studentCount}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.directScore}%</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.indirectScore}%</td>
                        <td className="py-3 px-4 font-black text-[#0E382F]">
                          {hist.overallScore} / 3.0
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                            hist.status === 'MET'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {hist.status === 'MET' ? 'BENCHMARK MET' : 'GAP DETECTED'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>
      )}

      {/* ============================================================= */}
      {/* CASE C: DEFAULT DEPARTMENT METRICS & GROUND TRUTH TABLE       */}
      {/* ============================================================= */}
      {!selectedEntity && (
        <>
          {/* 5 DEPARTMENT METRICS */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            
            <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Active B.Tech Cohort</span>
                <div className="text-2xl font-black text-[#0E382F] mt-2">240 Students</div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
                <span className="text-[#0E382F] font-bold">4 Sections (A-D)</span>
                <span className="text-emerald-700 font-extrabold">Active</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Active Courses</span>
                <div className="text-2xl font-black text-[#0E382F] mt-2">5 Offerings</div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
                <span className="text-emerald-700 font-bold">18 Total Credits</span>
                <span className="text-xs font-bold text-slate-500">R2022 Reg</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">CO-PO Matrix Status</span>
                <div className="text-2xl font-black text-emerald-700 mt-2">100%</div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
                <span className="text-emerald-700 font-bold">All 5 Mapped</span>
                <span className="text-[#0E382F] font-bold">Verified</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Department Attainment</span>
                <div className="text-2xl font-black text-[#0E382F] mt-2">81.7%</div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
                <span className="text-emerald-700 font-bold">Target 80% Met</span>
                <span className="text-emerald-700 font-black">4/5 Courses</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between col-span-2 lg:col-span-1">
              <div>
                <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">CQI Gap Alerts</span>
                <div className="text-2xl font-black text-amber-600 mt-2">1 Course</div>
              </div>
              <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
                <span className="text-amber-700 font-bold">CS303 (77.2%)</span>
                <span className="text-slate-500 font-bold">Action Needed</span>
              </div>
            </div>

          </div>

          {/* DEPARTMENT COURSE ATTAINMENT & CQI GAP TRACKER TABLE */}
          <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
              <div>
                <h2 className="text-base font-black text-[#0E382F]">
                  Course Outcome Attainment & CQI Analysis Ledger
                </h2>
                <p className="text-xs text-[#52665C]">
                  Computed direct evaluation (40% CIE + 60% SEE) combined with 20% indirect survey input.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/co-attainment"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F9F5] border border-[#D5E2DB] text-xs font-bold text-[#0E382F] hover:bg-[#E8F5EF]"
                >
                  <BarChart4 className="w-3.5 h-3.5 text-[#0E382F]" />
                  <span>Full Attainment Engine</span>
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                    <th className="py-3 px-4">Course & Code</th>
                    <th className="py-3 px-4">Instructor</th>
                    <th className="py-3 px-4">Direct (80%)</th>
                    <th className="py-3 px-4">Indirect (20%)</th>
                    <th className="py-3 px-4">Final Attain %</th>
                    <th className="py-3 px-4">NBA Benchmark</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">CQI Improvement Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3F0]">
                  {courseAttainmentList.map((item) => (
                    <tr key={item.code} className="hover:bg-[#FAFBF9] transition">
                      <td className="py-3.5 px-4 font-bold text-[#0E382F]">
                        <div className="font-extrabold">{item.code}</div>
                        <div className="text-[10px] text-[#52665C] font-semibold">{item.name}</div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">{item.faculty}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{item.direct}%</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">{item.indirect}%</td>
                      <td className="py-3.5 px-4 font-black text-[#0E382F]">
                        <span className={`px-2 py-0.5 rounded-md ${
                          item.status === 'MET'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}>
                          {item.final}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-500">{item.target}%</td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                          item.status === 'MET'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {item.status === 'MET' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              BENCHMARK MET
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              GAP DETECTED
                            </>
                          )}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600 max-w-xs">
                        {item.cqi}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </>
      )}

    </div>
  );
}
