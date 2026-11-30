'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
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

export default function HodDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // Multi-Discipline / Course HOD Perspective State
  const [selectedDiscipline, setSelectedDiscipline] = useState<'PHY' | 'CSE' | 'MTH' | 'ECE'>('CSE');
  const [hodTab, setHodTab] = useState<'faculties' | 'courses' | 'at_risk' | 'nba_matrix'>('faculties');
  const [expandedClassCo, setExpandedClassCo] = useState<string | null>('CS301-SecA');

  // Interactive Filters
  const [facultyFilter, setFacultyFilter] = useState<'ALL' | 'MET' | 'GAP'>('ALL');
  const [courseFilter, setCourseFilter] = useState<'ALL' | 'MET' | 'GAP'>('ALL');
  const [facultySearch, setFacultySearch] = useState('');

  // Interactive Operational Modals
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [lockTimestamp, setLockTimestamp] = useState<string | null>(null);
  const [isProcessingLock, setIsProcessingLock] = useState(false);

  const [isDirectiveModalOpen, setIsDirectiveModalOpen] = useState(false);
  const [directiveCourse, setDirectiveCourse] = useState('CS303');
  const [directiveSection, setDirectiveSection] = useState('Section D');
  const [directiveFaculty, setDirectiveFaculty] = useState('Prof. Vikram Joshi');
  const [directiveActionType, setDirectiveActionType] = useState('6-Hour Remedial Problem Clinic');
  const [directiveNotes, setDirectiveNotes] = useState('Focus on 1D/2D thread synchronization and Peterson semaphore algorithms. Mandatory attendance for students with CIA < 60%.');
  const [isDispatchingDirective, setIsDispatchingDirective] = useState(false);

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

  // Execute snapshot lock
  const handleConfirmLock = () => {
    setIsProcessingLock(true);
    setTimeout(() => {
      setIsProcessingLock(false);
      setIsLocked(true);
      const now = new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
      setLockTimestamp(now);
      setIsLockModalOpen(false);
      showToast(`Department Attainment Snapshot for AY 2026-27 (Spring) LOCKED successfully on ${now}.`);
    }, 1000);
  };

  // Dispatch CQI Remediation Directive
  const handleDispatchDirective = () => {
    setIsDispatchingDirective(true);
    setTimeout(() => {
      setIsDispatchingDirective(false);
      setIsDirectiveModalOpen(false);
      // Update at-risk student statuses
      setAtRiskStudents(prev => prev.map(s => ({ ...s, remedialStatus: 'CLINIC_SCHEDULED' })));
      showToast(`CQI Directive dispatched to ${directiveFaculty} (${directiveCourse} - ${directiveSection}). Scheduled: ${directiveActionType}.`);
    }, 800);
  };

  // Open Directive modal prefilled for a course/faculty
  const handleOpenDirectiveFor = (courseCode: string, section: string, facultyName: string) => {
    setDirectiveCourse(courseCode);
    setDirectiveSection(section);
    setDirectiveFaculty(facultyName);
    setIsDirectiveModalOpen(true);
  };

  // Export NBA SAR Criterion 3 Report as CSV
  const handleExportSarDossier = () => {
    const dept = departmentRegistry[selectedDiscipline];
    const headers = [
      'Course Code',
      'Course Name',
      'Faculty In-Charge',
      'Credits',
      'Direct Attainment (80%)',
      'Indirect Survey (20%)',
      'Final Attainment %',
      'NBA Benchmark %',
      'Status',
      'CQI Remedial Improvement Action'
    ];

    const rows = dept.courses.map(c => [
      `"${c.code}"`,
      `"${c.name}"`,
      `"${c.faculty}"`,
      c.credits,
      `${c.direct}%`,
      `${c.indirect}%`,
      `${c.final}%`,
      `${c.target}%`,
      c.status === 'MET' ? 'BENCHMARK MET' : 'CQI GAP DETECTED',
      `"${c.cqi}"`
    ]);

    const csvContent = [
      `"LOVELY PROFESSIONAL UNIVERSITY - OUTCOME360 OBE & NBA TIER-I ACCREDITATION"`,
      `"CRITERION 3: COURSE OUTCOMES AND PROGRAM OUTCOMES - DEPARTMENT SUMMARY"`,
      `"Department: ${dept.name} (${dept.school})"`,
      `"HOD: ${dept.hodName} | Academic Year: 2026-27 (Spring)"`,
      `"Generated: ${new Date().toLocaleString()}"`,
      '',
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `NBA_SAR_Criterion_3_${dept.code}_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(`NBA SAR Criterion 3 Dossier for ${dept.code} downloaded successfully.`);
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
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
              <FolderTree className="w-3.5 h-3.5 text-[#233876]" />
              <span>{activeDept.name} • {activeDept.school}</span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>HOD: {activeDept.hodName} ({activeDept.hodEmpId})</span>
            </span>
            {isLocked && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-black border border-emerald-300 shadow-2xs">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                <span>NBA Snapshot Locked ({lockTimestamp})</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {activeDept.name} • Academic &amp; Outcome Oversight
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
            Head of Department portal for Lovely Professional University. Review assigned faculty teaching schedules, multi-section student Course Outcome (CO) attainment counts, continuous internal evaluation rubrics, and automated CQI remediation alerts.
          </p>

          {/* Quick Department / Discipline Switcher */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase text-slate-400 mr-1">Switch Department:</span>
            {[
              { code: 'CSE', label: '💻 School of CSE (Dr. Sarah Jenkins)', active: selectedDiscipline === 'CSE' },
              { code: 'PHY', label: '⚛️ Dept. of Physics (Dr. Rajeshwar Sharma)', active: selectedDiscipline === 'PHY' },
              { code: 'MTH', label: '📐 Dept. of Mathematics (Dr. A. Ramanujan)', active: selectedDiscipline === 'MTH' },
              { code: 'ECE', label: '⚡ Dept. of ECE (Dr. Vikram Malhotra)', active: selectedDiscipline === 'ECE' },
            ].map((dept) => (
              <button
                key={dept.code}
                onClick={() => {
                  setSelectedDiscipline(dept.code as any);
                  setSelectedEntity(null);
                  showToast(`Switched active HOD perspective to ${dept.label.split('(')[0].trim()}`);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
                  dept.active
                    ? 'bg-[#233876] text-white border-[#233876] shadow-xs'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                }`}
              >
                {dept.label}
              </button>
            ))}
          </div>
        </div>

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

          {/* Action 3: Export SAR Criterion 3 Report */}
          <button
            onClick={handleExportSarDossier}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition shadow-2xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#233876]" />
            <span>Export SAR Dossier (CSV)</span>
          </button>

          {/* Action 4: Audit CO-PO Matrices Link */}
          <Link
            href="/co-po-mapping"
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 transition"
          >
            <PieChart className="w-3.5 h-3.5 text-slate-400" />
            <span>Open Articulation Matrix</span>
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. UNIVERSAL SMART OMNISEARCH BAR (360° DOSSIER SEARCH)      */}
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
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Auto-detects Student UIDs &amp; Faculty Profiles in real time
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
              className="w-full pl-11 pr-24 py-3 bg-slate-50/70 text-slate-900 placeholder-slate-400 rounded-xl text-xs sm:text-sm font-medium border border-slate-200 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#F15A24]/20 focus:border-[#F15A24] transition"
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
                className="absolute right-4 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            ) : null}
          </div>

          {/* Typeahead Suggestions Dropdown */}
          {showDropdown && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50 text-slate-900 divide-y divide-slate-100 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="p-2.5 bg-slate-50 text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
                <span>Matching Institutional Records</span>
                <span>Select to open 360° Dossier</span>
              </div>
              {suggestions.map((item) => (
                <button
                  key={`${item.type}-${item.id}`}
                  onClick={() => handleSelectEntity(item.type, item.id)}
                  className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center justify-between transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl text-white ${
                      item.type === 'STUDENT' ? 'bg-[#233876]' : 'bg-[#F15A24]'
                    }`}>
                      {item.type === 'STUDENT' ? (
                        <GraduationCap className="w-4 h-4" />
                      ) : (
                        <UserCheck className="w-4 h-4" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-slate-900 group-hover:text-[#F15A24] transition">
                          {item.name}
                        </span>
                        <span className={`text-xs font-black px-2 py-0.5 rounded-md ${
                          item.type === 'STUDENT'
                            ? 'bg-blue-50 text-[#233876] border border-blue-200'
                            : 'bg-orange-50 text-[#F15A24] border border-orange-200'
                        }`}>
                          {item.type === 'STUDENT' ? 'STUDENT' : 'FACULTY'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-500 font-medium">
                        UID: <span className="font-bold text-slate-700">{item.uid}</span> • {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#F15A24] transition" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Sample Chips for Immediate Testing */}
        <div className="flex flex-wrap items-center gap-2 text-xs pt-1">
          <span className="text-slate-600 font-bold text-xs font-semibold">Instant Lookups:</span>
          <button
            onClick={() => handleSelectEntity('STUDENT', '22CSE001')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#233876]" />
            <span>22CSE001 (Aarav Sharma - Student)</span>
          </button>
          <button
            onClick={() => handleSelectEntity('STUDENT', '22CSE002')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-[#233876]" />
            <span>22CSE002 (Ananya Verma - Student)</span>
          </button>
          <button
            onClick={() => handleSelectEntity('FACULTY', 'fac-cse-01')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Prof. David Chen (Algorithms)</span>
          </button>
          <button
            onClick={() => handleSelectEntity('FACULTY', 'fac-cse-03')}
            className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 transition cursor-pointer flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5 text-amber-600" />
            <span>Prof. Vikram Joshi (OS - CQI Gap)</span>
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
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#233876] text-xs font-black border border-blue-200">
                    <GraduationCap className="w-3 h-3 text-[#233876]" />
                    <span>Active Undergraduate Student • B.Tech CSE</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {selectedEntity.data.student.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    UID: <span className="font-bold text-slate-800">{selectedEntity.data.student.uid}</span> • Reg No: <span className="font-bold text-slate-800">{selectedEntity.data.student.registerNumber}</span> • Batch: <span className="font-bold text-slate-800">{selectedEntity.data.student.batch}</span>
                  </p>
                </div>
              </div>

              {/* Student Highlights */}
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <div className="text-xs font-bold text-slate-600 uppercase font-bold">Current CGPA</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.student.cgpa} <span className="text-xs font-semibold text-slate-400">/ 10</span>
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-xs font-bold text-emerald-800 uppercase">CO Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.student.overallCoAttainment}
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-[#233876] text-white border border-[#233876] text-right shadow-xs">
                  <div className="text-xs font-black text-orange-200 uppercase tracking-wide">PO Attainment %</div>
                  <div className="text-lg font-black text-white flex items-center justify-end gap-1.5">
                    <span>{selectedEntity.data.student.poAttainmentPercentage || '92.9%'}</span>
                    <span className="text-xs font-semibold font-semibold text-emerald-300">
                      ({selectedEntity.data.programOutcomes?.summary?.met || 13}/{selectedEntity.data.programOutcomes?.summary?.total || 14} Met)
                    </span>
                  </div>
                </div>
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

            {/* TAB 2: COMPLETE 14 NBA PROGRAM OUTCOMES (PO1–PO12 & PSOs) COMPETENCY LEDGER */}
            {studentViewTab === 'pos' && (
              <div className="space-y-6">
                
                {/* PO Overall Attainment KPI Cards */}
                {selectedEntity.data.programOutcomes?.summary && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-600 uppercase font-bold">Outcomes Evaluated</span>
                      <div className="text-xl font-black text-slate-900 mt-1">
                        {selectedEntity.data.programOutcomes.summary.total} (12 POs + 2 PSOs)
                      </div>
                      <span className="text-xs font-semibold text-slate-500">NBA Washington Accord Standard</span>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <span className="text-xs font-bold text-emerald-800 uppercase">PO Attainment Rate</span>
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

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-xs font-bold text-slate-600 uppercase font-bold">Average Outcome Score</span>
                      <div className="text-2xl font-black text-slate-900 mt-1 flex items-baseline gap-1.5">
                        <span>{((selectedEntity.data.programOutcomes.summary.averageScore / 3.0) * 100).toFixed(1)}%</span>
                        <span className="text-xs font-semibold text-slate-400">
                          ({selectedEntity.data.programOutcomes.summary.averageScore} / 3.0)
                        </span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2.5 overflow-hidden">
                        <div 
                          className="bg-[#233876] h-full rounded-full transition-all" 
                          style={{ width: `${(selectedEntity.data.programOutcomes.summary.averageScore / 3.0) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                      <span className="text-xs font-bold text-amber-800 uppercase">Pending Gaps / CQI</span>
                      <div className="text-xl font-black text-amber-800 mt-1">
                        {selectedEntity.data.programOutcomes.summary.gaps} Outcome
                      </div>
                      <span className="text-xs font-semibold text-amber-700 font-bold">PO11 (Capstones in Sem 7)</span>
                    </div>
                  </div>
                )}

                {/* Visual Color Legend for Course Benchmark Attainment */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#F15A24]" />
                    <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Curriculum Course Mapping &amp; Student Attainment Status
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs">
                    <span className="text-xs font-semibold font-semibold text-slate-500">Course Status:</span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300 text-xs font-bold">
                      <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                      Benchmark Met (≥60%)
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-950 border border-rose-300 text-xs font-black">
                      <AlertTriangle className="w-3 h-3 text-rose-600" />
                      Score Less / Benchmark Not Met (&lt;60%)
                    </span>
                  </div>
                </div>

                {/* 14 POs Full Table with Semester Breakdown */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-4">Program Outcome &amp; Title</th>
                        <th className="py-3 px-4">Sem 1 Contrib</th>
                        <th className="py-3 px-4">Sem 2 Contrib</th>
                        <th className="py-3 px-4">Sem 3 Contrib</th>
                        <th className="py-3 px-4">PO Attainment % &amp; Score</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Contributing Curriculum Courses</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedEntity.data.programOutcomes?.outcomes?.map((po: any) => (
                        <tr key={po.code} className="hover:bg-slate-50 transition">
                          <td className="py-3.5 px-4 max-w-sm">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded font-black text-xs font-semibold bg-[#233876] text-white">
                                {po.code}
                              </span>
                              <span className="font-extrabold text-slate-900">{po.title}</span>
                            </div>
                            <p className="text-xs font-semibold text-slate-500 mt-1 line-clamp-2 leading-relaxed">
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
                              <span className="text-xs font-bold text-slate-400">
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
                            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold ${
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
                                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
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
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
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
                                      <span className="px-1 py-0.2 rounded text-xs font-black bg-rose-200 text-rose-950 border border-rose-300">
                                        GAP
                                      </span>
                                    ) : (
                                      <span className="text-xs font-bold text-emerald-700/90 font-medium">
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
      {/* 4. CASE B: FACULTY 360° TEACHING & MULTI-SECTION PORTFOLIO    */}
      {/* ============================================================= */}
      {selectedEntity?.type === 'FACULTY' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          
          {/* Back button & Faculty Header */}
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
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#F15A24] text-xs font-black border border-orange-200">
                    <UserCheck className="w-3 h-3 text-[#F15A24]" />
                    <span>{selectedEntity.data.faculty.designation}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    {selectedEntity.data.faculty.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Email: <span className="font-bold text-slate-800">{selectedEntity.data.faculty.email}</span> • Dept: <span className="font-bold text-slate-800">{selectedEntity.data.faculty.department}</span>
                  </p>
                </div>
              </div>

              {/* Faculty Key Metrics */}
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-right">
                  <div className="text-xs font-bold text-slate-600 uppercase font-bold">Active Sections</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.faculty.activeCoursesCount} Sections
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-xs font-bold text-emerald-800 uppercase">Course Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.faculty.combinedCourseAttainment}
                  </div>
                </div>
              </div>
            </div>

            {/* MULTI-SECTION COMBINED PERFORMANCE HIGHLIGHT CARD */}
            {selectedEntity.data.multiSectionSummary && (
              <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-[#233876] uppercase tracking-wider">
                      Multi-Section Aggregated Teaching Load
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-black bg-emerald-700 text-white">
                      Benchmark Met
                    </span>
                  </div>
                  <div className="text-sm font-extrabold text-slate-900">
                    {selectedEntity.data.multiSectionSummary.courseCode} — {selectedEntity.data.multiSectionSummary.courseName}
                  </div>
                  <div className="text-xs text-slate-600">
                    Sections Taught: <span className="font-bold text-slate-900">{selectedEntity.data.multiSectionSummary.sectionsTaught.join(' & ')}</span> • Total Cohort: <span className="font-bold text-slate-900">{selectedEntity.data.multiSectionSummary.totalStudents} Students</span>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs font-bold text-slate-600 uppercase font-bold">Combined Score</div>
                    <div className="text-2xl font-black text-emerald-800">
                      {selectedEntity.data.multiSectionSummary.combinedAttainmentScore}%
                    </div>
                  </div>
                  <div className="text-right border-l border-blue-200 pl-4">
                    <div className="text-xs font-bold text-slate-600 uppercase font-bold">Target</div>
                    <div className="text-2xl font-black text-slate-600">
                      {selectedEntity.data.multiSectionSummary.nbaBenchmark}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION-BY-SECTION CURRENT OFFERINGS */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Current Term Offerings (AY 2026–2027 • Spring Semester)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedEntity.data.currentOfferings?.map((offering: any) => (
                  <div
                    key={offering.offeringId}
                    className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-black text-xs text-slate-900">
                        {offering.courseCode} • {offering.section}
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        {offering.overallAttainment}% Met
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-800">
                      {offering.courseName}
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-xs font-semibold">
                      <div>
                        <span className="text-slate-400 block text-xs font-semibold">Students</span>
                        <span className="font-bold text-slate-700">{offering.studentCount}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-xs font-semibold">Direct Exam</span>
                        <span className="font-bold text-slate-700">{offering.directScore}%</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-xs font-semibold">Marks Status</span>
                        <span className="font-bold text-emerald-700">100% Synced</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* HISTORICAL TEACHING PORTFOLIO TABLE */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Previous Semesters Teaching History &amp; CO Attainments
                </h3>
                <span className="text-xs font-semibold text-slate-400 font-medium">Longitudinal Accreditation Record</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">Academic Term</th>
                      <th className="py-3 px-4">Course &amp; Title</th>
                      <th className="py-3 px-4">Section</th>
                      <th className="py-3 px-4">Students</th>
                      <th className="py-3 px-4">Direct (80%)</th>
                      <th className="py-3 px-4">Indirect (20%)</th>
                      <th className="py-3 px-4">Overall Score</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {selectedEntity.data.historicalOfferings?.map((hist: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50 transition">
                        <td className="py-3 px-4 font-bold text-slate-900">{hist.academicYear}</td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800">{hist.courseCode}</div>
                          <div className="text-xs font-semibold text-slate-500">{hist.courseName}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.section}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.studentCount}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.directScore}%</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.indirectScore}%</td>
                        <td className="py-3 px-4 font-black text-slate-900">
                          {hist.overallScore} / 3.0
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold ${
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
      {/* 5. DEFAULT DEPARTMENT VIEW: 4 CORE VITAL METRIC TILES         */}
      {/* ============================================================= */}
      {!selectedEntity && (
        <div className="space-y-8">
          
          {/* ======================================================== */}
          {/* 4 DYNAMIC DEPARTMENT OBE VITAL METRIC CARDS              */}
          {/* ======================================================== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            
            {/* Tile 1: Active Cohort & Sections */}
            <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Student Cohort</span>
                <span className="p-2.5 rounded-xl bg-blue-50 text-[#233876]">
                  <Users className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {activeDept.metrics.cohort.split(' ')[0]} <span className="text-lg font-bold text-slate-500">Students</span>
                </div>
                <div className="text-xs text-slate-600 font-medium mt-1">
                  Enrolled across {activeDept.metrics.sections}
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-700 font-semibold">{activeDept.metrics.activeCourses}</span>
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                  CIA Active
                </span>
              </div>
            </div>

            {/* Tile 2: Department Average CO Attainment */}
            <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Dept Attainment</span>
                <span className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
                  <BarChart4 className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-black text-slate-900 tracking-tight flex items-baseline gap-2">
                  <span>{activeDept.metrics.deptAttainment}</span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    +1.7% Above Target
                  </span>
                </div>
                <div className="text-xs text-slate-600 font-medium mt-1">
                  NBA Benchmark Target: 80.0%
                </div>
              </div>

              {/* Visual Benchmark Gauge Bar */}
              <div className="mt-3 space-y-1">
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, parseFloat(activeDept.metrics.deptAttainment))}%` }}
                  />
                  {/* Target line at 80% */}
                  <div 
                    className="absolute top-0 bottom-0 w-0.5 bg-slate-800 z-10"
                    style={{ left: '80%' }}
                    title="NBA Target Threshold: 80.0%"
                  />
                </div>
                <div className="flex justify-between text-xs font-semibold text-slate-600 font-semibold pt-0.5">
                  <span>0%</span>
                  <span className="text-slate-700 font-bold">Target: 80%</span>
                  <span>100%</span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">{activeDept.metrics.targetMet}</span>
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Criterion Met</span>
                </span>
              </div>
            </div>

            {/* Tile 3: CO-PO Matrix Compliance */}
            <div className="bg-white rounded-2xl border-t-4 border-t-blue-600 border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">NBA SAR Criterion 3</span>
                <span className="p-2.5 rounded-xl bg-blue-50 text-blue-700">
                  <ShieldCheck className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-black text-slate-900 tracking-tight">
                  {activeDept.metrics.matrixStatus}
                </div>
                <div className="text-xs text-slate-600 font-medium mt-1">
                  12 POs &amp; 2 PSOs Fully Articulated
                </div>
              </div>

              {/* 100% Full Bar */}
              <div className="mt-3 space-y-1">
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full w-full" />
                </div>
                <div className="flex justify-between text-xs font-semibold text-blue-700 font-bold pt-0.5">
                  <span>Tier-I Washington Accord Validated</span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 font-medium">{activeDept.metrics.totalCredits}</span>
                <span className="text-blue-800 font-bold bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                  Audit Ready
                </span>
              </div>
            </div>

            {/* Tile 4: Continuous Quality Improvement (CQI) Alerts */}
            <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border-x border-b border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">CQI Remediation Alerts</span>
                <span className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                  <AlertTriangle className="w-5 h-5" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-3xl font-black text-amber-700 tracking-tight flex items-baseline gap-2">
                  <span>{activeDept.metrics.cqiGaps}</span>
                  <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    Action Required
                  </span>
                </div>
                <div className="text-xs text-slate-700 font-semibold mt-1 truncate" title={activeDept.metrics.cqiDetail}>
                  {activeDept.metrics.cqiDetail}
                </div>
              </div>

              {/* Progress Bar for Remedial Gaps */}
              <div className="mt-3 space-y-1">
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                  <div className="bg-amber-500 h-full rounded-full w-[77.2%]" />
                  <div className="absolute top-0 bottom-0 w-0.5 bg-slate-800 z-10" style={{ left: '80%' }} />
                </div>
                <div className="flex justify-between text-xs font-semibold text-amber-700 font-bold pt-0.5">
                  <span>Attainment: 77.2%</span>
                  <span>Target: 80%</span>
                </div>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500">Continuous Quality</span>
                <button
                  onClick={() => handleOpenDirectiveFor('CS303', 'Section D', 'Prof. Vikram Joshi')}
                  className="text-[#F15A24] font-extrabold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <span>Issue Directive</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* 6. HOD WORKSPACE 4-TAB NAVIGATION BAR                    */}
          {/* ======================================================== */}
          <div className="flex items-center gap-2 border-b-2 border-slate-200 overflow-x-auto scrollbar-none">
            
            {/* Tab 1: Faculty Roster */}
            <button
              onClick={() => setHodTab('faculties')}
              className={`pb-3.5 px-4 text-sm font-extrabold flex items-center gap-2.5 border-b-2 -mb-[2px] transition whitespace-nowrap cursor-pointer ${
                hodTab === 'faculties'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/40 rounded-t-xl'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
              }`}
            >
              <Users className={`w-4 h-4 ${hodTab === 'faculties' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>Faculty Teaching &amp; Student CO Roster</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                hodTab === 'faculties'
                  ? 'bg-[#F15A24] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {activeDept.faculties.length}
              </span>
            </button>

            {/* Tab 2: Course Attainment Ledger */}
            <button
              onClick={() => setHodTab('courses')}
              className={`pb-3.5 px-4 text-sm font-extrabold flex items-center gap-2.5 border-b-2 -mb-[2px] transition whitespace-nowrap cursor-pointer ${
                hodTab === 'courses'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/40 rounded-t-xl'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
              }`}
            >
              <BookOpen className={`w-4 h-4 ${hodTab === 'courses' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>Course Outcome Attainment &amp; CQI Ledger</span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                hodTab === 'courses'
                  ? 'bg-[#F15A24] text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}>
                {activeDept.courses.length}
              </span>
            </button>

            {/* Tab 3: At-Risk Students Watchlist */}
            <button
              onClick={() => setHodTab('at_risk')}
              className={`pb-3.5 px-4 text-sm font-extrabold flex items-center gap-2.5 border-b-2 -mb-[2px] transition whitespace-nowrap cursor-pointer ${
                hodTab === 'at_risk'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/40 rounded-t-xl'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
              }`}
            >
              <AlertTriangle className={`w-4 h-4 ${hodTab === 'at_risk' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>At-Risk Students &amp; Early Intervention</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-amber-500 text-white">
                {atRiskStudents.length} Flagged
              </span>
            </button>

            {/* Tab 4: NBA Criterion 3 Compliance Matrix */}
            <button
              onClick={() => setHodTab('nba_matrix')}
              className={`pb-3.5 px-4 text-sm font-extrabold flex items-center gap-2.5 border-b-2 -mb-[2px] transition whitespace-nowrap cursor-pointer ${
                hodTab === 'nba_matrix'
                  ? 'border-[#F15A24] text-[#F15A24] bg-orange-50/40 rounded-t-xl'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl'
              }`}
            >
              <Award className={`w-4 h-4 ${hodTab === 'nba_matrix' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>NBA SAR Criterion 3 Compliance Matrix</span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#233876] text-white">
                Tier-I
              </span>
            </button>

          </div>

          {/* ======================================================== */}
          {/* TAB 1: FACULTIES TEACHING & SECTION ALLOCATION ROSTER   */}
          {/* ======================================================== */}
          {hodTab === 'faculties' && (
            <div className="space-y-6">
              
              {/* Header Guidance & Filter Controls */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#233876] text-white text-xs font-bold tracking-wider uppercase">
                      HOD Supervisory Ledger
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {activeDept.name} • Faculty Section Teaching Assignments
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-3xl">
                    Live roster of faculty members reporting to <strong className="text-slate-900">{activeDept.hodName}</strong>. Inspect assigned sections, student counts attaining $\ge 60\%$ Course Outcomes, and continuous internal evaluation scores.
                  </p>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                  <span className="text-xs font-bold text-slate-500">Filter:</span>
                  <button
                    onClick={() => setFacultyFilter('ALL')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition border cursor-pointer ${
                      facultyFilter === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    All Faculty ({activeDept.faculties.length})
                  </button>
                  <button
                    onClick={() => setFacultyFilter('MET')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition border cursor-pointer ${
                      facultyFilter === 'MET'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-emerald-800 border-slate-200 hover:bg-emerald-50'
                    }`}
                  >
                    Target Met (≥80%)
                  </button>
                  <button
                    onClick={() => setFacultyFilter('GAP')}
                    className={`px-3 py-1.5 rounded-xl font-bold transition border cursor-pointer ${
                      facultyFilter === 'GAP'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-white text-amber-800 border-slate-200 hover:bg-amber-50'
                    }`}
                  >
                    CQI Action Alert
                  </button>
                </div>
              </div>

              {/* FACULTY CARDS WITH HIGH READABILITY */}
              <div className="space-y-6">
                {filteredFaculties.map((faculty) => (
                  <div 
                    key={faculty.id}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden transition hover:border-slate-300"
                  >
                    {/* Faculty Profile Banner */}
                    <div className="p-6 bg-slate-50/70 border-b border-slate-200/90 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                      
                      {/* Left: Identity */}
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#233876] text-white flex items-center justify-center font-black text-xl shadow-xs shrink-0">
                          {faculty.name.split(' ').map(n => n[0]).filter(Boolean).slice(0, 2).join('')}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-black text-slate-900">{faculty.name}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#233876] text-xs font-bold border border-blue-200">
                              {faculty.designation}
                            </span>
                            <span className="text-xs font-mono font-bold text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                              {faculty.empId}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-medium text-slate-600">
                            {faculty.specialization} • <span className="font-semibold text-slate-700">{faculty.experience}</span>
                          </p>
                          <div className="text-xs text-slate-500">
                            Official Email: <span className="font-mono text-slate-900 font-bold">{faculty.email}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Key Performance Summary Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                        
                        {/* Direct CIE/SEE */}
                        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-center min-w-[100px] shadow-2xs">
                          <span className="text-xs font-bold uppercase text-slate-500 block">Direct (80%)</span>
                          <span className="text-base font-black text-slate-900">{faculty.directScore}%</span>
                        </div>

                        {/* Indirect Student Exit Feedback */}
                        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-center min-w-[100px] shadow-2xs">
                          <span className="text-xs font-bold uppercase text-slate-500 block">Indirect (20%)</span>
                          <span className="text-base font-black text-slate-900">{faculty.indirectScore}%</span>
                        </div>

                        {/* Student Rating */}
                        <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-center min-w-[100px] shadow-2xs">
                          <span className="text-xs font-bold uppercase text-slate-500 block">Rating</span>
                          <span className="text-base font-black text-amber-700 flex items-center justify-center gap-1">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                            {faculty.rating}
                          </span>
                        </div>

                        {/* Final Status */}
                        <div className={`rounded-xl px-4 py-2.5 border text-center min-w-[120px] shadow-2xs ${
                          faculty.status === 'MET'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                            : 'bg-amber-50 text-amber-900 border-amber-300'
                        }`}>
                          <span className="text-xs font-extrabold uppercase block tracking-wider">
                            {faculty.status === 'MET' ? 'Final: MET' : 'Final: GAP'}
                          </span>
                          <span className="text-base font-black">{faculty.overallScore}%</span>
                        </div>

                      </div>

                    </div>

                    {/* Classes & Assigned Sections List */}
                    <div className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#F15A24]" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                            Assigned Courses, Sections &amp; Outcome Attainment ({faculty.classes.length} Offerings)
                          </h4>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                          NBA Washington Accord Criteria 3 &amp; 4 Audit
                        </span>
                      </div>

                      <div className="space-y-4">
                        {faculty.classes.map((cls) => {
                          const isExpanded = expandedClassCo === cls.id;
                          return (
                            <div 
                              key={cls.id}
                              className="rounded-xl border border-slate-200 p-5 space-y-4 hover:border-slate-300 transition bg-white"
                            >
                              {/* Class Row Header */}
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <span className="font-black text-slate-900 text-base">
                                      {cls.courseCode} — {cls.courseName}
                                    </span>
                                    <span className="px-3 py-1 rounded-full bg-[#233876] text-white text-xs font-bold">
                                      {cls.section}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-md text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                      {cls.type}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 pt-0.5">
                                    <span className="flex items-center gap-1 font-medium">
                                      <Building className="w-3.5 h-3.5 text-slate-400" />
                                      {cls.room}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1 font-medium">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      {cls.schedule}
                                    </span>
                                    <span>•</span>
                                    <span className="font-bold text-slate-800">
                                      Cohort: {cls.enrolled} Students Enrolled
                                    </span>
                                  </div>
                                </div>

                                {/* Status & Directive Action */}
                                <div className="flex flex-wrap items-center gap-3">
                                  <div className="text-right">
                                    <div className="text-xs font-semibold text-slate-500">Class Average</div>
                                    <div className="text-base font-black text-slate-900">{cls.classAvgScore}%</div>
                                  </div>
                                  
                                  <span className={`px-3 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 ${
                                    cls.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                      : 'bg-amber-50 text-amber-800 border-amber-300'
                                  }`}>
                                    {cls.status === 'MET' ? (
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    ) : (
                                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                                    )}
                                    <span>{cls.status === 'MET' ? 'BENCHMARK MET' : 'CQI GAP'}</span>
                                  </span>

                                  {cls.status === 'GAP' && (
                                    <button
                                      onClick={() => handleOpenDirectiveFor(cls.courseCode, cls.section, faculty.name)}
                                      className="px-3 py-1.5 rounded-xl bg-[#F15A24] text-white text-xs font-bold hover:bg-[#D94F1E] transition shadow-xs cursor-pointer flex items-center gap-1.5"
                                    >
                                      <Send className="w-3.5 h-3.5" />
                                      <span>Issue Directive</span>
                                    </button>
                                  )}
                                </div>

                              </div>

                              {/* Student Attainment Progress Bar */}
                              <div className="bg-slate-50 rounded-xl border border-slate-200/80 p-4 space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs sm:text-sm">
                                  <div className="font-extrabold text-slate-900 flex items-center gap-2">
                                    <Target className="w-4 h-4 text-[#F15A24]" />
                                    <span>Students Attained CO Benchmark (≥ 60% Raw Score):</span>
                                    <span className="font-black text-slate-950 underline decoration-[#F15A24] underline-offset-4">
                                      {cls.attainedCount} / {cls.enrolled} Students ({cls.attainedPercent}%)
                                    </span>
                                  </div>
                                  <div className="text-xs font-bold text-slate-600">
                                    Variance: <span className="font-mono text-slate-900">{cls.variance}</span>
                                  </div>
                                </div>

                                {/* Visual Progress Bar with Threshold Marker */}
                                <div className="h-3 w-full bg-slate-200/80 rounded-full overflow-hidden relative">
                                  <div 
                                    className={`h-full transition-all duration-500 rounded-full ${
                                      cls.status === 'MET' ? 'bg-[#233876]' : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${Math.min(100, cls.attainedPercent)}%` }}
                                  />
                                </div>
                              </div>

                              {/* Action to Toggle Detailed Breakdown */}
                              <div className="flex items-center justify-between pt-1">
                                <button
                                  onClick={() => setExpandedClassCo(isExpanded ? null : cls.id)}
                                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#F15A24] hover:underline cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronUp className="w-4 h-4 text-[#F15A24]" />
                                      <span>Hide Detailed CO1–CO5 Student Attainment</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-4 h-4 text-[#F15A24]" />
                                      <span>Inspect Detailed Student Counts for Each Course Outcome ({cls.cos.length} COs)</span>
                                    </>
                                  )}
                                </button>

                                <span className="text-xs font-semibold text-slate-500">
                                  {cls.remarks.includes('CQI') ? '⚠️ Remediation Directive Recommended' : '✓ Standard Continuous Evaluation'}
                                </span>
                              </div>

                              {/* Detailed CO Breakdown Table (Expanded with High Readability) */}
                              {isExpanded && (
                                <div className="bg-slate-50/90 rounded-xl border border-slate-200 p-5 space-y-4 animate-in fade-in duration-200">
                                  <div className="text-xs font-black uppercase text-slate-800 tracking-wider flex items-center justify-between border-b border-slate-200 pb-2">
                                    <span>Course Outcomes Competency &amp; Student Attainment Breakdown</span>
                                    <span className="text-slate-500 font-semibold">Passing Threshold: $\ge$ 60%</span>
                                  </div>

                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                                    {cls.cos.map((co) => (
                                      <div 
                                        key={co.code}
                                        className="bg-white rounded-xl border border-slate-200 p-4 space-y-2 shadow-2xs hover:border-slate-300 transition"
                                      >
                                        <div className="flex items-center justify-between">
                                          <span className="font-black text-[#233876] text-sm">{co.code}</span>
                                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 text-xs font-bold border border-blue-200">
                                            {co.bloom}
                                          </span>
                                        </div>
                                        <p className="text-xs font-medium text-slate-700 line-clamp-2" title={co.title}>
                                          {co.title}
                                        </p>
                                        <div className="pt-2 border-t border-slate-100 space-y-1">
                                          <div className="flex justify-between text-xs">
                                            <span className="text-slate-500 font-medium">Attained:</span>
                                            <span className="font-bold text-slate-900">{co.attainedCount} / {co.totalStudents}</span>
                                          </div>
                                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                            <div 
                                              className={`h-full rounded-full ${co.status === 'MET' ? 'bg-emerald-500' : 'bg-rose-500'}`}
                                              style={{ width: `${co.attainedPercent}%` }}
                                            />
                                          </div>
                                          <div className="flex justify-between items-center pt-1 text-xs">
                                            <span className="font-extrabold text-slate-800">{co.attainedPercent}%</span>
                                            <span className={`px-2 py-0.5 rounded text-xs font-black ${
                                              co.status === 'MET'
                                                ? 'bg-emerald-100 text-emerald-800'
                                                : 'bg-rose-100 text-rose-800'
                                            }`}>
                                              {co.status === 'MET' ? 'MET' : 'GAP'}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>

                                  {/* HOD Continuous Quality Improvement (CQI) Remark */}
                                  <div className="pt-2 border-t border-slate-200 text-xs">
                                    <span className="font-black text-slate-900 mr-1.5">HOD Observation &amp; CQI Mandate:</span>
                                    <span className="text-slate-700 font-medium">{cls.remarks}</span>
                                  </div>
                                </div>
                              )}

                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                ))}
              </div>

            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 2: COURSE OUTCOME ATTAINMENT & CQI ANALYSIS LEDGER  */}
          {/* ======================================================== */}
          {hodTab === 'courses' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    {activeDept.name} • Course Outcome Attainment &amp; CQI Analysis Ledger
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Continuous internal evaluation (80% Direct CIE/SEE) combined with 20% indirect student survey feedback.
                  </p>
                </div>

                {/* Course Filters */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCourseFilter('ALL')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      courseFilter === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    All Courses ({activeDept.courses.length})
                  </button>
                  <button
                    onClick={() => setCourseFilter('MET')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      courseFilter === 'MET'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    Target Met (4)
                  </button>
                  <button
                    onClick={() => setCourseFilter('GAP')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      courseFilter === 'GAP'
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    CQI Gaps (1)
                  </button>
                </div>
              </div>

              {/* High-Readability Data Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1000px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                      <th className="py-3.5 px-4">Course &amp; Code</th>
                      <th className="py-3.5 px-4">Course Lead / Faculty</th>
                      <th className="py-3.5 px-4">Direct (80%)</th>
                      <th className="py-3.5 px-4">Indirect (20%)</th>
                      <th className="py-3.5 px-4 min-w-[170px]">Final vs Target (80%)</th>
                      <th className="py-3.5 px-4">NBA Status</th>
                      <th className="py-3.5 px-4">CQI Improvement Action</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredCourses.map((item) => (
                      <tr key={item.code} className="hover:bg-slate-50/80 transition">
                        <td className="py-4 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-[#233876]">{item.code}</span>
                            <span className="px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-600">
                              {item.credits} Cr
                            </span>
                          </div>
                          <div className="text-xs font-medium text-slate-600 mt-0.5">{item.name}</div>
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-800 text-xs sm:text-sm">
                          {item.faculty}
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-700">{item.direct}%</td>
                        <td className="py-4 px-4 font-bold text-slate-700">{item.indirect}%</td>
                        
                        {/* Final Attainment Visual Gauge */}
                        <td className="py-4 px-4">
                          <div className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-extrabold">
                              <span className={item.status === 'MET' ? 'text-emerald-700 font-black' : 'text-amber-700 font-black'}>
                                {item.final}%
                              </span>
                              <span className="text-slate-600 font-semibold text-xs font-semibold">
                                Target: {item.target}%
                              </span>
                            </div>
                            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden relative">
                              <div 
                                className={`h-full rounded-full transition-all duration-500 ${
                                  item.status === 'MET' ? 'bg-emerald-500' : 'bg-amber-500'
                                }`}
                                style={{ width: `${Math.min(item.final, 100)}%` }}
                              />
                              <div 
                                className="absolute top-0 bottom-0 w-0.5 bg-slate-800 z-10" 
                                style={{ left: `${item.target}%` }}
                                title="Target: 80%" 
                              />
                            </div>
                            <div className="text-xs font-semibold font-semibold text-slate-500">
                              {item.status === 'MET' ? (
                                <span className="text-emerald-700">+{((item.final - item.target)).toFixed(1)}% Margin</span>
                              ) : (
                                <span className="text-amber-700">-{((item.target - item.final)).toFixed(1)}% Gap</span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Status Badge */}
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                            item.status === 'MET'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-50 text-amber-900 border border-amber-300'
                          }`}>
                            {item.status === 'MET' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>BENCHMARK MET</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                <span>GAP DETECTED</span>
                              </>
                            )}
                          </span>
                        </td>

                        {/* CQI Action Plan */}
                        <td className="py-4 px-4 text-xs font-medium text-slate-700 max-w-sm">
                          {item.cqi}
                        </td>

                        {/* Action Trigger */}
                        <td className="py-4 px-4 text-right">
                          {item.status === 'GAP' ? (
                            <button
                              onClick={() => handleOpenDirectiveFor(item.code, 'Section D', item.faculty)}
                              className="px-3 py-1.5 rounded-xl bg-[#F15A24] text-white font-bold text-xs hover:bg-[#D94F1E] shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Remediate</span>
                            </button>
                          ) : (
                            <Link
                              href="/co-attainment"
                              className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-xs hover:bg-slate-200 cursor-pointer inline-flex items-center gap-1"
                            >
                              <span>Inspect</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 3: AT-RISK STUDENTS & EARLY INTERVENTION WATCHLIST    */}
          {/* ======================================================== */}
          {hodTab === 'at_risk' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                    <span>Early Academic Warning System</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    Under-Performing &amp; At-Risk Student Cohort Watchlist
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Students currently scoring below the 60% Course Outcome threshold in continuous internal evaluation (CIA) or with attendance below 75%.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setAtRiskStudents(prev => prev.map(s => ({ ...s, remedialStatus: 'CLINIC_SCHEDULED' })));
                      showToast('Remedial problem clinics scheduled for all flagged students.');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Schedule Mass Problem Clinic</span>
                  </button>
                </div>
              </div>

              {/* 3 Summary Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 flex items-center gap-3">
                  <AlertOctagon className="w-6 h-6 text-amber-600 shrink-0" />
                  <div>
                    <div className="text-sm font-black">{atRiskStudents.length} Students Flagged</div>
                    <div className="text-xs text-amber-700">Identified with Course Outcome gaps</div>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 flex items-center gap-3">
                  <Target className="w-6 h-6 text-slate-500 shrink-0" />
                  <div>
                    <div className="text-sm font-black">Passing Threshold: ≥ 60%</div>
                    <div className="text-xs text-slate-500">Continuous Internal Assessment</div>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 flex items-center gap-3">
                  <Calendar className="w-6 h-6 text-blue-600 shrink-0" />
                  <div>
                    <div className="text-sm font-black">Remedial Action Available</div>
                    <div className="text-xs text-blue-700">6-Hour Problem Clinics Mandated</div>
                  </div>
                </div>
              </div>

              {/* At-Risk Students Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b-2 border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                      <th className="py-3.5 px-4">Student Name &amp; UID</th>
                      <th className="py-3.5 px-4">Section</th>
                      <th className="py-3.5 px-4">Course &amp; Lagging Outcome</th>
                      <th className="py-3.5 px-4">CIA Raw Score (Pass: 60%)</th>
                      <th className="py-3.5 px-4">Attendance</th>
                      <th className="py-3.5 px-4">Remedial Status</th>
                      <th className="py-3.5 px-4 text-right">HOD Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {atRiskStudents.map((student) => (
                      <tr key={student.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-4 px-4 font-bold text-slate-900">
                          <div className="font-black text-sm">{student.name}</div>
                          <div className="text-xs text-slate-500 font-mono font-semibold">UID: {student.uid}</div>
                        </td>
                        <td className="py-4 px-4 font-bold text-slate-700">{student.section}</td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">{student.courseCode} — {student.courseName}</div>
                          <div className="inline-block mt-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {student.laggingCo}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-black text-rose-700 text-sm">
                            {student.currentMarks} / {student.totalMarks} <span className="text-xs text-slate-500">({((student.currentMarks/student.totalMarks)*100).toFixed(1)}%)</span>
                          </div>
                          <div className="w-28 bg-slate-100 h-2 rounded-full overflow-hidden mt-1.5">
                            <div 
                              className="bg-rose-500 h-full rounded-full" 
                              style={{ width: `${(student.currentMarks/student.totalMarks)*100}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`px-2.5 py-1 rounded-lg font-black text-xs ${
                            student.attendancePercent < 75
                              ? 'bg-rose-50 text-rose-800 border border-rose-200'
                              : 'bg-slate-100 text-slate-800'
                          }`}>
                            {student.attendancePercent}% {student.attendancePercent < 75 && '(<75% Min)'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold ${
                            student.remedialStatus === 'CLINIC_SCHEDULED'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-50 text-amber-800 border border-amber-300'
                          }`}>
                            {student.remedialStatus === 'CLINIC_SCHEDULED' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                <span>Clinic Dispatched</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5 text-amber-600" />
                                <span>Action Pending</span>
                              </>
                            )}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          <button
                            onClick={() => {
                              setAtRiskStudents(prev => prev.map(s => s.id === student.id ? { ...s, remedialStatus: 'CLINIC_SCHEDULED' } : s));
                              showToast(`Remedial clinic assigned for ${student.name} (${student.uid}).`);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 font-bold text-xs transition cursor-pointer shadow-2xs"
                          >
                            Assign Clinic
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>
          )}

          {/* ======================================================== */}
          {/* TAB 4: NBA SAR CRITERION 3 COMPLIANCE MATRIX             */}
          {/* ======================================================== */}
          {hodTab === 'nba_matrix' && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#233876] text-xs font-bold border border-blue-200 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#233876]" />
                    <span>Washington Accord NBA Tier-I Self Assessment Report</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900">
                    Criterion 3: Course Outcomes &amp; Program Outcomes Compliance
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Executive summary of program outcomes attainment and continuous improvement records ready for external peer inspection.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleExportSarDossier}
                    className="px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Official SAR Dossier</span>
                  </button>
                </div>
              </div>

              {/* 3 Sub-Criterion Breakdown Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Criterion 3.1</span>
                    <span className="px-2.5 py-0.5 rounded text-xs font-black bg-emerald-100 text-emerald-800">100% Compliant</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">Course Outcomes &amp; Correlation to POs/PSOs</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    All curriculum course syllabi define 4 to 5 measurable COs mapped to PO1-PO12 using 3-level Bloom rubrics.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Criterion 3.2</span>
                    <span className="px-2.5 py-0.5 rounded text-xs font-black bg-emerald-100 text-emerald-800">81.7% Avg Attainment</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">Attainment of Course Outcomes</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Calculated using 80% Direct CIE/SEE marks and 20% indirect student exit feedback against the 80.0% benchmark.
                  </p>
                </div>

                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase">Criterion 3.3</span>
                    <span className="px-2.5 py-0.5 rounded text-xs font-black bg-blue-100 text-[#233876]">Grade A Ready</span>
                  </div>
                  <div className="text-sm font-black text-slate-900">Attainment of Program Outcomes</div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    All 12 POs and 2 PSOs have verified matrix weights, with 13 out of 14 outcomes meeting the target threshold.
                  </p>
                </div>
              </div>

              {/* Complete Program Outcomes Rollup Table */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider">
                    Program Outcomes (PO1–PO12 &amp; PSO1–PSO2) Department Attainment Rollup
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">Benchmark Target: 80.0% (Level 3 Attainment)</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b-2 border-slate-200 text-xs font-black uppercase tracking-wider text-slate-600 bg-slate-50">
                        <th className="py-3 px-3.5">Outcome Code</th>
                        <th className="py-3 px-3.5">Graduate Attribute Title</th>
                        <th className="py-3 px-3.5">Target</th>
                        <th className="py-3 px-3.5 min-w-[150px]">Attained %</th>
                        <th className="py-3 px-3.5">Attainment Level</th>
                        <th className="py-3 px-3.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {[
                        { code: 'PO1', title: 'Engineering Knowledge', target: 80.0, attained: 84.5, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO2', title: 'Problem Analysis', target: 80.0, attained: 82.1, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO3', title: 'Design & Development of Solutions', target: 80.0, attained: 81.3, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO4', title: 'Conduct Investigations of Complex Problems', target: 80.0, attained: 80.8, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO5', title: 'Modern Tool Usage', target: 80.0, attained: 86.2, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO6', title: 'The Engineer and Society', target: 80.0, attained: 81.0, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO7', title: 'Environment and Sustainability', target: 80.0, attained: 83.4, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO8', title: 'Ethics', target: 80.0, attained: 88.0, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO9', title: 'Individual and Team Work', target: 80.0, attained: 85.5, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO10', title: 'Communication', target: 80.0, attained: 82.0, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PO11', title: 'Project Management & Finance', target: 80.0, attained: 76.5, level: 'Level 2 (Medium)', status: 'GAP' },
                        { code: 'PO12', title: 'Life-long Learning', target: 80.0, attained: 81.8, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PSO1', title: 'Software Architecture & System Design', target: 80.0, attained: 83.0, level: 'Level 3 (High)', status: 'MET' },
                        { code: 'PSO2', title: 'Algorithmic Efficiency & Data Intelligence', target: 80.0, attained: 82.4, level: 'Level 3 (High)', status: 'MET' },
                      ].map((po) => (
                        <tr key={po.code} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-3.5 font-black text-[#233876]">{po.code}</td>
                          <td className="py-3 px-3.5 font-bold text-slate-800">{po.title}</td>
                          <td className="py-3 px-3.5 font-bold text-slate-500">{po.target}%</td>
                          <td className="py-3 px-3.5">
                            <div className="space-y-1">
                              <span className={`font-black ${po.status === 'MET' ? 'text-emerald-700' : 'text-amber-700'}`}>
                                {po.attained}%
                              </span>
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${po.status === 'MET' ? 'bg-emerald-500' : 'bg-amber-500'}`}
                                  style={{ width: `${po.attained}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3.5 font-semibold text-slate-700">{po.level}</td>
                          <td className="py-3.5 px-3.5 text-right">
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${
                              po.status === 'MET'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                                : 'bg-amber-50 text-amber-800 border border-amber-300'
                            }`}>
                              {po.status === 'MET' ? 'MET' : 'GAP'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Official Signoff Block */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-black text-slate-900">Official Institutional Verification Authority:</div>
                  <div className="text-slate-600 mt-0.5">
                    {activeDept.hodName} • {activeDept.hodTitle}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3.5 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 font-black text-xs border border-emerald-300">
                    ✓ Verified for NBA External Evaluation AY 2026-27
                  </span>
                </div>
              </div>

            </div>
          )}

        </div>
      )}

      {/* ============================================================ */}
      {/* 7. MODAL: LOCK DEPARTMENT ATTAINMENT SNAPSHOT                */}
      {/* ============================================================ */}
      {isLockModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#233876]" />
                <h3 className="text-base font-black text-slate-900">
                  {isLocked ? 'NBA Attainment Snapshot Locked' : 'Lock Department Attainment Snapshot'}
                </h3>
              </div>
              <button
                onClick={() => setIsLockModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <p>
                Locking freezes the continuous internal evaluation (CIE) ledger and Course Outcome (CO) attainment scores for <strong>{activeDept.name} (AY 2026-27 Spring Semester)</strong>.
              </p>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Department:</span>
                  <span className="font-bold text-slate-900">{activeDept.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Enrolled Cohort:</span>
                  <span className="font-bold text-slate-900">{activeDept.metrics.cohort} ({activeDept.metrics.sections})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Average Attainment:</span>
                  <span className="font-bold text-emerald-700">{activeDept.metrics.deptAttainment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Verification Authority:</span>
                  <span className="font-bold text-slate-900">{activeDept.hodName}</span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 font-mono text-xs font-semibold">
                  <span className="text-slate-400">Audit Cryptographic Seal:</span>
                  <span className="text-slate-700 font-bold">SHA256:7f9b8c2e...LPU</span>
                </div>
              </div>

              {isLocked ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">
                  ✓ Snapshot locked on {lockTimestamp}. All grade changes now require Dean of Academic Affairs authorization.
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  ⚠️ Note: After locking, faculty grade edits for this term will be sealed and external NBA peer evaluators will read this exact record.
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                onClick={() => setIsLockModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Close
              </button>
              {!isLocked && (
                <button
                  onClick={handleConfirmLock}
                  disabled={isProcessingLock}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#F15A24] hover:bg-[#D94F1E] text-white transition shadow-xs cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isProcessingLock ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Locking Ledger...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Confirm &amp; Lock Snapshot</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================ */}
      {/* 8. MODAL: ISSUE CQI REMEDIAL DIRECTIVE                       */}
      {/* ============================================================ */}
      {isDirectiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-[#F15A24]" />
                <h3 className="text-base font-black text-slate-900">
                  Issue Continuous Quality Improvement (CQI) Directive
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
              <p className="text-slate-500">
                Mandate targeted remedial action for course sections identified with Course Outcome (CO) attainment gaps.
              </p>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Target Course &amp; Section:</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={directiveCourse}
                    onChange={(e) => setDirectiveCourse(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                    placeholder="Course (e.g. CS303)"
                  />
                  <input
                    type="text"
                    value={directiveSection}
                    onChange={(e) => setDirectiveSection(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                    placeholder="Section (e.g. Section D)"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Instructor In-Charge:</label>
                <input
                  type="text"
                  value={directiveFaculty}
                  onChange={(e) => setDirectiveFaculty(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold"
                  placeholder="Faculty Name"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">Mandated Remedial Action Type:</label>
                <select
                  value={directiveActionType}
                  onChange={(e) => setDirectiveActionType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-900 font-bold focus:bg-white focus:outline-none"
                >
                  <option value="6-Hour Remedial Problem Clinic">6-Hour Remedial Problem Clinic</option>
                  <option value="Doubt Clearing Tutorial Sessions">Doubt Clearing Tutorial Sessions</option>
                  <option value="Supplementary Re-assessment Quiz">Supplementary Re-assessment Quiz</option>
                  <option value="Faculty 1-on-1 Mentorship Session">Faculty 1-on-1 Mentorship Session</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">HOD Specific Instructions &amp; Timeline:</label>
                <textarea
                  rows={3}
                  value={directiveNotes}
                  onChange={(e) => setDirectiveNotes(e.target.value)}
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
                    <span>Dispatching...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Dispatch Directive to Faculty</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
