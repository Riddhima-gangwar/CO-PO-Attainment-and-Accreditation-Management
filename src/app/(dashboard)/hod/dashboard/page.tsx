'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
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
  ChevronUp, 
  Building, 
  Star, 
  Target, 
  Briefcase,
  FileSpreadsheet,
  Send,
  FileText,
  Check,
  HelpCircle,
  Filter,
  Lock,
  Unlock,
  AlertOctagon,
  Calendar,
  ExternalLink,
  Info
} from 'lucide-react';

interface OmnisearchStudentItem {
  type: 'STUDENT';
  id: string;
  rollNumber: string;
  registrationNo: string;
  fullName: string;
  semester: number;
  section: string;
  overallMarksPercent: number | null;
  isAtRisk: boolean;
}

interface OmnisearchFacultyItem {
  type: 'FACULTY';
  id: string;
  fullName: string;
  email: string;
  assignedCourses: Array<{
    offeringId: string;
    courseCode: string;
    courseName: string;
    section: string;
    semester: number;
    attainmentPercent: number | null;
  }>;
  marksCompletionPercent: number;
  avgCoAttainment: number | null;
  status: 'MET' | 'GAP' | 'PENDING';
}

interface OmnisearchCourseItem {
  type: 'COURSE';
  id: string;
  code: string;
  title: string;
  credits: number;
  semester: number;
  mappedCoCount: number;
  latestScore: number | null;
  attainmentPercent: number | null;
  status: 'MET' | 'GAP' | 'PENDING';
}

interface OmnisearchResults {
  students: OmnisearchStudentItem[];
  faculty: OmnisearchFacultyItem[];
  courses: OmnisearchCourseItem[];
}

interface RosterCoItem {
  id: string;
  code: string;
  bloomLevel: string;
  description: string;
  attainmentPercent: number | null;
  status: 'MET' | 'GAP' | 'PENDING';
}

interface RosterOffering {
  offeringId: string;
  course: {
    id: string;
    code: string;
    title: string;
    semester: number;
    credits: number;
  };
  section: string;
  academicYear: string;
  faculty: {
    id: string;
    fullName: string;
    email: string;
  } | null;
  enrolledCount: number;
  marksCompletionPercent: number;
  overallAttainmentPercent: number | null;
  overallStatus: 'MET' | 'GAP' | 'PENDING';
  coBreakdown: RosterCoItem[];
}

interface CoLedgerItem {
  coId: string;
  coCode: string;
  bloomLevel: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  facultyName: string;
  directPercent: number | null;
  indirectPercent: number | null;
  finalPercent: number | null;
  attainmentLevel: 'L3' | 'L2' | 'L1' | 'L0' | 'PENDING';
  status: 'MET' | 'GAP' | 'PENDING';
  rootCauseTag: string;
  hasActiveCqi: boolean;
}

interface CqiDirectiveRecord {
  id: string;
  departmentId: string | null;
  courseId: string | null;
  courseCode: string;
  coCode: string | null;
  section: string;
  facultyId: string | null;
  facultyName: string;
  studentId: string | null;
  interventionType: string;
  dueDate: string | null;
  notes: string;
  status: 'OPEN' | 'RESOLVED';
  issuedBy: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

interface AtRiskApiStudent {
  studentId: string;
  rollNumber: string;
  fullName: string;
  semester: number;
  section: string;
  overallPercent: number;
  riskLevel: 'CRITICAL' | 'AT_RISK';
  weakestCourses: Array<{
    courseId: string;
    courseCode: string;
    facultyId: string | null;
    facultyName: string;
    percent: number;
  }>;
  laggingCos: Array<{
    courseCode: string;
    coCode: string;
    percent: number;
  }>;
  hasActiveIntervention: boolean;
}

interface SarMatrixOutcome {
  id: string;
  code: string;
  type: 'PO' | 'PSO';
  title: string;
  target: number;
  attainedScore: number | null;
  attainedPercent: number | null;
  mappedCoursesCount: number;
  status: 'MET' | 'GAP' | 'PENDING';
  contributingCourses: Array<{
    courseCode: string;
    courseTitle: string;
    weight: number;
    scoreOutOf3: number | null;
  }>;
}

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

interface SarMatrixSummary {
  totalOutcomes: number;
  metCount: number;
  gapCount: number;
  pendingCount: number;
  targetBenchmark: number;
  overallAvgScore: number;
}

interface AtRiskStudent {
  id: string;
  uid: string;
  name: string;
  section: string;
  courseCode: string;
  courseName: string;
  laggingCo: string;
  currentMarks: number;
  totalMarks: number;
  attendancePercent: number;
  remedialStatus: 'PENDING_DIRECTIVE' | 'CLINIC_SCHEDULED' | 'MENTOR_ASSIGNED';
}

interface HodOverviewResponse {
  success: boolean;
  viewerRole: string;
  canSwitchDepartment: boolean;
  department: {
    id: string;
    name: string;
    code: string;
    school: string;
    hodName: string;
    hodEmail: string | null;
  };
  availableDepartments: Array<{
    id: string;
    code: string;
    name: string;
    hodName: string;
  }>;
  kpis: {
    studentCohort: {
      totalStudents: number;
      activeSections: number;
      activeCourses: number;
      totalCredits: number;
    };
    deptAttainment: {
      scoreOutOf3: number;
      percentage: number;
      benchmarkPercentage: number;
      benchmarkScore: number;
      coursesMet: number;
      totalEvaluatedCourses: number;
    };
    sarReadiness: {
      percentage: number;
      mappedCourses: number;
      attainmentCourses: number;
      readyCourses: number;
      totalCourses: number;
      poCount: number;
      psoCount: number;
    };
    cqiAlerts: {
      totalAlerts: number;
      laggingCoCount: number;
      atRiskStudentsCount: number;
      detail: string;
    };
  };
  isLocked: boolean;
  lockedAt: string | null;
  lockedBy: string | null;
}

export default function HodDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Omnisearch State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OmnisearchResults>({
    students: [],
    faculty: [],
    courses: [],
  });
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Active Dossier State (null = default department view)
  const [selectedEntity, setSelectedEntity] = useState<{
    type: 'STUDENT' | 'FACULTY' | 'COURSE';
    data: any;
  } | null>(null);
  const [isLoadingDossier, setIsLoadingDossier] = useState(false);
  const [activeStudentSem, setActiveStudentSem] = useState<number>(3);
  const [studentViewTab, setStudentViewTab] = useState<'courses' | 'pos'>('courses');
  const [expandedCourseCo, setExpandedCourseCo] = useState<string | null>('CS301');

  // Live HOD Overview State (from Prisma DB via /api/hod/overview)
  const [overview, setOverview] = useState<HodOverviewResponse | null>(null);
  const [isLoadingOverview, setIsLoadingOverview] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<string | null>(null);

  // Multi-Discipline / Course HOD Perspective State (kept for existing tabs until wired)
  const [selectedDiscipline, setSelectedDiscipline] = useState<'PHY' | 'CSE' | 'MTH' | 'ECE'>('CSE');
  const [hodTab, setHodTab] = useState<'faculties' | 'courses' | 'at_risk' | 'nba_matrix'>('faculties');
  const [expandedClassCo, setExpandedClassCo] = useState<string | null>('CS301-SecA');

  // Live Tab 1 Roster State (from Prisma DB via /api/hod/roster)
  const [rosterItems, setRosterItems] = useState<RosterOffering[]>([]);
  const [isLoadingRoster, setIsLoadingRoster] = useState(true);
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [rosterFilter, setRosterFilter] = useState<'ALL' | 'GAP' | 'PENDING'>('ALL');
  const [rosterSearch, setRosterSearch] = useState('');
  const [expandedRosterCoKey, setExpandedRosterCoKey] = useState<string | null>(null);
  const [remindingOfferingId, setRemindingOfferingId] = useState<string | null>(null);

  // Live Tab 2 CO Ledger State (from Prisma DB via /api/hod/co-ledger)
  const [coLedgerItems, setCoLedgerItems] = useState<CoLedgerItem[]>([]);
  const [isLoadingCoLedger, setIsLoadingCoLedger] = useState(true);
  const [coLedgerError, setCoLedgerError] = useState<string | null>(null);
  const [coLedgerFilter, setCoLedgerFilter] = useState<'ALL' | 'GAP' | 'MET' | 'PENDING'>('ALL');
  const [coLedgerCourseFilter, setCoLedgerCourseFilter] = useState<string>('ALL');

  // Interactive Filters (for remaining tabs until wired)
  const [facultyFilter, setFacultyFilter] = useState<'ALL' | 'MET' | 'GAP'>('ALL');
  const [courseFilter, setCourseFilter] = useState<'ALL' | 'MET' | 'GAP'>('ALL');
  const [facultySearch, setFacultySearch] = useState('');

  // Interactive Operational Modals
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimestamp, setLockTimestamp] = useState<string | null>(null);
  const [lockSha256, setLockSha256] = useState<string | null>(null);
  const [copiedSha256, setCopiedSha256] = useState(false);
  const [isProcessingLock, setIsProcessingLock] = useState(false);
  const [isExportingSar, setIsExportingSar] = useState(false);

  const [isDirectiveModalOpen, setIsDirectiveModalOpen] = useState(false);
  const [directiveCourse, setDirectiveCourse] = useState('CS301');
  const [directiveCoCode, setDirectiveCoCode] = useState('');
  const [directiveSection, setDirectiveSection] = useState('Section A');
  const [directiveFaculty, setDirectiveFaculty] = useState('Prof. David Chen');
  const [directiveActionType, setDirectiveActionType] = useState('Problem Clinic');
  const [directiveDueDate, setDirectiveDueDate] = useState('');
  const [directiveNotes, setDirectiveNotes] = useState('');
  const [isDispatchingDirective, setIsDispatchingDirective] = useState(false);

  // Live CQI Directives Tracker State (from Prisma DB via /api/hod/cqi)
  const [cqiDirectives, setCqiDirectives] = useState<CqiDirectiveRecord[]>([]);
  const [cqiOpenCount, setCqiOpenCount] = useState(0);
  const [cqiResolvedCount, setCqiResolvedCount] = useState(0);
  const [isLoadingCqi, setIsLoadingCqi] = useState(true);
  const [isCqiDrawerOpen, setIsCqiDrawerOpen] = useState(false);
  const [resolvingCqiId, setResolvingCqiId] = useState<string | null>(null);

  // Live Tab 3 At-Risk Students State (from Prisma DB via /api/hod/at-risk)
  const [atRiskItems, setAtRiskItems] = useState<AtRiskApiStudent[]>([]);
  const [isLoadingAtRisk, setIsLoadingAtRisk] = useState(true);
  const [atRiskError, setAtRiskError] = useState<string | null>(null);
  const [atRiskFilter, setAtRiskFilter] = useState<'ALL' | 'CRITICAL' | 'NEEDS_INTERVENTION'>('ALL');
  const [atRiskCourseFilter, setAtRiskCourseFilter] = useState<string>('ALL');
  const [selectedAtRiskIds, setSelectedAtRiskIds] = useState<string[]>([]);
  const [isSchedulingClinic, setIsSchedulingClinic] = useState(false);

  // Live Tab 4 SAR Criterion 3 Matrix State (from Prisma DB via /api/hod/sar-matrix)
  const [sarOutcomes, setSarOutcomes] = useState<SarMatrixOutcome[]>([]);
  const [sarSummary, setSarSummary] = useState<SarMatrixSummary | null>(null);
  const [isLoadingSar, setIsLoadingSar] = useState(true);
  const [sarError, setSarError] = useState<string | null>(null);
  const [sarFilter, setSarFilter] = useState<'ALL' | 'PO' | 'PSO' | 'GAP'>('ALL');
  const [expandedSarOutcomeId, setExpandedSarOutcomeId] = useState<string | null>(null);

  // At-Risk Student State
  const [atRiskStudents, setAtRiskStudents] = useState<AtRiskStudent[]>([
    {
      id: 'ar-01',
      uid: '22CSE041',
      name: 'Rohan Kulkarni',
      section: 'Section D',
      courseCode: 'CS303',
      courseName: 'Operating Systems & Systems Prog.',
      laggingCo: 'CO3 (Process Scheduling & Deadlocks)',
      currentMarks: 14,
      totalMarks: 30,
      attendancePercent: 68,
      remedialStatus: 'PENDING_DIRECTIVE'
    },
    {
      id: 'ar-02',
      uid: '22CSE089',
      name: 'Meera Nair',
      section: 'Section D',
      courseCode: 'CS303',
      courseName: 'Operating Systems & Systems Prog.',
      laggingCo: 'CO3 (Process Scheduling & Deadlocks)',
      currentMarks: 16,
      totalMarks: 30,
      attendancePercent: 71,
      remedialStatus: 'PENDING_DIRECTIVE'
    },
    {
      id: 'ar-03',
      uid: '22CSE114',
      name: 'Kabir Singh',
      section: 'Section D',
      courseCode: 'CS303',
      courseName: 'Operating Systems & Systems Prog.',
      laggingCo: 'CO3 (Process Scheduling & Deadlocks)',
      currentMarks: 17,
      totalMarks: 30,
      attendancePercent: 74,
      remedialStatus: 'CLINIC_SCHEDULED'
    }
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch Live Department Context & 4 Vital KPIs from Prisma DB
  const fetchOverview = useCallback(async (deptId?: string | null) => {
    setIsLoadingOverview(true);
    setOverviewError(null);
    try {
      const url = deptId
        ? `/api/hod/overview?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/overview';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load HOD overview');
      }
      setOverview(data);
      setIsLocked(Boolean(data.isLocked));
      if (data.lockedAt) {
        setLockTimestamp(
          new Date(data.lockedAt).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        );
      } else {
        setLockTimestamp(null);
      }
      const deptCode = data.department?.code;
      if (deptCode === 'CSE' || deptCode === 'PHY' || deptCode === 'MTH' || deptCode === 'ECE') {
        setSelectedDiscipline(deptCode);
      }
    } catch (err: any) {
      setOverviewError(err?.message || 'Unable to connect to department overview service.');
    } finally {
      setIsLoadingOverview(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview(selectedDepartmentId);
  }, [fetchOverview, selectedDepartmentId]);

  // Fetch Live Tab 1 Faculty & Section Roster from Prisma DB
  const fetchRoster = useCallback(async (deptId?: string | null) => {
    setIsLoadingRoster(true);
    setRosterError(null);
    try {
      const url = deptId
        ? `/api/hod/roster?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/roster';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load faculty roster');
      }
      setRosterItems(data.roster || []);
    } catch (err: any) {
      setRosterError(err?.message || 'Unable to load teaching roster.');
    } finally {
      setIsLoadingRoster(false);
    }
  }, []);

  useEffect(() => {
    fetchRoster(selectedDepartmentId);
  }, [fetchRoster, selectedDepartmentId]);

  // Fetch Live Tab 2 CO Attainment & CQI Ledger from Prisma DB
  const fetchCoLedger = useCallback(async (deptId?: string | null) => {
    setIsLoadingCoLedger(true);
    setCoLedgerError(null);
    try {
      const url = deptId
        ? `/api/hod/co-ledger?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/co-ledger';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load CO ledger');
      }
      setCoLedgerItems(data.ledger || []);
    } catch (err: any) {
      setCoLedgerError(err?.message || 'Unable to load CO attainment ledger.');
    } finally {
      setIsLoadingCoLedger(false);
    }
  }, []);

  useEffect(() => {
    fetchCoLedger(selectedDepartmentId);
  }, [fetchCoLedger, selectedDepartmentId]);

  // Fetch Live CQI Directives from Prisma DB
  const fetchCqiDirectives = useCallback(async (deptId?: string | null) => {
    setIsLoadingCqi(true);
    try {
      const url = deptId
        ? `/api/hod/cqi?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/cqi';
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setCqiDirectives(data.directives || []);
        setCqiOpenCount(data.openCount ?? 0);
        setCqiResolvedCount(data.resolvedCount ?? 0);
      }
    } catch (err) {
      console.error('Failed to load CQI directives:', err);
    } finally {
      setIsLoadingCqi(false);
    }
  }, []);

  useEffect(() => {
    fetchCqiDirectives(selectedDepartmentId);
  }, [fetchCqiDirectives, selectedDepartmentId]);

  // Fetch Live Tab 3 At-Risk Students from Prisma DB
  const fetchAtRisk = useCallback(async (deptId?: string | null) => {
    setIsLoadingAtRisk(true);
    setAtRiskError(null);
    try {
      const url = deptId
        ? `/api/hod/at-risk?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/at-risk';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load at-risk students');
      }
      setAtRiskItems(data.students || []);
    } catch (err: any) {
      setAtRiskError(err?.message || 'Unable to load at-risk cohort.');
    } finally {
      setIsLoadingAtRisk(false);
    }
  }, []);

  useEffect(() => {
    fetchAtRisk(selectedDepartmentId);
  }, [fetchAtRisk, selectedDepartmentId]);

  // Fetch Live Tab 4 NBA SAR Criterion 3 Matrix from Prisma DB
  const fetchSarMatrix = useCallback(async (deptId?: string | null) => {
    setIsLoadingSar(true);
    setSarError(null);
    try {
      const url = deptId
        ? `/api/hod/sar-matrix?departmentId=${encodeURIComponent(deptId)}`
        : '/api/hod/sar-matrix';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load SAR compliance matrix');
      }
      setSarOutcomes(data.outcomes || []);
      setSarSummary(data.summary || null);
    } catch (err: any) {
      setSarError(err?.message || 'Unable to load SAR matrix.');
    } finally {
      setIsLoadingSar(false);
    }
  }, []);

  useEffect(() => {
    fetchSarMatrix(selectedDepartmentId);
  }, [fetchSarMatrix, selectedDepartmentId]);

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

  // Keyboard shortcut: '/' focuses HOD Omnisearch without conflicting with global Ctrl+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (!isTyping && e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Debounced grouped search across Students, Faculty, and Courses
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setSearchResults({ students: [], faculty: [], courses: [] });
      setShowDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const deptParam = selectedDepartmentId
          ? `&departmentId=${encodeURIComponent(selectedDepartmentId)}`
          : '';
        const res = await fetch(
          `/api/hod/omnisearch?q=${encodeURIComponent(searchQuery.trim())}${deptParam}`
        );
        if (res.ok) {
          const data = await res.json();
          setSearchResults({
            students: data.students || [],
            faculty: data.faculty || [],
            courses: data.courses || [],
          });
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Failed to fetch omnisearch results:', err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedDepartmentId]);

  // Load Full 360° Dossier for selected entity (Student, Faculty, or Course)
  const handleSelectEntity = async (
    type: 'STUDENT' | 'FACULTY' | 'COURSE',
    id: string
  ) => {
    setShowDropdown(false);
    setIsLoadingDossier(true);
    try {
      const deptParam = selectedDepartmentId
        ? `&departmentId=${encodeURIComponent(selectedDepartmentId)}`
        : '';
      const res = await fetch(
        `/api/hod/omnisearch?entityType=${type}&id=${encodeURIComponent(id)}${deptParam}`
      );
      if (res.ok) {
        const data = await res.json();
        setSelectedEntity({ type, data });
        if (type === 'STUDENT' && data.semesters?.length > 0) {
          const maxSem = Math.max(...data.semesters.map((s: any) => s.semester));
          setActiveStudentSem(maxSem);
        }
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(err?.error || 'Failed to load dossier');
      }
    } catch (err) {
      console.error('Failed to load dossier:', err);
      showToast('Error loading dossier');
    } finally {
      setIsLoadingDossier(false);
    }
  };

  // Quick lookup helper for Faculty chip by name
  const handleQuickFacultyLookup = async (nameQuery: string) => {
    setIsLoadingDossier(true);
    try {
      const deptParam = selectedDepartmentId
        ? `&departmentId=${encodeURIComponent(selectedDepartmentId)}`
        : '';
      const res = await fetch(
        `/api/hod/omnisearch?q=${encodeURIComponent(nameQuery)}${deptParam}`
      );
      if (res.ok) {
        const data = await res.json();
        const firstFaculty = data.faculty?.[0];
        if (firstFaculty) {
          await handleSelectEntity('FACULTY', firstFaculty.id);
          return;
        }
      }
      showToast('No matching faculty found in department');
    } catch {
      showToast('Error looking up faculty');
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

  // Execute SHA-256 cryptographic snapshot lock via POST /api/hod/lock
  const handleConfirmLock = async () => {
    setIsProcessingLock(true);
    try {
      const res = await fetch('/api/hod/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentId: selectedDepartmentId || overview?.department.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to lock department attainment');
      }
      setIsLocked(true);
      setLockSha256(data.sha256Hash || null);
      if (data.lockedAt) {
        setLockTimestamp(
          new Date(data.lockedAt).toLocaleString('en-IN', {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
        );
      }
      showToast('Department Attainment sealed with SHA-256 cryptographic hash.');
      await fetchOverview(selectedDepartmentId);
    } catch (err: any) {
      showToast(err?.message || 'Error locking department attainment');
    } finally {
      setIsProcessingLock(false);
    }
  };

  const handleCopySha256 = async () => {
    if (!lockSha256) return;
    try {
      await navigator.clipboard.writeText(lockSha256);
      setCopiedSha256(true);
      showToast('SHA-256 hash copied to clipboard.');
      setTimeout(() => setCopiedSha256(false), 2000);
    } catch {
      showToast('Unable to copy hash.');
    }
  };

  // Dispatch CQI Remediation Directive (Persists to Prisma DB via POST /api/hod/cqi)
  const handleDispatchDirective = async () => {
    if (!directiveCourse.trim()) {
      showToast('Please select a target course.');
      return;
    }
    setIsDispatchingDirective(true);
    try {
      const matchedRoster = rosterItems.find(
        (r) => r.course.code === directiveCourse
      );
      const res = await fetch('/api/hod/cqi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentId: selectedDepartmentId || overview?.department.id,
          courseId: matchedRoster?.course.id || null,
          courseCode: directiveCourse,
          coCode: directiveCoCode || null,
          section: directiveSection || 'All Sections',
          facultyId: matchedRoster?.faculty?.id || null,
          facultyName: directiveFaculty || 'Course Faculty',
          interventionType: directiveActionType,
          dueDate: directiveDueDate || null,
          notes: directiveNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to issue CQI directive');
      }
      setIsDirectiveModalOpen(false);
      setDirectiveNotes('');
      setDirectiveCoCode('');
      showToast(
        `CQI Directive (${directiveActionType}) issued for ${directiveCourse}${directiveCoCode ? ` • ${directiveCoCode}` : ''}.`
      );
      await Promise.all([
        fetchCqiDirectives(selectedDepartmentId),
        fetchOverview(selectedDepartmentId),
        fetchCoLedger(selectedDepartmentId),
      ]);
    } catch (err: any) {
      showToast(err?.message || 'Error dispatching CQI directive');
    } finally {
      setIsDispatchingDirective(false);
    }
  };

  // Resolve CQI Directive (Persists via PATCH /api/hod/cqi)
  const handleResolveDirective = async (id: string) => {
    setResolvingCqiId(id);
    try {
      const res = await fetch('/api/hod/cqi', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          departmentId: selectedDepartmentId || overview?.department.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to resolve directive');
      }
      showToast('CQI Directive marked as RESOLVED.');
      await Promise.all([
        fetchCqiDirectives(selectedDepartmentId),
        fetchOverview(selectedDepartmentId),
        fetchCoLedger(selectedDepartmentId),
      ]);
    } catch (err: any) {
      showToast(err?.message || 'Error resolving directive');
    } finally {
      setResolvingCqiId(null);
    }
  };

  // Open Directive modal prefilled for a course/faculty
  const handleOpenDirectiveFor = (
    courseCode: string,
    section: string,
    facultyName: string,
    coCode = ''
  ) => {
    setDirectiveCourse(courseCode);
    setDirectiveSection(section);
    setDirectiveFaculty(facultyName);
    setDirectiveCoCode(coCode);
    setIsDirectiveModalOpen(true);
  };

  // 1-Click Faculty Marks Entry Reminder via POST /api/hod/cqi
  const handleRemindFaculty = async (row: RosterOffering) => {
    setRemindingOfferingId(row.offeringId);
    try {
      const res = await fetch('/api/hod/cqi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          departmentId: selectedDepartmentId || overview?.department.id,
          courseId: row.course.id,
          courseCode: row.course.code,
          section: `Section ${row.section}`,
          facultyId: row.faculty?.id || null,
          facultyName: row.faculty?.fullName || 'Course Faculty',
          interventionType: 'Marks Entry Reminder',
          notes: `Please complete remaining marks entry for ${row.course.code} Section ${row.section} (${row.marksCompletionPercent}% synced).`,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'Failed to send reminder');
      }
      showToast(`Marks entry reminder sent to ${row.faculty?.fullName || 'Faculty'} (${row.course.code}).`);
      await fetchCqiDirectives(selectedDepartmentId);
    } catch (err: any) {
      showToast(err?.message || 'Error sending reminder');
    } finally {
      setRemindingOfferingId(null);
    }
  };

  // Export Official NBA SAR Criterion 3 CSV via GET /api/hod/export-sar
  const handleExportSarDossier = async () => {
    setIsExportingSar(true);
    try {
      const deptParam = selectedDepartmentId
        ? `?departmentId=${encodeURIComponent(selectedDepartmentId)}`
        : '';
      const res = await fetch(`/api/hod/export-sar${deptParam}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err?.error || 'Failed to export SAR dossier');
      }
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      const fileName =
        match?.[1] ||
        `NBA_SAR_Criterion3_${overview?.department.code || 'DEPT'}_${new Date().toISOString().slice(0, 10)}.csv`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast(`Official SAR Dossier (${fileName}) downloaded.`);
    } catch (err: any) {
      showToast(err?.message || 'Error exporting SAR dossier');
    } finally {
      setIsExportingSar(false);
    }
  };

  // Multi-Department Intelligence Registry & HOD Perspective Ground Truth
  const departmentRegistry: Record<'PHY' | 'CSE' | 'MTH' | 'ECE', {
    code: string;
    name: string;
    school: string;
    hodName: string;
    hodTitle: string;
    hodEmpId: string;
    metrics: {
      cohort: string;
      sections: string;
      activeCourses: string;
      totalCredits: string;
      matrixStatus: string;
      deptAttainment: string;
      targetMet: string;
      cqiGaps: string;
      cqiDetail: string;
    };
    courses: Array<{
      code: string;
      name: string;
      faculty: string;
      credits: number;
      direct: number;
      indirect: number;
      final: number;
      target: number;
      status: 'MET' | 'GAP';
      cqi: string;
    }>;
    faculties: Array<{
      id: string;
      empId: string;
      name: string;
      designation: string;
      specialization: string;
      experience: string;
      email: string;
      overallScore: number;
      directScore: number;
      indirectScore: number;
      target: number;
      status: 'MET' | 'GAP';
      rating: number;
      studentSatisfaction: number;
      classes: Array<{
        id: string;
        courseCode: string;
        courseName: string;
        section: string;
        type: 'Lecture' | 'Laboratory' | 'Tutorial';
        room: string;
        schedule: string;
        enrolled: number;
        attainedCount: number;
        attainedPercent: number;
        classAvgScore: number;
        status: 'MET' | 'GAP';
        variance: string;
        cos: Array<{
          code: string;
          title: string;
          bloom: string;
          attainedCount: number;
          totalStudents: number;
          attainedPercent: number;
          avgScore: number;
          status: 'MET' | 'GAP';
        }>;
        remarks: string;
      }>;
    }>;
  }> = {
    CSE: {
      code: 'CSE',
      name: 'School of Computer Science & Engineering',
      school: 'School of Computer Science & Engineering (SCSE)',
      hodName: 'Dr. Sarah Jenkins, Ph.D. (Stanford / IITB)',
      hodTitle: 'Head of Department (CSE) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-CSE-001',
      metrics: {
        cohort: '240 Students',
        sections: '4 Sections (A-D)',
        activeCourses: '5 Core Courses',
        totalCredits: '18 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '81.7%',
        targetMet: '4/5 Courses Met',
        cqiGaps: '1 Course Alert',
        cqiDetail: 'CS303 Operating Systems (77.2%)'
      },
      courses: [
        { code: 'CS301', name: 'Data Structures & Algorithms', faculty: 'Prof. David Chen', credits: 4.0, direct: 83.5, indirect: 88.0, final: 84.4, target: 80.0, status: 'MET', cqi: 'Target exceeded; introduce competitive programming modules' },
        { code: 'CS302', name: 'Database Management Systems', faculty: 'Prof. Ananya Roy', credits: 4.0, direct: 80.2, indirect: 85.0, final: 81.2, target: 80.0, status: 'MET', cqi: 'Maintain query optimization laboratory rubrics' },
        { code: 'CS303', name: 'Operating Systems & Systems Prog.', faculty: 'Prof. Vikram Joshi', credits: 4.0, direct: 76.0, indirect: 82.0, final: 77.2, target: 80.0, status: 'GAP', cqi: 'CQI Mandate: Add remedial process scheduling problem clinics' },
        { code: 'CS304', name: 'Computer Networks & Protocols', faculty: 'Prof. Sneha Verma', credits: 3.0, direct: 83.0, indirect: 87.5, final: 83.9, target: 80.0, status: 'MET', cqi: 'Wireshark packet capture practical sessions effective' },
        { code: 'CS305', name: 'Theory of Computation', faculty: 'Dr. Sarah Jenkins', credits: 3.0, direct: 81.0, indirect: 84.0, final: 81.6, target: 80.0, status: 'MET', cqi: 'Automata proofs tutorial coverage met criteria' }
      ],
      faculties: [
        {
          id: 'fac-cse-01',
          empId: 'LPU-CSE-1021',
          name: 'Prof. David Chen',
          designation: 'Associate Professor',
          specialization: 'Advanced Algorithms, Graph Theory & Data Structures',
          experience: '12 Years Academic Experience',
          email: 'david.chen@lpu.co.in',
          overallScore: 84.4,
          directScore: 83.5,
          indirectScore: 88.0,
          target: 80.0,
          status: 'MET',
          rating: 4.8,
          studentSatisfaction: 95,
          classes: [
            {
              id: 'CS301-SecA',
              courseCode: 'CS301',
              courseName: 'Data Structures & Algorithms',
              section: 'Section A (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 201',
              schedule: 'Mon, Wed, Fri (10:00 - 11:00 AM)',
              enrolled: 60,
              attainedCount: 53,
              attainedPercent: 88.3,
              classAvgScore: 85.1,
              status: 'MET',
              variance: '+3.9% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Asymptotic Analysis & Recurrences', bloom: 'Analyze (L4)', attainedCount: 55, totalStudents: 60, attainedPercent: 91.7, avgScore: 87.5, status: 'MET' },
                { code: 'CO2', title: 'Self-Balancing Trees (AVL, Red-Black)', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 83.9, status: 'MET' },
                { code: 'CO3', title: 'Dynamic Programming & Greedy Algorithms', bloom: 'Evaluate (L5)', attainedCount: 51, totalStudents: 60, attainedPercent: 85.0, avgScore: 82.8, status: 'MET' },
                { code: 'CO4', title: 'Graph Traversal & Shortest Paths (Dijkstra, Bellman-Ford)', bloom: 'Apply (L3)', attainedCount: 54, totalStudents: 60, attainedPercent: 90.0, avgScore: 86.2, status: 'MET' }
              ],
              remarks: 'Strong performance on algorithmic problem solving platforms. CIE benchmarks exceeded.'
            },
            {
              id: 'CS301-SecB',
              courseCode: 'CS301',
              courseName: 'Data Structures & Algorithms',
              section: 'Section B (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 202',
              schedule: 'Mon, Wed, Fri (11:15 - 12:15 PM)',
              enrolled: 60,
              attainedCount: 51,
              attainedPercent: 85.0,
              classAvgScore: 82.4,
              status: 'MET',
              variance: '+0.6% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Asymptotic Analysis & Recurrences', bloom: 'Analyze (L4)', attainedCount: 53, totalStudents: 60, attainedPercent: 88.3, avgScore: 84.6, status: 'MET' },
                { code: 'CO2', title: 'Self-Balancing Trees (AVL, Red-Black)', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 49, totalStudents: 60, attainedPercent: 81.7, avgScore: 80.2, status: 'MET' },
                { code: 'CO3', title: 'Dynamic Programming & Greedy Algorithms', bloom: 'Evaluate (L5)', attainedCount: 50, totalStudents: 60, attainedPercent: 83.3, avgScore: 81.5, status: 'MET' },
                { code: 'CO4', title: 'Graph Traversal & Shortest Paths (Dijkstra, Bellman-Ford)', bloom: 'Apply (L3)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 83.3, status: 'MET' }
              ],
              remarks: 'Inter-section variance within standard NBA 5% threshold.'
            }
          ]
        },
        {
          id: 'fac-cse-02',
          empId: 'LPU-CSE-1035',
          name: 'Prof. Ananya Roy',
          designation: 'Assistant Professor',
          specialization: 'Relational Database Architecture, SQL Optimization & Distributed DBs',
          experience: '8 Years Academic Experience',
          email: 'ananya.roy@lpu.co.in',
          overallScore: 81.2,
          directScore: 80.2,
          indirectScore: 85.0,
          target: 80.0,
          status: 'MET',
          rating: 4.6,
          studentSatisfaction: 92,
          classes: [
            {
              id: 'CS302-SecA',
              courseCode: 'CS302',
              courseName: 'Database Management Systems',
              section: 'Section A (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 203',
              schedule: 'Tue, Thu (10:00 - 11:30 AM)',
              enrolled: 60,
              attainedCount: 49,
              attainedPercent: 81.7,
              classAvgScore: 80.8,
              status: 'MET',
              variance: '0.0% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'ER Modeling & Relational Algebra', bloom: 'Understand & Apply (L2/L3)', attainedCount: 54, totalStudents: 60, attainedPercent: 90.0, avgScore: 86.0, status: 'MET' },
                { code: 'CO2', title: 'SQL Queries, Joins, Subqueries & Triggers', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 51, totalStudents: 60, attainedPercent: 85.0, avgScore: 82.5, status: 'MET' },
                { code: 'CO3', title: 'Normalization Forms (1NF, 2NF, 3NF, BCNF)', bloom: 'Analyze (L4)', attainedCount: 47, totalStudents: 60, attainedPercent: 78.3, avgScore: 78.1, status: 'MET' },
                { code: 'CO4', title: 'Transaction Management, ACID & Concurrency Control', bloom: 'Evaluate (L5)', attainedCount: 46, totalStudents: 60, attainedPercent: 76.7, avgScore: 76.5, status: 'MET' }
              ],
              remarks: 'Solid hands-on PostgreSQL and MySQL laboratory assessments.'
            }
          ]
        },
        {
          id: 'fac-cse-03',
          empId: 'LPU-CSE-1048',
          name: 'Prof. Vikram Joshi',
          designation: 'Associate Professor',
          specialization: 'Operating Systems Kernel Design, Concurrent Computing & Virtualization',
          experience: '14 Years Academic Experience',
          email: 'vikram.joshi@lpu.co.in',
          overallScore: 77.2,
          directScore: 76.0,
          indirectScore: 82.0,
          target: 80.0,
          status: 'GAP',
          rating: 4.1,
          studentSatisfaction: 83,
          classes: [
            {
              id: 'CS303-SecD',
              courseCode: 'CS303',
              courseName: 'Operating Systems & Systems Prog.',
              section: 'Section D (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 206',
              schedule: 'Tue, Thu (02:00 - 03:30 PM)',
              enrolled: 60,
              attainedCount: 44,
              attainedPercent: 73.3,
              classAvgScore: 74.5,
              status: 'GAP',
              variance: '-8.4% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'OS Structures, System Calls & Interrupts', bloom: 'Understand (L2)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 83.0, status: 'MET' },
                { code: 'CO2', title: 'Process Scheduling & Inter-Process Communication', bloom: 'Apply (L3)', attainedCount: 46, totalStudents: 60, attainedPercent: 76.7, avgScore: 77.2, status: 'MET' },
                { code: 'CO3', title: 'Synchronization, Semaphores, Monitors & Deadlocks', bloom: 'Analyze (L4)', attainedCount: 36, totalStudents: 60, attainedPercent: 60.0, avgScore: 61.8, status: 'GAP' },
                { code: 'CO4', title: 'Virtual Memory, Paging, Segmentation & Page Replacement', bloom: 'Analyze (L4)', attainedCount: 42, totalStudents: 60, attainedPercent: 70.0, avgScore: 72.0, status: 'MET' }
              ],
              remarks: '⚠️ CQI REMEDIATION REQUIRED: 24 students had difficulty with synchronization semaphores (CO3). HOD directive mandated 6 hours of problem-solving clinics.'
            }
          ]
        },
        {
          id: 'fac-cse-04',
          empId: 'LPU-CSE-1072',
          name: 'Prof. Sneha Verma',
          designation: 'Assistant Professor',
          specialization: 'Computer Networking, TCP/IP Protocols & Network Security',
          experience: '6 Years Academic Experience',
          email: 'sneha.verma@lpu.co.in',
          overallScore: 83.9,
          directScore: 83.0,
          indirectScore: 87.5,
          target: 80.0,
          status: 'MET',
          rating: 4.7,
          studentSatisfaction: 94,
          classes: [
            {
              id: 'CS304-SecA',
              courseCode: 'CS304',
              courseName: 'Computer Networks & Protocols',
              section: 'Section A (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Room 304',
              schedule: 'Mon, Wed (03:00 - 04:30 PM)',
              enrolled: 60,
              attainedCount: 51,
              attainedPercent: 85.0,
              classAvgScore: 83.8,
              status: 'MET',
              variance: '+3.3% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'OSI Reference Model & TCP/IP Architecture', bloom: 'Understand (L2)', attainedCount: 56, totalStudents: 60, attainedPercent: 93.3, avgScore: 88.0, status: 'MET' },
                { code: 'CO2', title: 'Data Link Layer Protocols, Framing & Error Detection', bloom: 'Apply (L3)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 84.0, status: 'MET' },
                { code: 'CO3', title: 'Network Layer Routing Algorithms (OSPF, BGP, Distance Vector)', bloom: 'Analyze (L4)', attainedCount: 48, totalStudents: 60, attainedPercent: 80.0, avgScore: 81.2, status: 'MET' },
                { code: 'CO4', title: 'Transport Layer Congestion Control & Sliding Windows', bloom: 'Apply (L3)', attainedCount: 50, totalStudents: 60, attainedPercent: 83.3, avgScore: 82.5, status: 'MET' }
              ],
              remarks: 'Strong protocol simulation practicals using Cisco Packet Tracer and Wireshark.'
            }
          ]
        },
        {
          id: 'fac-cse-05',
          empId: 'LPU-HOD-CSE-001',
          name: 'Dr. Sarah Jenkins',
          designation: 'Professor & Head of Department',
          specialization: 'Theoretical Computer Science, Automata & Complexity Theory',
          experience: '18 Years Academic & Research Experience',
          email: 'sarah.jenkins@lpu.co.in',
          overallScore: 81.6,
          directScore: 81.0,
          indirectScore: 84.0,
          target: 80.0,
          status: 'MET',
          rating: 4.9,
          studentSatisfaction: 97,
          classes: [
            {
              id: 'CS305-SecA',
              courseCode: 'CS305',
              courseName: 'Theory of Computation',
              section: 'Section A (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 201',
              schedule: 'Mon, Wed (08:30 - 10:00 AM)',
              enrolled: 60,
              attainedCount: 49,
              attainedPercent: 81.7,
              classAvgScore: 81.2,
              status: 'MET',
              variance: '0.0% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Finite Automata (DFA, NFA) & Regular Expressions', bloom: 'Apply (L3)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 84.5, status: 'MET' },
                { code: 'CO2', title: 'Context-Free Grammars & Pushdown Automata', bloom: 'Analyze (L4)', attainedCount: 49, totalStudents: 60, attainedPercent: 81.7, avgScore: 80.8, status: 'MET' },
                { code: 'CO3', title: 'Turing Machines & Decidability Limits', bloom: 'Evaluate (L5)', attainedCount: 47, totalStudents: 60, attainedPercent: 78.3, avgScore: 78.6, status: 'MET' }
              ],
              remarks: 'Automata formal proofs and reduction rubrics met accreditation standards.'
            }
          ]
        }
      ]
    },
    PHY: {
      code: 'PHY',
      name: 'Department of Physics',
      school: 'School of Chemical Engineering & Physical Sciences (SCEPS)',
      hodName: 'Dr. Rajeshwar Sharma, Ph.D. (IIT Delhi / Cambridge)',
      hodTitle: 'Head of Department (Physics) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-PHY-001',
      metrics: {
        cohort: '256 Students',
        sections: '4 Sections (A-D) + 3 Lab Batches',
        activeCourses: '3 Offerings (PHY101, PHY111, PHY201)',
        totalCredits: '10 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '83.4%',
        targetMet: '3/3 Courses Met',
        cqiGaps: '1 Section Alert',
        cqiDetail: 'PHY101 Sec D (73.0% in CO3)'
      },
      courses: [
        { code: 'PHY101', name: 'Engineering Physics', faculty: 'Dr. Ramanathan Iyer', credits: 4.0, direct: 84.2, indirect: 86.0, final: 84.6, target: 80.0, status: 'MET', cqi: 'Remedial problem clinic scheduled for Section D' },
        { code: 'PHY111', name: 'Physics Laboratory', faculty: 'Prof. Sandeep Verma', credits: 2.0, direct: 91.5, indirect: 94.0, final: 92.0, target: 80.0, status: 'MET', cqi: 'Optical bench and lasers hands-on rigor commended by NBA' },
        { code: 'PHY201', name: 'Electromagnetic Theory', faculty: 'Dr. Neha Gupta', credits: 4.0, direct: 82.4, indirect: 85.0, final: 82.9, target: 80.0, status: 'MET', cqi: 'Vector field simulation using computational Jupyter notebooks' }
      ],
      faculties: [
        {
          id: 'fac-phy-01',
          empId: 'LPU-PHY-1042',
          name: 'Dr. Ramanathan Iyer',
          designation: 'Associate Professor',
          specialization: 'Quantum Mechanics, Solid State Physics & Lasers',
          experience: '14 Years Academic & Research Experience',
          email: 'ramanathan.iyer@lpu.co.in',
          overallScore: 85.6,
          directScore: 85.0,
          indirectScore: 88.0,
          target: 80.0,
          status: 'MET',
          rating: 4.8,
          studentSatisfaction: 96,
          classes: [
            {
              id: 'PHY101-SecA',
              courseCode: 'PHY101',
              courseName: 'Engineering Physics',
              section: 'Section A (B.Tech 1st Year)',
              type: 'Lecture',
              room: 'Block 34 - Hall 402',
              schedule: 'Mon, Wed, Fri (09:00 - 10:00 AM)',
              enrolled: 64,
              attainedCount: 57,
              attainedPercent: 89.1,
              classAvgScore: 84.2,
              status: 'MET',
              variance: '+5.7% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Wave Optics & Interference Phenomena', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 59, totalStudents: 64, attainedPercent: 92.2, avgScore: 86.4, status: 'MET' },
                { code: 'CO2', title: 'Lasers, Einstein Coefficients & Fiber Optics', bloom: 'Understand & Apply (L2/L3)', attainedCount: 58, totalStudents: 64, attainedPercent: 90.6, avgScore: 84.8, status: 'MET' }
              ],
              remarks: 'Benchmark exceeded comfortably across all continuous internal assessments (CIE).'
            }
          ]
        }
      ]
    },
    MTH: {
      code: 'MTH',
      name: 'Department of Mathematics',
      school: 'School of Chemical Engineering & Physical Sciences (SCEPS)',
      hodName: 'Dr. A. Ramanujan, Ph.D. (IISc Bangalore / TIFR)',
      hodTitle: 'Head of Department (Mathematics) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-MTH-001',
      metrics: {
        cohort: '320 Students',
        sections: '5 Sections (A-E)',
        activeCourses: '3 Offerings (MTH101, MTH108, MTH204)',
        totalCredits: '12 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '85.2%',
        targetMet: '3/3 Courses Met',
        cqiGaps: '0 Alerts',
        cqiDetail: 'All 5 sections met NBA target'
      },
      courses: [
        { code: 'MTH101', name: 'Calculus & Linear Algebra', faculty: 'Dr. A. Ramanujan', credits: 4.0, direct: 86.5, indirect: 89.0, final: 87.0, target: 80.0, status: 'MET', cqi: 'Fourier series computational tutorials effective' },
        { code: 'MTH108', name: 'Probability & Statistics', faculty: 'Dr. Kavita Menon', credits: 4.0, direct: 83.2, indirect: 86.5, final: 83.9, target: 80.0, status: 'MET', cqi: 'R-programming statistical hypothesis testing rubrics' },
        { code: 'MTH204', name: 'Discrete Mathematics', faculty: 'Prof. Suresh Nair', credits: 4.0, direct: 84.0, indirect: 88.0, final: 84.8, target: 80.0, status: 'MET', cqi: 'Graph theory proofs reinforced via interactive quizzes' }
      ],
      faculties: []
    },
    ECE: {
      code: 'ECE',
      name: 'Department of Electronics & Communication',
      school: 'School of Electronics & Electrical Engineering (SEEE)',
      hodName: 'Dr. Vikram Malhotra, Ph.D. (IIT Roorkee / Purdue)',
      hodTitle: 'Head of Department (ECE) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-ECE-001',
      metrics: {
        cohort: '180 Students',
        sections: '3 Sections (A-C)',
        activeCourses: '4 Offerings (ECE201, ECE205, ECE301, ECE310)',
        totalCredits: '14 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '82.8%',
        targetMet: '3/4 Courses Met',
        cqiGaps: '1 Course Alert',
        cqiDetail: 'ECE205 Signals & Systems (78.4%)'
      },
      courses: [
        { code: 'ECE201', name: 'Digital Logic & Microprocessors', faculty: 'Dr. Vikram Malhotra', credits: 4.0, direct: 85.0, indirect: 87.0, final: 85.4, target: 80.0, status: 'MET', cqi: 'Verilog HDL FPGA implementations validated' },
        { code: 'ECE205', name: 'Signals & Systems', faculty: 'Prof. Rajesh Kulkarni', credits: 4.0, direct: 77.0, indirect: 84.0, final: 78.4, target: 80.0, status: 'GAP', cqi: 'Z-Transform and continuous-time convolution clinic mandated' }
      ],
      faculties: []
    }
  };

  const activeDept = departmentRegistry[selectedDiscipline];
  const courseAttainmentList = activeDept.courses;

  // Filtered Tab 1 Roster (Live Prisma Offerings)
  const filteredRoster = useMemo(() => {
    const query = rosterSearch.trim().toLowerCase();
    return rosterItems.filter((item) => {
      const matchesFilter =
        rosterFilter === 'ALL'
          ? true
          : rosterFilter === 'GAP'
            ? item.overallStatus === 'GAP'
            : item.marksCompletionPercent < 100 || item.overallStatus === 'PENDING';
      const matchesSearch =
        !query ||
        item.course.code.toLowerCase().includes(query) ||
        item.course.title.toLowerCase().includes(query) ||
        item.section.toLowerCase().includes(query) ||
        (item.faculty?.fullName.toLowerCase().includes(query) ?? false);
      return matchesFilter && matchesSearch;
    });
  }, [rosterItems, rosterFilter, rosterSearch]);

  // Filtered Tab 2 CO Ledger (Live Prisma COs)
  const coLedgerCourses = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of coLedgerItems) {
      if (!map.has(item.courseCode)) {
        map.set(item.courseCode, item.courseTitle);
      }
    }
    return Array.from(map.entries()).map(([code, title]) => ({ code, title }));
  }, [coLedgerItems]);

  const filteredCoLedger = useMemo(() => {
    return coLedgerItems.filter((item) => {
      const matchesStatus =
        coLedgerFilter === 'ALL' ? true : item.status === coLedgerFilter;
      const matchesCourse =
        coLedgerCourseFilter === 'ALL' ? true : item.courseCode === coLedgerCourseFilter;
      return matchesStatus && matchesCourse;
    });
  }, [coLedgerItems, coLedgerFilter, coLedgerCourseFilter]);

  // Filtered Tab 3 At-Risk Students
  const filteredAtRisk = useMemo(() => {
    return atRiskItems.filter((s) => {
      const matchesRisk =
        atRiskFilter === 'ALL'
          ? true
          : atRiskFilter === 'CRITICAL'
            ? s.riskLevel === 'CRITICAL'
            : !s.hasActiveIntervention;
      const matchesCourse =
        atRiskCourseFilter === 'ALL'
          ? true
          : s.weakestCourses.some((c) => c.courseCode === atRiskCourseFilter) ||
            s.laggingCos.some((c) => c.courseCode === atRiskCourseFilter);
      return matchesRisk && matchesCourse;
    });
  }, [atRiskItems, atRiskFilter, atRiskCourseFilter]);

  // Filtered Tab 4 SAR Matrix Outcomes
  const filteredSarOutcomes = useMemo(() => {
    return sarOutcomes.filter((o) => {
      if (sarFilter === 'ALL') return true;
      if (sarFilter === 'PO') return o.type === 'PO';
      if (sarFilter === 'PSO') return o.type === 'PSO';
      return o.status === 'GAP';
    });
  }, [sarOutcomes, sarFilter]);

  // Bulk Schedule Mass Problem Clinic via POST /api/hod/cqi
  const handleScheduleMassClinic = async () => {
    const targets = atRiskItems.filter((s) => selectedAtRiskIds.includes(s.studentId));
    if (targets.length === 0) return;
    setIsSchedulingClinic(true);
    try {
      await Promise.all(
        targets.map((stu) => {
          const weakCourse = stu.weakestCourses[0];
          const weakCo = stu.laggingCos[0];
          return fetch('/api/hod/cqi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              departmentId: selectedDepartmentId || overview?.department.id,
              courseId: weakCourse?.courseId || null,
              courseCode: weakCourse?.courseCode || weakCo?.courseCode || 'CS301',
              coCode: weakCo?.coCode || null,
              section: stu.section !== '—' ? `Section ${stu.section}` : 'All Sections',
              facultyId: weakCourse?.facultyId || null,
              facultyName: weakCourse?.facultyName || 'Course Faculty',
              studentId: stu.studentId,
              interventionType: 'Problem Clinic',
              notes: `Mass Problem Clinic scheduled for ${stu.fullName} (${stu.rollNumber}, ${stu.overallPercent}%).`,
            }),
          });
        })
      );
      setSelectedAtRiskIds([]);
      showToast(`Problem Clinic scheduled for ${targets.length} student(s).`);
      await Promise.all([
        fetchAtRisk(selectedDepartmentId),
        fetchCqiDirectives(selectedDepartmentId),
        fetchOverview(selectedDepartmentId),
        fetchCoLedger(selectedDepartmentId),
      ]);
    } catch {
      showToast('Failed to schedule mass problem clinic.');
    } finally {
      setIsSchedulingClinic(false);
    }
  };

  // Filtered Faculties
  const filteredFaculties = useMemo(() => {
    return activeDept.faculties.filter(fac => {
      const matchesStatus = facultyFilter === 'ALL' 
        ? true 
        : facultyFilter === 'MET' 
        ? fac.status === 'MET' 
        : fac.status === 'GAP';
      const matchesSearch = facultySearch.trim() === ''
        ? true
        : fac.name.toLowerCase().includes(facultySearch.toLowerCase()) ||
          fac.specialization.toLowerCase().includes(facultySearch.toLowerCase()) ||
          fac.empId.toLowerCase().includes(facultySearch.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [activeDept, facultyFilter, facultySearch]);

  // Filtered Courses
  const filteredCourses = useMemo(() => {
    return activeDept.courses.filter(course => {
      if (courseFilter === 'ALL') return true;
      if (courseFilter === 'MET') return course.status === 'MET';
      return course.status === 'GAP';
    });
  }, [activeDept, courseFilter]);

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* 1. HOD DEPARTMENT COMMAND BAR & INSTITUTIONAL CONTROLS       */}
      {/* ============================================================ */}
      {overviewError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-900">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <div className="text-sm font-black">Unable to load Department Overview</div>
              <div className="text-xs font-medium text-rose-700">{overviewError}</div>
            </div>
          </div>
          <button
            onClick={() => fetchOverview(selectedDepartmentId)}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer flex items-center gap-2 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {isLoadingOverview && !overview ? (
          <div className="flex-1 space-y-3 animate-pulse">
            <div className="flex items-center gap-2">
              <div className="h-6 w-56 bg-slate-200 rounded-full" />
              <div className="h-6 w-48 bg-slate-100 rounded-full" />
            </div>
            <div className="h-8 w-3/4 bg-slate-200 rounded-xl" />
            <div className="h-4 w-2/3 bg-slate-100 rounded-lg" />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
                <FolderTree className="w-3.5 h-3.5 text-[#233876]" />
                <span>
                  {overview?.department.school || 'Outcome360'} ({overview?.department.code || 'DEPT'})
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>HOD: {overview?.department.hodName || 'Department Head'}</span>
              </span>
              {!overview?.canSwitchDepartment && overview?.department.code && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  <span>Scoped to {overview.department.code}</span>
                </span>
              )}
              {isLocked && (
                <button
                  type="button"
                  onClick={lockSha256 ? handleCopySha256 : () => setIsLockModalOpen(true)}
                  title={lockSha256 ? `Click to copy full SHA-256: ${lockSha256}` : 'View Lock Certificate'}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black border border-emerald-300 shadow-2xs cursor-pointer hover:bg-emerald-200 transition"
                >
                  <Lock className="w-3.5 h-3.5 text-emerald-700" />
                  <span>
                    {lockSha256
                      ? `Sealed • SHA-256: ${lockSha256.slice(0, 6)}...${lockSha256.slice(-4)}`
                      : `SHA-256 Sealed${lockTimestamp ? ` (${lockTimestamp})` : ''}`}
                  </span>
                </button>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {overview?.department.name || 'Department'} • Academic &amp; Outcome Oversight
            </h1>

            {/* Department Switcher — visible ONLY to ADMIN roles */}
            {overview?.canSwitchDepartment && overview.availableDepartments.length > 0 && (
              <div className="pt-2 flex flex-wrap items-center gap-2.5">
                <label htmlFor="hod-dept-switcher" className="text-xs font-black uppercase text-slate-600">
                  Switch Department (Admin):
                </label>
                <select
                  id="hod-dept-switcher"
                  value={overview.department.id}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedDepartmentId(nextId);
                    setSelectedEntity(null);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-50 hover:bg-slate-100 text-slate-900 border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233876]/20 cursor-pointer"
                >
                  {overview.availableDepartments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.code} — {dept.name} ({dept.hodName})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* 4 Essential HOD Action Buttons */}
        <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 min-w-[210px] shrink-0">
          
          {/* Action 1: Lock Snapshot for NBA Review */}
          <button
            onClick={() => setIsLockModalOpen(true)}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer ${
              isLocked
                ? 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200'
                : 'bg-[#F15A24] hover:bg-[#D94F1E] text-white'
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5 text-emerald-600" /> : <ShieldCheck className="w-3.5 h-3.5 text-white" />}
            <span>{isLocked ? 'View Lock Audit Certificate' : 'Lock Dept Attainment'}</span>
          </button>
          
          {/* Action 2: Mandate Remedial CQI Directive */}
          <button
            onClick={() => setIsDirectiveModalOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Issue CQI Directive</span>
          </button>

          {/* Action 2b: Active CQI Directives Tracker Toggle */}
          <button
            onClick={() => setIsCqiDrawerOpen((prev) => !prev)}
            className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold transition shadow-2xs cursor-pointer ${
              isCqiDrawerOpen
                ? 'bg-[#233876] text-white border-[#233876]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <Clock className={`w-3.5 h-3.5 ${isCqiDrawerOpen ? 'text-white' : 'text-[#233876]'}`} />
            <span>Active CQI Directives ({cqiOpenCount})</span>
          </button>

          {/* Action 3: Export SAR Criterion 3 Report */}
          <button
            onClick={handleExportSarDossier}
            disabled={isExportingSar}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer disabled:opacity-60"
          >
            {isExportingSar ? (
              <RefreshCw className="w-3.5 h-3.5 text-[#233876] animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5 text-[#233876]" />
            )}
            <span>{isExportingSar ? 'Exporting SAR...' : 'Export SAR Dossier (CSV)'}</span>
          </button>

          {/* Action 4: Audit CO-PO Matrices Link */}
          <Link
            href="/co-po-mapping"
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition"
          >
            <PieChart className="w-3.5 h-3.5 text-slate-500" />
            <span>Open Articulation Matrix</span>
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 1B. LIVE CQI DIRECTIVES TRACKER DRAWER (OPEN vs RESOLVED)    */}
      {/* ============================================================ */}
      {isCqiDrawerOpen && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden animate-in fade-in duration-150">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-black text-slate-900">Department CQI Directives</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300">
                {cqiOpenCount} OPEN
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
                {cqiResolvedCount} RESOLVED
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsDirectiveModalOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>New Directive</span>
              </button>
              <button
                onClick={() => setIsCqiDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                aria-label="Close CQI tracker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {isLoadingCqi ? (
            <div className="p-5 space-y-2 animate-pulse">
              <div className="h-12 bg-slate-100 rounded-xl" />
              <div className="h-12 bg-slate-100 rounded-xl" />
            </div>
          ) : cqiDirectives.length === 0 ? (
            <div className="p-8 text-center text-xs font-semibold text-slate-500">
              No CQI directives issued yet for this department.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 max-h-[340px] overflow-y-auto">
              {cqiDirectives.map((dir) => (
                <div
                  key={dir.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-black border ${
                          dir.status === 'OPEN'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        {dir.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                        {dir.courseCode}{dir.coCode ? ` • ${dir.coCode}` : ''}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-orange-50 text-[#F15A24] border border-orange-200 text-xs font-bold">
                        {dir.interventionType}
                      </span>
                      <span className="text-xs font-bold text-slate-800">
                        {dir.facultyName}
                      </span>
                      {dir.dueDate && (
                        <span className="text-xs font-semibold text-slate-500">
                          • Due: {dir.dueDate}
                        </span>
                      )}
                    </div>
                    {dir.notes && (
                      <div className="text-xs text-slate-600 font-medium">{dir.notes}</div>
                    )}
                  </div>

                  <div className="shrink-0 flex items-center gap-2">
                    {dir.status === 'OPEN' ? (
                      <button
                        type="button"
                        disabled={resolvingCqiId === dir.id}
                        onClick={() => handleResolveDirective(dir.id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{resolvingCqiId === dir.id ? 'Resolving...' : 'Mark Resolved'}</span>
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-700">
                        Resolved{dir.resolvedBy ? ` by ${dir.resolvedBy}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {/* ============================================================ */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F15A24]/10 text-xs font-bold text-[#F15A24] border border-[#F15A24]/20">
              <Sparkles className="w-3 h-3 text-[#F15A24]" />
              <span>Universal Entity Intelligence</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Instant 360° Dossier Search
            </h2>
          </div>
          <span className="text-xs text-slate-600 font-medium hidden sm:inline">
            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-xs font-bold text-slate-800">/</kbd> to search Students, Faculty &amp; Courses in {overview?.department.code || 'your department'}
          </span>
        </div>

        {/* Search Input Container */}
        <div ref={searchContainerRef} className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 absolute left-4 text-slate-400 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search Student UID (e.g. 22CSE001), Faculty (e.g. Prof. David Chen), or Course (e.g. CS301)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => {
                if (
                  searchResults.students.length > 0 ||
                  searchResults.faculty.length > 0 ||
                  searchResults.courses.length > 0
                ) {
                  setShowDropdown(true);
                }
              }}
              className="w-full pl-11 pr-24 py-3 bg-slate-50/70 text-slate-900 placeholder-slate-400 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F15A24]/20 focus:border-[#F15A24] transition"
            />
            {isSearching ? (
              <RefreshCw className="w-4 h-4 absolute right-4 text-slate-400 animate-spin" />
            ) : searchQuery ? (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults({ students: [], faculty: [], courses: [] });
                  setShowDropdown(false);
                }}
                className="absolute right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-xs font-mono font-bold text-slate-500 bg-white border border-slate-200 rounded-md absolute right-4 pointer-events-none">
                /
              </kbd>
            )}
          </div>

          {/* Grouped Typeahead Suggestions Dropdown */}
          {showDropdown &&
            (searchResults.students.length > 0 ||
              searchResults.faculty.length > 0 ||
              searchResults.courses.length > 0) && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 text-slate-900 max-h-[420px] overflow-y-auto divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
                {/* Students Group */}
                {searchResults.students.length > 0 && (
                  <div>
                    <div className="px-4 py-2 bg-slate-50 text-xs font-black text-[#233876] uppercase tracking-wider flex items-center justify-between">
                      <span>Students ({searchResults.students.length})</span>
                      <span className="text-slate-500 font-semibold normal-case">Click to open Student 360°</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {searchResults.students.map((item) => (
                        <button
                          key={`student-${item.id}`}
                          onClick={() => handleSelectEntity('STUDENT', item.id)}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center justify-between transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-[#233876] text-white shrink-0">
                              <GraduationCap className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#F15A24] transition">
                                  {item.fullName}
                                </span>
                                <span
                                  className={`text-xs font-black px-2 py-0.5 rounded-md border ${
                                    item.isAtRisk
                                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  }`}
                                >
                                  {item.isAtRisk ? 'AT-RISK' : 'ON-TRACK'}
                                </span>
                              </div>
                              <div className="text-xs font-medium text-slate-600">
                                UID: <span className="font-bold text-slate-800">{item.rollNumber}</span> • Sem {item.semester} • Sec {item.section}
                                {item.overallMarksPercent !== null && (
                                  <span> • Marks: <strong className="text-slate-900">{item.overallMarksPercent}%</strong></span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#F15A24] transition shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Faculty Group */}
                {searchResults.faculty.length > 0 && (
                  <div>
                    <div className="px-4 py-2 bg-slate-50 text-xs font-black text-[#F15A24] uppercase tracking-wider flex items-center justify-between">
                      <span>Faculty ({searchResults.faculty.length})</span>
                      <span className="text-slate-500 font-semibold normal-case">Click to open Faculty 360°</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {searchResults.faculty.map((item) => (
                        <button
                          key={`faculty-${item.id}`}
                          onClick={() => handleSelectEntity('FACULTY', item.id)}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center justify-between transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-[#F15A24] text-white shrink-0">
                              <UserCheck className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#F15A24] transition">
                                  {item.fullName}
                                </span>
                                <span
                                  className={`text-xs font-black px-2 py-0.5 rounded-md border ${
                                    item.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : item.status === 'GAP'
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </div>
                              <div className="text-xs font-medium text-slate-600">
                                {item.email} • {item.assignedCourses.length} Offering(s) • Marks Entry: <strong className="text-slate-800">{item.marksCompletionPercent}%</strong>
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#F15A24] transition shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Courses Group */}
                {searchResults.courses.length > 0 && (
                  <div>
                    <div className="px-4 py-2 bg-slate-50 text-xs font-black text-slate-800 uppercase tracking-wider flex items-center justify-between">
                      <span>Courses ({searchResults.courses.length})</span>
                      <span className="text-slate-500 font-semibold normal-case">Click to open Course 360°</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {searchResults.courses.map((item) => (
                        <button
                          key={`course-${item.id}`}
                          onClick={() => handleSelectEntity('COURSE', item.id)}
                          className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center justify-between transition cursor-pointer group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-slate-800 text-white shrink-0">
                              <BookOpen className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-xs sm:text-sm text-slate-900 group-hover:text-[#F15A24] transition">
                                  {item.code} — {item.title}
                                </span>
                                <span
                                  className={`text-xs font-black px-2 py-0.5 rounded-md border ${
                                    item.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : item.status === 'GAP'
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </div>
                              <div className="text-xs font-medium text-slate-600">
                                Sem {item.semester} • {item.credits} Credits • {item.mappedCoCount} COs
                                {item.attainmentPercent !== null && (
                                  <span> • Attainment: <strong className="text-slate-900">{item.attainmentPercent}%</strong></span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#F15A24] transition shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
        </div>

        {/* Quick Sample Chips (Live DB Entities) */}
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span className="text-slate-600 font-bold text-xs">Quick Lookups:</span>
          <button
            onClick={() => handleSelectEntity('STUDENT', '22CSE001')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#233876]" />
            <span>22CSE001 (Student)</span>
          </button>
          <button
            onClick={() => handleSelectEntity('STUDENT', '22CSE002')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#233876]" />
            <span>22CSE002 (Student)</span>
          </button>
          <button
            onClick={() => handleQuickFacultyLookup('David')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Prof. David Chen (Faculty)</span>
          </button>
          <button
            onClick={() => handleSelectEntity('COURSE', 'CS301')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <BookOpen className="w-3.5 h-3.5 text-slate-700" />
            <span>CS301 (Course)</span>
          </button>
        </div>
      </div>

      {/* ============================================================= */}
      {/* 3. CASE A: STUDENT 360° ACADEMIC & OUTCOME DOSSIER            */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'STUDENT' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Back button & Dossier header */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                  title="Back to Department Hub"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#233876] text-xs font-black border border-blue-200">
                      <GraduationCap className="w-3 h-3 text-[#233876]" />
                      <span>{selectedEntity.data.student.department} • Sem {selectedEntity.data.student.currentSemester}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        selectedEntity.data.student.isAtRisk
                          ? 'bg-amber-50 text-amber-800 border-amber-300'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {selectedEntity.data.student.isAtRisk ? 'AT-RISK (<60%)' : 'ON-TRACK'}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                    {selectedEntity.data.student.fullName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    UID: <span className="font-bold text-slate-900">{selectedEntity.data.student.uid}</span> • Reg No: <span className="font-bold text-slate-900">{selectedEntity.data.student.registerNumber}</span> • Batch: <span className="font-bold text-slate-900">{selectedEntity.data.student.batch}</span>
                  </p>
                </div>
              </div>

              {/* Student Highlights + Direct CQI Trigger */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <div className="text-xs font-bold text-slate-600 uppercase">Overall Marks</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.student.overallMarksPercent !== null
                      ? `${selectedEntity.data.student.overallMarksPercent}%`
                      : 'Pending'}
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-xs font-bold text-emerald-800 uppercase">CO Mastery</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.student.coSummary}
                  </div>
                </div>
                <button
                  onClick={() => {
                    const firstCourse = selectedEntity.data.semesters?.[0]?.courses?.[0];
                    setDirectiveCourse(firstCourse?.courseCode || 'CS301');
                    setDirectiveSection(firstCourse?.section ? `Section ${firstCourse.section}` : 'Section A');
                    setDirectiveFaculty(firstCourse?.instructor || 'Course Faculty');
                    setDirectiveNotes(
                      `Targeted remedial mentorship for student ${selectedEntity.data.student.fullName} (${selectedEntity.data.student.uid}).`
                    );
                    setIsDirectiveModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Issue CQI Directive</span>
                </button>
              </div>
            </div>

            {/* STUDENT VIEW MODE SUB-TABS */}
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <button
                onClick={() => setStudentViewTab('courses')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  studentViewTab === 'courses'
                    ? 'bg-[#F15A24] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Semester Courses &amp; Course Outcomes (COs)</span>
              </button>
              <button
                onClick={() => setStudentViewTab('pos')}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  studentViewTab === 'pos'
                    ? 'bg-[#F15A24] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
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
                          ? 'bg-[#233876] text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      <span>Semester {semGroup.semester}</span>
                      <span className="text-xs font-semibold font-normal opacity-80">({semGroup.academicYear || 'AY 2026-27'})</span>
                      {semGroup.sgpa && (
                        <span className="px-1.5 py-0.2 rounded text-xs font-semibold font-extrabold bg-white/20">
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
                            <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-400">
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
                          <tbody className="divide-y divide-slate-100">
                            {semGroup.courses.map((course: any) => {
                              const isExpanded = expandedCourseCo === course.courseCode;

                              return (
                                <React.Fragment key={course.courseCode}>
                                  <tr className="hover:bg-slate-50 transition">
                                    <td className="py-3.5 px-4 font-bold text-slate-900">
                                      <div className="font-extrabold">{course.courseCode}</div>
                                      <div className="text-xs font-semibold text-slate-500 font-semibold">{course.courseName}</div>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <div className="font-semibold text-slate-800">{course.instructor}</div>
                                      <div className="text-xs font-semibold text-slate-500">{course.section}</div>
                                    </td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.ia1}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.ia2}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.cas}</td>
                                    <td className="py-3.5 px-4 font-semibold text-slate-700">{course.marks.see}</td>
                                    <td className="py-3.5 px-4">
                                      <div className="font-black text-slate-900">{course.marks.percentage}%</div>
                                      <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700">
                                        Grade {course.marks.grade}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        {course.coSummary}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <button
                                        onClick={() => setExpandedCourseCo(isExpanded ? null : course.courseCode)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-[#F15A24] hover:bg-orange-50 rounded-lg transition cursor-pointer"
                                      >
                                        <span>{isExpanded ? 'Hide COs' : 'View Full COs'}</span>
                                        <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                      </button>
                                    </td>
                                  </tr>

                                  {/* EXPANDABLE FULL COURSE OUTCOMES DESCRIPTIONS LEDGER */}
                                  {isExpanded && (
                                    <tr className="bg-slate-50/70">
                                      <td colSpan={9} className="p-4 sm:p-5 border-t border-slate-100">
                                        <div className="space-y-3">
                                          <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                              <span className="font-black text-xs text-slate-900 uppercase tracking-wider">
                                                {course.courseCode} Course Outcomes Mastery &amp; Bloom's Taxonomy Breakdown
                                              </span>
                                              <span className="text-xs font-semibold text-slate-500 font-semibold">
                                                (Target Threshold $\ge$ 60%)
                                              </span>
                                            </div>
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
                                                    <span className={`px-2 py-0.5 rounded-md text-xs font-black ${
                                                      co.status === 'MET'
                                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                                        : 'bg-amber-200 text-amber-900 border border-amber-400'
                                                    }`}>
                                                      {co.coCode}
                                                    </span>
                                                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                                                      Bloom's: {co.bloomLevel}
                                                    </span>
                                                  </div>
                                                  <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                                                    {co.description}
                                                  </p>
                                                </div>

                                                <div className="flex items-center gap-4 shrink-0">
                                                  <div className="text-right">
                                                    <div className="text-xs font-bold text-slate-600 uppercase font-bold">Student Score</div>
                                                    <div className={`text-base font-black ${
                                                      co.status === 'MET' ? 'text-emerald-700' : 'text-amber-700'
                                                    }`}>
                                                      {co.percentage}%
                                                    </div>
                                                  </div>
                                                  <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black ${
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

            {/* TAB 2: STUDENT PO COMPETENCY LEDGER (FROM REAL PRISMA MARKS & CO-PO MAPPINGS) */}
            {studentViewTab === 'pos' && (
              <div className="space-y-4">
                {(!selectedEntity.data.poLedger || selectedEntity.data.poLedger.length === 0) ? (
                  <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs font-semibold text-slate-600">
                    No mapped Program Outcomes evaluated yet for this student&apos;s enrolled courses.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                          <th className="py-3 px-4">PO Code</th>
                          <th className="py-3 px-4">Graduate Attribute</th>
                          <th className="py-3 px-4">Weighted Attainment %</th>
                          <th className="py-3 px-4 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedEntity.data.poLedger.map((po: any) => (
                          <tr key={po.code} className="hover:bg-slate-50 transition">
                            <td className="py-3 px-4 font-black text-[#233876]">{po.code}</td>
                            <td className="py-3 px-4 font-bold text-slate-800">{po.title}</td>
                            <td className="py-3 px-4 font-black text-slate-900">{po.percentage}%</td>
                            <td className="py-3 px-4 text-right">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                                  po.status === 'MET'
                                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                                }`}
                              >
                                {po.status === 'MET' ? 'BENCHMARK MET' : 'GAP DETECTED'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 4. CASE B: FACULTY 360° TEACHING PORTFOLIO (REAL PRISMA DB)   */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'FACULTY' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                  title="Back to Department Hub"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#F15A24] text-xs font-black border border-orange-200">
                      <UserCheck className="w-3 h-3 text-[#F15A24]" />
                      <span>{selectedEntity.data.faculty.role} • {selectedEntity.data.faculty.department}</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        selectedEntity.data.faculty.status === 'MET'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : selectedEntity.data.faculty.status === 'GAP'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {selectedEntity.data.faculty.status}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                    {selectedEntity.data.faculty.fullName}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Email: <span className="font-bold text-slate-900">{selectedEntity.data.faculty.email}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <div className="text-xs font-bold text-slate-600 uppercase">Marks Entry</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.faculty.marksCompletionPercent}%
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-xs font-bold text-emerald-800 uppercase">Avg CO Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.faculty.avgCoAttainmentPercent !== null
                      ? `${selectedEntity.data.faculty.avgCoAttainmentPercent}%`
                      : 'Pending'}
                  </div>
                </div>
                <button
                  onClick={() => {
                    const firstOffering = selectedEntity.data.offerings?.[0];
                    setDirectiveCourse(firstOffering?.courseCode || 'CS301');
                    setDirectiveSection(firstOffering?.section ? `Section ${firstOffering.section}` : 'Section A');
                    setDirectiveFaculty(selectedEntity.data.faculty.fullName);
                    setDirectiveNotes(
                      `CQI review & remedial action directive for ${selectedEntity.data.faculty.fullName}.`
                    );
                    setIsDirectiveModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Issue CQI Directive</span>
                </button>
              </div>
            </div>

            {/* Assigned Course Offerings Table */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Assigned Course Offerings ({selectedEntity.data.offerings?.length || 0})
              </h3>
              {(!selectedEntity.data.offerings || selectedEntity.data.offerings.length === 0) ? (
                <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs font-semibold text-slate-600">
                  No course offerings assigned in this department.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                        <th className="py-3 px-4">Course &amp; Term</th>
                        <th className="py-3 px-4">Section</th>
                        <th className="py-3 px-4">Enrolled</th>
                        <th className="py-3 px-4">Marks Entry</th>
                        <th className="py-3 px-4">CO Attainment</th>
                        <th className="py-3 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedEntity.data.offerings.map((off: any) => (
                        <tr key={off.offeringId} className="hover:bg-slate-50 transition">
                          <td className="py-3 px-4">
                            <div className="font-black text-[#233876]">{off.courseCode} — {off.courseName}</div>
                            <div className="text-xs text-slate-600">{off.academicYear} • Sem {off.semester}</div>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-800">Section {off.section}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{off.studentCount}</td>
                          <td className="py-3 px-4 font-bold text-slate-800">{off.marksCompletionPercent}%</td>
                          <td className="py-3 px-4 font-black text-slate-900">
                            {off.overallAttainment !== null ? `${off.overallAttainment}% (${off.overallScore}/3.0)` : 'Pending'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                                off.status === 'MET'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : off.status === 'GAP'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {off.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================= */}
      {/* 4B. CASE C: COURSE 360° OUTCOME DOSSIER (REAL PRISMA DB)      */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'COURSE' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                  title="Back to Department Hub"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-slate-100 text-[#233876] text-xs font-black border border-slate-200">
                      <BookOpen className="w-3 h-3 text-[#233876]" />
                      <span>{selectedEntity.data.course.code} • Sem {selectedEntity.data.course.semester} • {selectedEntity.data.course.credits} Credits</span>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${
                        selectedEntity.data.course.status === 'MET'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : selectedEntity.data.course.status === 'GAP'
                            ? 'bg-amber-50 text-amber-800 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                      }`}
                    >
                      {selectedEntity.data.course.status}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                    {selectedEntity.data.course.title}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Program: <span className="font-bold text-slate-900">{selectedEntity.data.course.programName}</span> • Mapped COs: <span className="font-bold text-slate-900">{selectedEntity.data.course.mappedCoCount}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <div className="text-xs font-bold text-slate-600 uppercase">Attainment</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.course.attainmentPercent !== null
                      ? `${selectedEntity.data.course.attainmentPercent}% (${selectedEntity.data.course.latestScore}/3.0)`
                      : 'Pending'}
                  </div>
                </div>
                <button
                  onClick={() => {
                    const firstOff = selectedEntity.data.offerings?.[0];
                    setDirectiveCourse(selectedEntity.data.course.code);
                    setDirectiveSection(firstOff?.section ? `Section ${firstOff.section}` : 'All Sections');
                    setDirectiveFaculty(firstOff?.facultyName || 'Course Coordinator');
                    setDirectiveNotes(
                      `Course-level CQI review directive for ${selectedEntity.data.course.code} (${selectedEntity.data.course.title}).`
                    );
                    setIsDirectiveModalOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Issue CQI Directive</span>
                </button>
              </div>
            </div>

            {/* Course Outcomes List */}
            <div className="space-y-3">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Course Outcomes ({selectedEntity.data.courseOutcomes?.length || 0})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selectedEntity.data.courseOutcomes?.map((co: any) => (
                  <div key={co.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                        {co.code}
                      </span>
                      <span className="text-xs font-bold text-slate-600">
                        {formatBloomLevel(co.bloomLevel)} • {co.poMappingsCount} PO / {co.psoMappingsCount} PSO Maps
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                      {co.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Offerings Table */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Active &amp; Historical Offerings ({selectedEntity.data.offerings?.length || 0})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                      <th className="py-3 px-4">Term &amp; Section</th>
                      <th className="py-3 px-4">Faculty</th>
                      <th className="py-3 px-4">Students</th>
                      <th className="py-3 px-4">Assessments</th>
                      <th className="py-3 px-4">Attainment</th>
                      <th className="py-3 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedEntity.data.offerings?.map((off: any) => (
                      <tr key={off.offeringId} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {off.academicYear} • Sem {off.semester} • Sec {off.section}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-800">{off.facultyName}</td>
                        <td className="py-3 px-4 font-bold text-slate-800">{off.enrolledCount}</td>
                        <td className="py-3 px-4 font-bold text-slate-800">{off.assessmentsCount}</td>
                        <td className="py-3 px-4 font-black text-slate-900">
                          {off.attainmentPercent !== null ? `${off.attainmentPercent}% (${off.overallScore}/3.0)` : 'Pending'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                              off.status === 'MET'
                                ? 'bg-emerald-100 text-emerald-800'
                                : off.status === 'GAP'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {off.status}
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
      {/* 5. DEFAULT DEPARTMENT VIEW: 4 CORE VITAL METRIC TILES         */}
      {/* ============================================================= */}
      {!selectedEntity && (
        <div className="space-y-8">
          
          {/* ======================================================== */}
          {/* 4 DYNAMIC DEPARTMENT OBE VITAL METRIC CARDS              */}
          {/* ======================================================== */}
          {isLoadingOverview && !overview ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4 animate-pulse"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-28 bg-slate-200 rounded" />
                    <div className="h-9 w-9 bg-slate-100 rounded-xl" />
                  </div>
                  <div className="space-y-2">
                    <div className="h-8 w-32 bg-slate-200 rounded-lg" />
                    <div className="h-3 w-40 bg-slate-100 rounded" />
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full" />
                  <div className="h-3 w-24 bg-slate-100 rounded pt-2" />
                </div>
              ))}
            </div>
          ) : (() => {
            const cohort = overview?.kpis.studentCohort;
            const attainment = overview?.kpis.deptAttainment;
            const sar = overview?.kpis.sarReadiness;
            const cqi = overview?.kpis.cqiAlerts;
            const attainPct = attainment?.percentage ?? 0;
            const benchmarkPct = attainment?.benchmarkPercentage ?? 80.0;
            const attainDelta = Number((attainPct - benchmarkPct).toFixed(1));
            const attainMet = attainPct >= benchmarkPct;
            const sarPct = sar?.percentage ?? 0;
            const totalAlerts = cqi?.totalAlerts ?? 0;

            return (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                
                {/* Tile 1: Active Cohort & Sections */}
                <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Student Cohort</span>
                    <span className="p-2.5 rounded-xl bg-blue-50 text-[#233876]">
                      <Users className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {cohort?.totalStudents ?? 0}{' '}
                      <span className="text-lg font-bold text-slate-500">Students</span>
                    </div>
                    <div className="text-xs text-slate-600 font-medium mt-1">
                      Across {cohort?.activeSections ?? 0} Active Section(s)
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-700 font-semibold">
                      {cohort?.activeCourses ?? 0} Active Courses
                    </span>
                    <span className="text-[#233876] font-bold bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                      {cohort?.totalCredits ?? 0} Credits
                    </span>
                  </div>
                </div>

                {/* Tile 2: Department Average CO/PO Attainment */}
                <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Dept Attainment</span>
                    <span className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                      <BarChart4 className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-black text-slate-900 tracking-tight flex flex-wrap items-baseline gap-2">
                      <span>{attainPct}%</span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                          attainMet
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                            : 'text-amber-800 bg-amber-50 border-amber-200'
                        }`}
                      >
                        {attainDelta >= 0 ? `+${attainDelta}%` : `${attainDelta}%`} vs Target
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 font-medium mt-1">
                      Score: {attainment?.scoreOutOf3 ?? 0} / 3.0 (Benchmark: {attainment?.benchmarkScore ?? 2.0})
                    </div>
                  </div>

                  {/* Visual Benchmark Gauge Bar */}
                  <div className="mt-3 space-y-1">
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          attainMet ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, attainPct))}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-800 z-10"
                        style={{ left: `${benchmarkPct}%` }}
                        title={`NBA Target Threshold: ${benchmarkPct}%`}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-slate-600 font-semibold pt-0.5">
                      <span>0%</span>
                      <span className="text-slate-800 font-bold">Target: {benchmarkPct}%</span>
                      <span>100%</span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">
                      {attainment?.coursesMet ?? 0}/{attainment?.totalEvaluatedCourses ?? 0} Runs Met
                    </span>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        attainMet ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {attainMet ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
                      <span>{attainMet ? 'Criterion Met' : 'Below Target'}</span>
                    </span>
                  </div>
                </div>

                {/* Tile 3: NBA SAR Criterion 3 Readiness */}
                <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">NBA SAR Criterion 3</span>
                    <span className="p-2.5 rounded-xl bg-blue-50 text-[#233876]">
                      <ShieldCheck className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-black text-slate-900 tracking-tight">
                      {sarPct}% Ready
                    </div>
                    <div className="text-xs text-slate-600 font-medium mt-1">
                      {sar?.poCount ?? 0} POs &amp; {sar?.psoCount ?? 0} PSOs Articulated
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#233876] h-full rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, sarPct))}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-[#233876] font-bold pt-0.5">
                      <span>
                        {sar?.readyCourses ?? 0}/{sar?.totalCourses ?? 0} Courses Mapped &amp; Evaluated
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">
                      {sar?.mappedCourses ?? 0}/{sar?.totalCourses ?? 0} CO-PO Mapped
                    </span>
                    <span
                      className={`font-bold px-2.5 py-0.5 rounded-md border ${
                        sarPct === 100
                          ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                          : 'text-[#233876] bg-blue-50 border-blue-200'
                      }`}
                    >
                      {sarPct === 100 ? 'Audit Ready' : 'In Progress'}
                    </span>
                  </div>
                </div>

                {/* Tile 4: Continuous Quality Improvement (CQI) Alerts */}
                <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">CQI Remediation Alerts</span>
                    <span className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                      <AlertTriangle className="w-5 h-5" />
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="text-3xl font-black text-amber-700 tracking-tight flex flex-wrap items-baseline gap-2">
                      <span>{totalAlerts} {totalAlerts === 1 ? 'Alert' : 'Alerts'}</span>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-md border ${
                          totalAlerts > 0
                            ? 'text-amber-800 bg-amber-50 border-amber-200'
                            : 'text-emerald-800 bg-emerald-50 border-emerald-200'
                        }`}
                      >
                        {totalAlerts > 0 ? 'Action Required' : 'All Clear'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 font-semibold mt-1 truncate" title={cqi?.detail || ''}>
                      {cqi?.detail || 'No active alerts'}
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-700 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/80">
                      <span>Lagging COs (&lt;80%): <strong>{cqi?.laggingCoCount ?? 0}</strong></span>
                      <span>Students (&lt;60%): <strong>{cqi?.atRiskStudentsCount ?? 0}</strong></span>
                    </div>
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <button
                      onClick={() => setIsCqiDrawerOpen((prev) => !prev)}
                      className="text-[#233876] font-bold hover:underline cursor-pointer"
                    >
                      Active Directives ({cqiOpenCount})
                    </button>
                    <button
                      onClick={() => setIsDirectiveModalOpen(true)}
                      className="text-[#F15A24] font-extrabold hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <span>Issue Directive</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })()}

          {/* ======================================================== */}
          {/* 6. HOD WORKSPACE ZERO-SLIDE 4-TAB GRID                   */}
          {/* ======================================================== */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            
            {/* Tab 1: Faculty & Sections */}
            <button
              onClick={() => setHodTab('faculties')}
              className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 border transition cursor-pointer ${
                hodTab === 'faculties'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/60 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Users className={`w-4 h-4 shrink-0 ${hodTab === 'faculties' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
                <span className="truncate">Faculty &amp; Sections</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                hodTab === 'faculties'
                  ? 'bg-[#F15A24] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {rosterItems.length}
              </span>
            </button>

            {/* Tab 2: Course Outcomes */}
            <button
              onClick={() => setHodTab('courses')}
              className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 border transition cursor-pointer ${
                hodTab === 'courses'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/60 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <BookOpen className={`w-4 h-4 shrink-0 ${hodTab === 'courses' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
                <span className="truncate">Course Outcomes</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                hodTab === 'courses'
                  ? 'bg-[#F15A24] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {coLedgerItems.length}
              </span>
            </button>

            {/* Tab 3: At-Risk Students */}
            <button
              onClick={() => setHodTab('at_risk')}
              className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 border transition cursor-pointer ${
                hodTab === 'at_risk'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/60 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <AlertTriangle className={`w-4 h-4 shrink-0 ${hodTab === 'at_risk' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
                <span className="truncate">At-Risk Students</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white shrink-0">
                {atRiskItems.length} Flagged
              </span>
            </button>

            {/* Tab 4: NBA SAR Matrix */}
            <button
              onClick={() => setHodTab('nba_matrix')}
              className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-between gap-2 border transition cursor-pointer ${
                hodTab === 'nba_matrix'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/60 shadow-2xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Award className={`w-4 h-4 shrink-0 ${hodTab === 'nba_matrix' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
                <span className="truncate">NBA SAR Matrix</span>
              </span>
              <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-[#233876] text-white shrink-0">
                Tier-I
              </span>
            </button>

          </div>

          {/* ======================================================== */}
          {/* TAB 1: FACULTY TEACHING & SECTION CO ROSTER (VISUAL-FIRST) */}
          {/* ======================================================== */}
          {hodTab === 'faculties' && (
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
              
              {/* Plain-English Guide Strip */}
              <div className="px-4 sm:px-5 pt-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium">
                  Track faculty marks-entry progress and CO1–CO5 scores per section. Click any CO pill for details, Remind Faculty if marks are pending, or Assign CQI for gaps (&lt;80%).
                </div>
              </div>

              {/* Compact Filter Bar */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: `All (${rosterItems.length})` },
                    {
                      key: 'GAP',
                      label: `Gap / Needs CQI (${rosterItems.filter((r) => r.overallStatus === 'GAP').length})`,
                    },
                    {
                      key: 'PENDING',
                      label: `Pending Marks (${rosterItems.filter((r) => r.marksCompletionPercent < 100 || r.overallStatus === 'PENDING').length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setRosterFilter(f.key as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        rosterFilter === f.key
                          ? f.key === 'GAP'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : f.key === 'PENDING'
                              ? 'bg-[#233876] text-white border-[#233876]'
                              : 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Filter course, section, faculty..."
                    className="w-full pl-9 pr-8 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F15A24]/20 focus:border-[#F15A24]"
                  />
                  {rosterSearch && (
                    <button
                      onClick={() => setRosterSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Clear filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Error Retry Banner */}
              {rosterError && (
                <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-4 text-xs">
                  <span className="font-bold text-rose-800">{rosterError}</span>
                  <button
                    onClick={() => fetchRoster(selectedDepartmentId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer hover:bg-rose-700"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeleton */}
              {isLoadingRoster ? (
                <div className="p-6 space-y-4 animate-pulse">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="h-16 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : filteredRoster.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <div className="text-sm font-black text-slate-800">No Matching Course Offerings</div>
                  <div className="text-xs font-medium text-slate-500">
                    Adjust your filter or add active offerings in the department.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[980px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider text-slate-600">
                        <th className="py-3.5 px-4">Course &amp; Section</th>
                        <th className="py-3.5 px-4">Faculty</th>
                        <th className="py-3.5 px-4">Cohort</th>
                        <th className="py-3.5 px-4 min-w-[150px]">Marks Entry</th>
                        <th className="py-3.5 px-4">CO1–CO5 Attainment</th>
                        <th className="py-3.5 px-4 text-right">Status &amp; Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRoster.map((row) => {
                        const initials = row.faculty
                          ? row.faculty.fullName
                              .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s*/i, '')
                              .split(/\s+/)
                              .map((p) => p[0])
                              .slice(0, 2)
                              .join('')
                              .toUpperCase()
                          : '—';

                        const activeExpandedCo = row.coBreakdown.find(
                          (co) => `${row.offeringId}-${co.code}` === expandedRosterCoKey
                        );

                        return (
                          <React.Fragment key={row.offeringId}>
                            <tr className="hover:bg-slate-50/70 transition">
                              {/* 1. Course & Section */}
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <span className="px-2.5 py-1 rounded-lg bg-[#233876] text-white text-xs font-black tracking-wide">
                                    {row.course.code} • Sec {row.section}
                                  </span>
                                  <span className="text-xs font-bold text-slate-500">
                                    Sem {row.course.semester}
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-slate-900 mt-1">
                                  {row.course.title}
                                </div>
                              </td>

                              {/* 2. Faculty */}
                              <td className="py-4 px-4">
                                {row.faculty ? (
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-lg bg-[#F15A24]/15 text-[#F15A24] border border-[#F15A24]/30 flex items-center justify-center text-xs font-black shrink-0">
                                      {initials}
                                    </div>
                                    <span className="text-xs font-bold text-slate-900">
                                      {row.faculty.fullName}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold">
                                    Unassigned
                                  </span>
                                )}
                              </td>

                              {/* 3. Cohort */}
                              <td className="py-4 px-4">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200">
                                  <Users className="w-3.5 h-3.5 text-slate-500" />
                                  <span>{row.enrolledCount} Students</span>
                                </span>
                              </td>

                              {/* 4. Marks Entry Progress */}
                              <td className="py-4 px-4">
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between text-xs font-bold">
                                    <span className="text-slate-700">{row.marksCompletionPercent}%</span>
                                    <span className="text-slate-500">
                                      {row.marksCompletionPercent === 100 ? 'Complete' : 'In Progress'}
                                    </span>
                                  </div>
                                  <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                    <div
                                      className={`h-full rounded-full transition-all ${
                                        row.marksCompletionPercent === 100
                                          ? 'bg-emerald-500'
                                          : 'bg-[#233876]'
                                      }`}
                                      style={{ width: `${row.marksCompletionPercent}%` }}
                                    />
                                  </div>
                                </div>
                              </td>

                              {/* 5. CO1–CO5 Visual Strip */}
                              <td className="py-4 px-4">
                                {row.coBreakdown.length === 0 ? (
                                  <span className="text-xs font-semibold text-slate-500">No COs</span>
                                ) : (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {row.coBreakdown.map((co) => {
                                      const coKey = `${row.offeringId}-${co.code}`;
                                      const isSelected = expandedRosterCoKey === coKey;
                                      return (
                                        <button
                                          key={co.id}
                                          type="button"
                                          onClick={() =>
                                            setExpandedRosterCoKey(isSelected ? null : coKey)
                                          }
                                          title={`${co.code} (${co.bloomLevel}) — Click for details`}
                                          className={`px-2 py-1 rounded-lg text-xs font-black border transition cursor-pointer flex items-center gap-1 ${
                                            co.status === 'MET'
                                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                              : co.status === 'GAP'
                                                ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                                                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                                          } ${isSelected ? 'ring-2 ring-[#233876]/40' : ''}`}
                                        >
                                          <span>{co.code}</span>
                                          <span>
                                            {co.attainmentPercent !== null
                                              ? `${Math.round(co.attainmentPercent)}%`
                                              : '—'}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </td>

                              {/* 6. Status & Action */}
                              <td className="py-4 px-4 text-right">
                                {(() => {
                                  const isReminded = cqiDirectives.some(
                                    (d) =>
                                      d.status === 'OPEN' &&
                                      d.interventionType === 'Marks Entry Reminder' &&
                                      d.courseCode === row.course.code &&
                                      d.section === `Section ${row.section}`
                                  );
                                  return (
                                    <div className="inline-flex items-center justify-end gap-2">
                                      <span
                                        className={`px-2.5 py-1 rounded-full text-xs font-black border whitespace-nowrap ${
                                          row.overallStatus === 'MET'
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            : row.overallStatus === 'GAP'
                                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                                              : 'bg-slate-100 text-slate-700 border-slate-200'
                                        }`}
                                      >
                                        {row.overallStatus}
                                      </span>

                                      {row.marksCompletionPercent < 100 && (
                                        isReminded ? (
                                          <span className="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold whitespace-nowrap">
                                            Reminded ✓
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            disabled={remindingOfferingId === row.offeringId}
                                            onClick={() => handleRemindFaculty(row)}
                                            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                                          >
                                            {remindingOfferingId === row.offeringId ? 'Sending...' : 'Remind'}
                                          </button>
                                        )
                                      )}

                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleOpenDirectiveFor(
                                            row.course.code,
                                            `Section ${row.section}`,
                                            row.faculty?.fullName || 'Course Faculty'
                                          )
                                        }
                                        className="px-3 py-1.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer whitespace-nowrap"
                                      >
                                        Assign CQI
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          row.faculty
                                            ? handleSelectEntity('FACULTY', row.faculty.id)
                                            : handleSelectEntity('COURSE', row.course.id)
                                        }
                                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-[#233876] border border-slate-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                                      >
                                        View 360°
                                      </button>
                                    </div>
                                  );
                                })()}
                              </td>
                            </tr>

                            {/* Expandable CO Detail Strip on Click */}
                            {activeExpandedCo && (
                              <tr className="bg-slate-50/90">
                                <td colSpan={6} className="px-4 py-3 border-t border-slate-200">
                                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      <span className="px-2.5 py-0.5 rounded-md bg-[#233876] text-white font-black">
                                        {activeExpandedCo.code}
                                      </span>
                                      <span className="px-2.5 py-0.5 rounded-md bg-white border border-slate-200 font-bold text-slate-700">
                                        Bloom&apos;s: {formatBloomLevel(activeExpandedCo.bloomLevel)}
                                      </span>
                                      <span className="font-semibold text-slate-800">
                                        {activeExpandedCo.description}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0">
                                      <span className="font-black text-slate-900">
                                        Score:{' '}
                                        {activeExpandedCo.attainmentPercent !== null
                                          ? `${activeExpandedCo.attainmentPercent}%`
                                          : 'Pending'}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => setExpandedRosterCoKey(null)}
                                        className="text-slate-500 hover:text-slate-800 cursor-pointer"
                                        aria-label="Close CO details"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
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
              )}
            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: COURSE OUTCOME ATTAINMENT & CQI LEDGER (VISUAL)   */}
          {/* ======================================================== */}
          {hodTab === 'courses' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              
              {/* Plain-English Guide Strip */}
              <div className="px-4 sm:px-5 pt-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium">
                  Final CO Attainment = 80% Direct (CIA + Semester Exams) + 20% Indirect (Student Exit Survey). Target benchmark is 80%.
                </div>
              </div>

              {/* Visual CO1-CO5 Bar Chart Card */}
              {!isLoadingCoLedger && coLedgerItems.length > 0 && (() => {
                const activeChartCourse =
                  coLedgerCourseFilter !== 'ALL'
                    ? coLedgerCourseFilter
                    : coLedgerCourses[0]?.code || '';
                const chartCos = coLedgerItems.filter(
                  (c) => c.courseCode === activeChartCourse
                );
                if (chartCos.length === 0) return null;
                return (
                  <div className="mx-4 sm:mx-5 mt-4 p-4 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <BarChart4 className="w-4 h-4 text-[#233876]" />
                        <span className="font-black text-slate-900">
                          {activeChartCourse} • CO1–CO{chartCos.length} Attainment Overview
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-bold text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" /> ≥ 80% Met
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" /> &lt; 80% Gap
                        </span>
                        <span className="text-slate-800 font-black">80% Target</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                      {chartCos.map((co) => {
                        const pct = co.finalPercent;
                        return (
                          <div
                            key={co.coId}
                            className="bg-white rounded-xl border border-slate-200 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-black text-[#233876]">{co.coCode}</span>
                              <span
                                className={`font-black ${
                                  co.status === 'MET'
                                    ? 'text-emerald-700'
                                    : co.status === 'GAP'
                                      ? 'text-amber-700'
                                      : 'text-slate-500'
                                }`}
                              >
                                {pct !== null ? `${pct}%` : 'Pending'}
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  co.status === 'MET'
                                    ? 'bg-emerald-500'
                                    : co.status === 'GAP'
                                      ? 'bg-amber-500'
                                      : 'bg-slate-300'
                                }`}
                                style={{ width: `${Math.min(100, pct ?? 0)}%` }}
                              />
                              <div
                                className="absolute top-0 bottom-0 w-0.5 bg-slate-900 z-10"
                                style={{ left: '80%' }}
                                title="80% Target"
                              />
                            </div>
                            <div className="text-xs font-semibold text-slate-500 truncate">
                              {formatBloomLevel(co.bloomLevel)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Filter Strip */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: `All COs (${coLedgerItems.length})` },
                    {
                      key: 'GAP',
                      label: `Gap (< 80%) (${coLedgerItems.filter((c) => c.status === 'GAP').length})`,
                    },
                    {
                      key: 'MET',
                      label: `Met (≥ 80%) (${coLedgerItems.filter((c) => c.status === 'MET').length})`,
                    },
                    {
                      key: 'PENDING',
                      label: `Pending (${coLedgerItems.filter((c) => c.status === 'PENDING').length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setCoLedgerFilter(f.key as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        coLedgerFilter === f.key
                          ? f.key === 'GAP'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : f.key === 'MET'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : f.key === 'PENDING'
                                ? 'bg-[#233876] text-white border-[#233876]'
                                : 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Course Dropdown Filter */}
                <div className="flex items-center gap-2">
                  <label htmlFor="co-ledger-course-filter" className="text-xs font-bold text-slate-600">
                    Course:
                  </label>
                  <select
                    id="co-ledger-course-filter"
                    value={coLedgerCourseFilter}
                    onChange={(e) => setCoLedgerCourseFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#F15A24]/20 cursor-pointer"
                  >
                    <option value="ALL">All Courses ({coLedgerCourses.length})</option>
                    {coLedgerCourses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Error Retry Banner */}
              {coLedgerError && (
                <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-4 text-xs">
                  <span className="font-bold text-rose-800">{coLedgerError}</span>
                  <button
                    onClick={() => fetchCoLedger(selectedDepartmentId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer hover:bg-rose-700"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeleton or Table */}
              {isLoadingCoLedger ? (
                <div className="p-6 space-y-3 animate-pulse">
                  {[0, 1, 2, 3].map((idx) => (
                    <div key={idx} className="h-14 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : filteredCoLedger.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <div className="text-sm font-black text-slate-800">No Matching Course Outcomes</div>
                  <div className="text-xs font-medium text-slate-500">
                    Adjust your status or course filter to inspect other outcomes.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[960px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider text-slate-600">
                        <th className="py-3.5 px-4">Course &amp; CO</th>
                        <th className="py-3.5 px-4 min-w-[230px]">Direct (80%) &amp; Indirect (20%)</th>
                        <th className="py-3.5 px-4">Final Attainment</th>
                        <th className="py-3.5 px-4">Diagnostic Signal</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCoLedger.map((item) => {
                        const levelBadgeClass =
                          item.attainmentLevel === 'L3'
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : item.attainmentLevel === 'L2'
                              ? 'bg-amber-100 text-amber-900 border-amber-300'
                              : item.attainmentLevel === 'L1' || item.attainmentLevel === 'L0'
                                ? 'bg-orange-100 text-[#F15A24] border-orange-300'
                                : 'bg-slate-100 text-slate-600 border-slate-200';

                        return (
                          <tr key={item.coId} className="hover:bg-slate-50/70 transition">
                            {/* 1. Course & CO */}
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="px-2.5 py-1 rounded-lg bg-[#233876] text-white text-xs font-black">
                                  {item.courseCode} • {item.coCode}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
                                  {formatBloomLevel(item.bloomLevel)}
                                </span>
                              </div>
                              <div className="text-xs font-semibold text-slate-600 mt-1 truncate max-w-xs">
                                {item.courseTitle} {item.section !== '—' ? `• Sec ${item.section}` : ''}
                              </div>
                            </td>

                            {/* 2. Direct (80%) & Indirect (20%) Dual Mini Progress Bars */}
                            <td className="py-3.5 px-4">
                              <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-24 shrink-0 leading-tight">
                                    <span className="text-xs font-bold text-slate-700 block">Direct (80%)</span>
                                    <span className="text-xs text-slate-500">Exams &amp; CIA</span>
                                  </div>
                                  <div className="flex-1 bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                    <div
                                      className="bg-[#233876] h-full rounded-full transition-all"
                                      style={{ width: `${Math.min(100, item.directPercent ?? 0)}%` }}
                                    />
                                  </div>
                                  <span className="w-12 text-right text-xs font-black text-slate-900">
                                    {item.directPercent !== null ? `${item.directPercent}%` : '—'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <div className="w-24 shrink-0 leading-tight">
                                    <span className="text-xs font-bold text-slate-700 block">Indirect (20%)</span>
                                    <span className="text-xs text-slate-500">Exit Survey</span>
                                  </div>
                                  <div className="flex-1 bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                    <div
                                      className="bg-emerald-500 h-full rounded-full transition-all"
                                      style={{ width: `${Math.min(100, item.indirectPercent ?? 0)}%` }}
                                    />
                                  </div>
                                  <span className="w-12 text-right text-xs font-black text-slate-900">
                                    {item.indirectPercent !== null ? `${item.indirectPercent}%` : '—'}
                                  </span>
                                </div>
                              </div>
                            </td>

                            {/* 3. Final Attainment + NBA Level Pill */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2">
                                <span className="text-base font-black text-slate-900">
                                  {item.finalPercent !== null ? `${item.finalPercent}%` : '—'}
                                </span>
                                <span className={`px-2 py-0.5 rounded-md text-xs font-black border ${levelBadgeClass}`}>
                                  {item.attainmentLevel}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-xs font-black border ${
                                    item.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : item.status === 'GAP'
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </div>
                            </td>

                            {/* 4. Diagnostic Signal */}
                            <td className="py-3.5 px-4">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${
                                  item.status === 'MET'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : item.status === 'GAP'
                                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                                      : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {item.status === 'MET' ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                ) : item.status === 'GAP' ? (
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5 text-slate-500" />
                                )}
                                <span>{item.rootCauseTag}</span>
                              </span>
                            </td>

                            {/* 5. Action */}
                            <td className="py-3.5 px-4 text-right">
                              {item.status === 'GAP' ? (
                                item.hasActiveCqi ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold whitespace-nowrap">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>CQI Active</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDirectiveCourse(item.courseCode);
                                      setDirectiveSection(
                                        item.section !== '—' ? `Section ${item.section}` : 'All Sections'
                                      );
                                      setDirectiveFaculty(item.facultyName);
                                      setDirectiveNotes(
                                        `CQI remedial action for ${item.courseCode} ${item.coCode} (${item.rootCauseTag}).`
                                      );
                                      setIsDirectiveModalOpen(true);
                                    }}
                                    className="px-3 py-1.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Issue CQI</span>
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSelectEntity('COURSE', item.courseCode)}
                                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-[#233876] border border-slate-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                                >
                                  View 360°
                                </button>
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
          )}

          {/* ======================================================== */}
          {/* TAB 3: AT-RISK STUDENTS WATCHLIST (VISUAL-FIRST)         */}
          {/* ======================================================== */}
          {hodTab === 'at_risk' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              
              {/* Plain-English Guide Strip */}
              <div className="px-4 sm:px-5 pt-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium">
                  Students scoring below 60% overall or lagging in specific Course Outcomes. Check boxes to schedule a joint Problem Clinic.
                </div>
              </div>

              {/* Clean Top Bar: Filter Pills, Course Filter & Bulk Mass Clinic */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: `All At-Risk (${atRiskItems.length})` },
                    {
                      key: 'CRITICAL',
                      label: `Critical (< 45%) (${atRiskItems.filter((s) => s.riskLevel === 'CRITICAL').length})`,
                    },
                    {
                      key: 'NEEDS_INTERVENTION',
                      label: `Needs Intervention (${atRiskItems.filter((s) => !s.hasActiveIntervention).length})`,
                    },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setAtRiskFilter(f.key as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        atRiskFilter === f.key
                          ? f.key === 'CRITICAL'
                            ? 'bg-[#F15A24] text-white border-[#F15A24]'
                            : f.key === 'NEEDS_INTERVENTION'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}

                  <select
                    value={atRiskCourseFilter}
                    onChange={(e) => setAtRiskCourseFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none cursor-pointer"
                  >
                    <option value="ALL">All Courses</option>
                    {coLedgerCourses.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedAtRiskIds.length === 0 || isSchedulingClinic}
                    onClick={handleScheduleMassClinic}
                    className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>
                      {isSchedulingClinic
                        ? 'Scheduling...'
                        : `Schedule Mass Problem Clinic (${selectedAtRiskIds.length} Selected)`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Error Retry Banner */}
              {atRiskError && (
                <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-4 text-xs">
                  <span className="font-bold text-rose-800">{atRiskError}</span>
                  <button
                    onClick={() => fetchAtRisk(selectedDepartmentId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer hover:bg-rose-700"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeleton or Table */}
              {isLoadingAtRisk ? (
                <div className="p-6 space-y-3 animate-pulse">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="h-14 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : filteredAtRisk.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <div className="text-sm font-black text-emerald-800">No At-Risk Students Flagged</div>
                  <div className="text-xs font-medium text-slate-500">
                    All evaluated students in this view are meeting the 60% threshold.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[960px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider text-slate-600">
                        <th className="py-3.5 px-4 w-10">
                          <input
                            type="checkbox"
                            aria-label="Select all visible at-risk students"
                            checked={
                              filteredAtRisk.length > 0 &&
                              filteredAtRisk.every((s) => selectedAtRiskIds.includes(s.studentId))
                            }
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedAtRiskIds(filteredAtRisk.map((s) => s.studentId));
                              } else {
                                setSelectedAtRiskIds([]);
                              }
                            }}
                            className="w-4 h-4 rounded border-slate-300 text-[#F15A24] cursor-pointer"
                          />
                        </th>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4 min-w-[180px]">Overall CIA/Marks</th>
                        <th className="py-3.5 px-4">Lagging COs</th>
                        <th className="py-3.5 px-4">Risk Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredAtRisk.map((student) => {
                        const isChecked = selectedAtRiskIds.includes(student.studentId);
                        const initials = student.fullName
                          .split(/\s+/)
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')
                          .toUpperCase();
                        const weakCourse = student.weakestCourses[0];
                        const weakCo = student.laggingCos[0];

                        return (
                          <tr
                            key={student.studentId}
                            className={`transition ${
                              isChecked ? 'bg-orange-50/40' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            {/* Checkbox */}
                            <td className="py-3.5 px-4">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedAtRiskIds((prev) => [...prev, student.studentId]);
                                  } else {
                                    setSelectedAtRiskIds((prev) =>
                                      prev.filter((id) => id !== student.studentId)
                                    );
                                  }
                                }}
                                aria-label={`Select ${student.fullName}`}
                                className="w-4 h-4 rounded border-slate-300 text-[#F15A24] cursor-pointer"
                              />
                            </td>

                            {/* Student */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[#233876] text-white flex items-center justify-center text-xs font-black shrink-0">
                                  {initials}
                                </div>
                                <div>
                                  <div className="font-black text-slate-900 text-xs sm:text-sm">
                                    {student.fullName}
                                  </div>
                                  <div className="flex items-center gap-2 mt-0.5">
                                    <span className="font-mono text-xs font-bold text-slate-600">
                                      {student.rollNumber}
                                    </span>
                                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
                                      Sec {student.section}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Overall CIA/Marks */}
                            <td className="py-3.5 px-4">
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs font-black">
                                  <span
                                    className={
                                      student.riskLevel === 'CRITICAL'
                                        ? 'text-[#F15A24]'
                                        : 'text-amber-800'
                                    }
                                  >
                                    {student.overallPercent}%
                                  </span>
                                  <span className="text-slate-500 font-semibold">Pass: 60%</span>
                                </div>
                                <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      student.riskLevel === 'CRITICAL'
                                        ? 'bg-[#F15A24]'
                                        : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${Math.min(100, student.overallPercent)}%` }}
                                  />
                                </div>
                              </div>
                            </td>

                            {/* Lagging COs */}
                            <td className="py-3.5 px-4">
                              {student.laggingCos.length === 0 ? (
                                <span className="text-xs font-semibold text-slate-500">—</span>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {student.laggingCos.slice(0, 3).map((co, idx) => (
                                    <span
                                      key={`${co.courseCode}-${co.coCode}-${idx}`}
                                      className={`px-2 py-0.5 rounded-lg text-xs font-black border ${
                                        co.percent < 45
                                          ? 'bg-orange-50 text-[#F15A24] border-orange-300'
                                          : 'bg-amber-50 text-amber-800 border-amber-300'
                                      }`}
                                    >
                                      {co.courseCode} • {co.coCode} {Math.round(co.percent)}%
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>

                            {/* Risk Status */}
                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-black border ${
                                    student.riskLevel === 'CRITICAL'
                                      ? 'bg-orange-50 text-[#F15A24] border-orange-300'
                                      : 'bg-amber-50 text-amber-800 border-amber-300'
                                  }`}
                                >
                                  {student.riskLevel === 'CRITICAL' ? 'CRITICAL' : 'AT-RISK'}
                                </span>
                                {student.hasActiveIntervention && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                    <span>Clinic Scheduled</span>
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleSelectEntity('STUDENT', student.studentId)}
                                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-[#233876] border border-slate-200 text-xs font-bold transition cursor-pointer whitespace-nowrap"
                                >
                                  360° Dossier
                                </button>
                                <button
                                  type="button"
                                  title="Assign CQI Directive"
                                  onClick={() => {
                                    setDirectiveCourse(weakCourse?.courseCode || weakCo?.courseCode || 'CS301');
                                    setDirectiveCoCode(weakCo?.coCode || '');
                                    setDirectiveSection(
                                      student.section !== '—' ? `Section ${student.section}` : 'All Sections'
                                    );
                                    setDirectiveFaculty(weakCourse?.facultyName || 'Course Faculty');
                                    setDirectiveNotes(
                                      `Targeted CQI intervention for ${student.fullName} (${student.rollNumber}, ${student.overallPercent}%).`
                                    );
                                    setIsDirectiveModalOpen(true);
                                  }}
                                  className="p-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white transition shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                                  aria-label={`Assign CQI for ${student.fullName}`}
                                >
                                  <Send className="w-3.5 h-3.5" />
                                </button>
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
          )}

          {/* ======================================================== */}
          {/* TAB 4: NBA SAR CRITERION 3 MATRIX (VISUAL-FIRST)         */}
          {/* ======================================================== */}
          {hodTab === 'nba_matrix' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              
              {/* Plain-English Guide Strip */}
              <div className="px-4 sm:px-5 pt-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 text-xs text-slate-600 font-medium">
                  Program Outcomes (PO1–PO12) &amp; PSOs calculated from mapped Course Outcomes. Target benchmark is 2.00 / 3.00. Click any row to see contributing courses.
                </div>
              </div>

              {/* Compact Summary Strip + Filter Pills */}
              <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/60 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-600">POs &amp; PSOs Met:</span>
                    <span className="font-black text-emerald-700 text-sm">
                      {sarSummary?.metCount ?? 0} / {sarSummary?.totalOutcomes ?? 0}
                    </span>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-600">Target:</span>
                    <span className="font-black text-[#233876] text-sm">
                      {(sarSummary?.targetBenchmark ?? 2.0).toFixed(2)} / 3.00
                    </span>
                  </div>
                  <div className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-600">Overall Rollup Avg:</span>
                    <span className="font-black text-slate-900 text-sm">
                      {(sarSummary?.overallAvgScore ?? 0).toFixed(2)} / 3.00
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { key: 'ALL', label: `All (${sarOutcomes.length})` },
                    { key: 'PO', label: `PO1–PO12 (${sarOutcomes.filter((o) => o.type === 'PO').length})` },
                    { key: 'PSO', label: `PSO1–PSO2 (${sarOutcomes.filter((o) => o.type === 'PSO').length})` },
                    { key: 'GAP', label: `Gap Only (${sarOutcomes.filter((o) => o.status === 'GAP').length})` },
                  ].map((f) => (
                    <button
                      key={f.key}
                      onClick={() => setSarFilter(f.key as any)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        sarFilter === f.key
                          ? f.key === 'GAP'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-[#233876] text-white border-[#233876]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Retry Banner */}
              {sarError && (
                <div className="p-4 bg-rose-50 border-b border-rose-200 flex items-center justify-between gap-4 text-xs">
                  <span className="font-bold text-rose-800">{sarError}</span>
                  <button
                    onClick={() => fetchSarMatrix(selectedDepartmentId)}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer hover:bg-rose-700"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Loading Skeleton or Matrix Table */}
              {isLoadingSar ? (
                <div className="p-6 space-y-3 animate-pulse">
                  {[0, 1, 2, 3, 4].map((idx) => (
                    <div key={idx} className="h-12 bg-slate-100 rounded-xl" />
                  ))}
                </div>
              ) : filteredSarOutcomes.length === 0 ? (
                <div className="p-10 text-center space-y-2">
                  <div className="text-sm font-black text-slate-800">No Matching Outcomes</div>
                  <div className="text-xs font-medium text-slate-500">
                    Adjust your filter or articulate Program Outcomes for this department.
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-black uppercase tracking-wider text-slate-600">
                        <th className="py-3.5 px-4">Outcome</th>
                        <th className="py-3.5 px-4">Mapped Courses</th>
                        <th className="py-3.5 px-4 min-w-[260px]">Attainment Bar (0.00 – 3.00)</th>
                        <th className="py-3.5 px-4 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSarOutcomes.map((po) => {
                        const isExpanded = expandedSarOutcomeId === po.id;
                        const score = po.attainedScore;
                        const fillWidth = score !== null ? Math.min(100, Math.max(0, (score / 3.0) * 100)) : 0;
                        const targetLeft = Math.min(100, Math.max(0, (po.target / 3.0) * 100));

                        return (
                          <React.Fragment key={po.id}>
                            <tr
                              onClick={() => setExpandedSarOutcomeId(isExpanded ? null : po.id)}
                              className="hover:bg-slate-50/80 transition cursor-pointer"
                            >
                              {/* 1. Outcome */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className={`px-2.5 py-1 rounded-lg text-xs font-black shrink-0 ${
                                      po.type === 'PSO'
                                        ? 'bg-[#F15A24] text-white'
                                        : 'bg-[#233876] text-white'
                                    }`}
                                  >
                                    {po.code}
                                  </span>
                                  <span className="font-bold text-slate-900 text-xs sm:text-sm truncate max-w-sm">
                                    {po.title}
                                  </span>
                                  <ChevronDown
                                    className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${
                                      isExpanded ? 'rotate-180 text-[#233876]' : ''
                                    }`}
                                  />
                                </div>
                              </td>

                              {/* 2. Mapped Courses */}
                              <td className="py-3.5 px-4">
                                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold border border-slate-200">
                                  {po.mappedCoursesCount} {po.mappedCoursesCount === 1 ? 'Course' : 'Courses'}
                                </span>
                              </td>

                              {/* 3. Attainment Bar (0 – 3.0) with 2.00 Target Tick */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 bg-slate-200/80 h-2.5 rounded-full overflow-hidden relative">
                                    <div
                                      className={`h-full rounded-full transition-all duration-300 ${
                                        po.status === 'MET'
                                          ? 'bg-emerald-500'
                                          : po.status === 'GAP'
                                            ? 'bg-amber-500'
                                            : 'bg-slate-300'
                                      }`}
                                      style={{ width: `${fillWidth}%` }}
                                    />
                                    <div
                                      className="absolute top-0 bottom-0 w-0.5 bg-slate-900 z-10"
                                      style={{ left: `${targetLeft}%` }}
                                      title={`Target: ${po.target.toFixed(2)} / 3.00`}
                                    />
                                  </div>
                                  <span className="w-24 text-right font-black text-slate-900 shrink-0">
                                    {score !== null ? `${score.toFixed(2)} / 3.00` : 'Pending'}
                                  </span>
                                </div>
                              </td>

                              {/* 4. Status */}
                              <td className="py-3.5 px-4 text-right">
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-black border ${
                                    po.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : po.status === 'GAP'
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {po.status}
                                </span>
                              </td>
                            </tr>

                            {/* Expandable Course-Contribution Pills */}
                            {isExpanded && (
                              <tr className="bg-slate-50/90">
                                <td colSpan={4} className="px-4 py-3 border-t border-slate-200">
                                  {po.contributingCourses.length === 0 ? (
                                    <span className="text-xs font-semibold text-slate-500">
                                      No courses mapped to {po.code} yet.
                                    </span>
                                  ) : (
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-xs font-black text-slate-700 uppercase tracking-wider mr-1">
                                        Contributing Courses:
                                      </span>
                                      {po.contributingCourses.map((cc) => (
                                        <span
                                          key={cc.courseCode}
                                          title={cc.courseTitle}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs"
                                        >
                                          <span className="font-black text-[#233876]">{cc.courseCode}</span>
                                          <span className="text-slate-400">•</span>
                                          <span>Wt {cc.weight}</span>
                                          <span className="text-slate-400">•</span>
                                          <span
                                            className={
                                              cc.scoreOutOf3 !== null
                                                ? cc.scoreOutOf3 >= po.target
                                                  ? 'text-emerald-700 font-black'
                                                  : 'text-amber-700 font-black'
                                                : 'text-slate-500'
                                            }
                                          >
                                            {cc.scoreOutOf3 !== null ? cc.scoreOutOf3.toFixed(2) : 'Pending'}
                                          </span>
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* ============================================================ */}
      {/* 7. MODAL: SHA-256 CRYPTOGRAPHIC ATTAINMENT LOCK              */}
      {/* ============================================================ */}
      {isLockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#233876]" />
                <h3 className="text-base font-black text-slate-900">
                  {isLocked ? 'Cryptographic Attainment Seal' : 'Lock Department Attainment'}
                </h3>
              </div>
              <button
                onClick={() => setIsLockModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Department Readiness Summary Pills */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-slate-500 font-bold">Cohort</div>
                <div className="text-sm font-black text-slate-900 mt-0.5">
                  {overview?.kpis.studentCohort.totalStudents ?? 0} Students
                </div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-emerald-800 font-bold">Attainment</div>
                <div className="text-sm font-black text-emerald-900 mt-0.5">
                  {overview?.kpis.deptAttainment.percentage ?? 0}%
                </div>
              </div>
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                <div className="text-[#233876] font-bold">SAR Ready</div>
                <div className="text-sm font-black text-[#233876] mt-0.5">
                  {overview?.kpis.sarReadiness.percentage ?? 0}%
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Department</span>
                <span className="font-bold text-slate-900">
                  {overview?.department.name || '—'} ({overview?.department.code || '—'})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-semibold">Authority</span>
                <span className="font-bold text-slate-900">{overview?.department.hodName || '—'}</span>
              </div>
              {lockTimestamp && (
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Sealed At</span>
                  <span className="font-bold text-emerald-800">{lockTimestamp}</span>
                </div>
              )}
            </div>

            {/* Visual Cryptographic Seal Pill with 1-Click Copy */}
            {isLocked && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="font-mono text-xs font-black text-emerald-900 truncate">
                    {lockSha256
                      ? `Sealed • SHA-256: ${lockSha256.slice(0, 8)}...${lockSha256.slice(-6)}`
                      : 'Sealed • SHA-256 Verified'}
                  </span>
                </div>
                {lockSha256 && (
                  <button
                    type="button"
                    onClick={handleCopySha256}
                    className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-emerald-900 text-xs font-bold hover:bg-emerald-100 transition cursor-pointer shrink-0"
                  >
                    {copiedSha256 ? 'Copied!' : 'Copy Hash'}
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsLockModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Close
              </button>
              <button
                onClick={handleConfirmLock}
                disabled={isProcessingLock}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#F15A24] hover:bg-[#D94F1E] text-white transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {isProcessingLock ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Sealing...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>{isLocked ? 'Re-Seal with SHA-256' : 'Seal with SHA-256'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 8. MODAL: ISSUE CQI REMEDIAL DIRECTIVE (PRISMA PERSISTED)    */}
      {/* ============================================================ */}
      {isDirectiveModalOpen && (() => {
        const courseOptions = Array.from(
          new Map(
            [
              ...coLedgerItems.map((c) => [c.courseCode, c.courseTitle] as const),
              ...rosterItems.map((r) => [r.course.code, r.course.title] as const),
              ...(directiveCourse ? [[directiveCourse, directiveCourse] as const] : []),
            ]
          ).entries()
        );
        const coOptions = Array.from(
          new Set(
            coLedgerItems
              .filter((c) => !directiveCourse || c.courseCode === directiveCourse)
              .map((c) => c.coCode)
          )
        );
        const facultyOptions = Array.from(
          new Set(
            [
              ...rosterItems.map((r) => r.faculty?.fullName).filter(Boolean) as string[],
              ...(directiveFaculty ? [directiveFaculty] : []),
            ]
          )
        );
        const interventionTypes = [
          'Remedial Class',
          'Problem Clinic',
          'Extra Assessment',
          'Attendance Warning',
        ];

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Send className="w-5 h-5 text-[#F15A24]" />
                  <h3 className="text-base font-black text-slate-900">
                    Issue CQI Directive
                  </h3>
                </div>
                <button
                  onClick={() => setIsDirectiveModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5 text-xs">
                {/* Course & Target CO */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Course</label>
                    <select
                      value={directiveCourse}
                      onChange={(e) => {
                        setDirectiveCourse(e.target.value);
                        setDirectiveCoCode('');
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:bg-white focus:outline-none"
                    >
                      {courseOptions.map(([code, title]) => (
                        <option key={code} value={code}>
                          {code} {title !== code ? `— ${title}` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Target CO</label>
                    <select
                      value={directiveCoCode}
                      onChange={(e) => setDirectiveCoCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:bg-white focus:outline-none"
                    >
                      <option value="">All COs</option>
                      {coOptions.map((co) => (
                        <option key={co} value={co}>
                          {co}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Faculty & Due Date */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Faculty</label>
                    <select
                      value={directiveFaculty}
                      onChange={(e) => setDirectiveFaculty(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:bg-white focus:outline-none"
                    >
                      {facultyOptions.map((fac) => (
                        <option key={fac} value={fac}>
                          {fac}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Due Date</label>
                    <input
                      type="date"
                      value={directiveDueDate}
                      onChange={(e) => setDirectiveDueDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {/* Visual Pill Selectors for Intervention Type */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1.5">Intervention Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {interventionTypes.map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setDirectiveActionType(type)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                          directiveActionType === type
                            ? 'bg-[#233876] text-white border-[#233876] shadow-xs'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Minimal Notes */}
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Notes</label>
                  <textarea
                    rows={2}
                    value={directiveNotes}
                    onChange={(e) => setDirectiveNotes(e.target.value)}
                    placeholder="Concise action instructions..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-medium focus:bg-white focus:outline-none text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setIsDirectiveModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDispatchDirective}
                  disabled={isDispatchingDirective}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#F15A24] hover:bg-[#D94F1E] text-white transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isDispatchingDirective ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Dispatch Directive</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

    </div>
  );
}
