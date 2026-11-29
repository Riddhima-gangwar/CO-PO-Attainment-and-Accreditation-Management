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
  ChevronUp,
  Building,
  Star,
  Target,
  Briefcase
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

  // Multi-Discipline / Course HOD Perspective State
  const [selectedDiscipline, setSelectedDiscipline] = useState<'PHY' | 'CSE' | 'MTH' | 'ECE'>('CSE');
  const [hodTab, setHodTab] = useState<'faculties' | 'courses'>('faculties');
  const [expandedClassCo, setExpandedClassCo] = useState<string | null>('CS301-SecA');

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
        {
          code: 'PHY101',
          name: 'Engineering Physics (Wave Optics & Quantum)',
          faculty: 'Dr. Ramanathan Iyer & Dr. Priya Sharma',
          credits: 4.0,
          direct: 81.1,
          indirect: 85.0,
          final: 81.9,
          target: 80.0,
          status: 'MET',
          cqi: 'Mandatory remedial problem solving for Section D Quantum mechanics rubrics'
        },
        {
          code: 'PHY111',
          name: 'Physics Laboratory & Optical Bench',
          faculty: 'Prof. Sandeep Verma & Dr. Ramanathan Iyer',
          credits: 2.0,
          direct: 89.2,
          indirect: 92.0,
          final: 89.8,
          target: 80.0,
          status: 'MET',
          cqi: 'Excellent hands-on spectrometer calibration; introduce digital diffraction sensors'
        },
        {
          code: 'PHY201',
          name: 'Electromagnetic Theory & Electrodynamics',
          faculty: 'Dr. Neha Gupta',
          credits: 4.0,
          direct: 82.4,
          indirect: 85.0,
          final: 82.9,
          target: 80.0,
          status: 'MET',
          cqi: 'Vector field simulation using computational Jupyter notebooks'
        }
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
                { code: 'CO2', title: 'Lasers, Einstein Coefficients & Fiber Optics', bloom: 'Understand & Apply (L2/L3)', attainedCount: 58, totalStudents: 64, attainedPercent: 90.6, avgScore: 84.8, status: 'MET' },
                { code: 'CO3', title: 'Quantum Mechanics & 1D Schrödinger Wave Equation', bloom: 'Analyze & Evaluate (L4/L5)', attainedCount: 55, totalStudents: 64, attainedPercent: 85.9, avgScore: 81.2, status: 'MET' },
                { code: 'CO4', title: 'Electromagnetic Waves, Maxwell Equations & Poynting Vector', bloom: 'Apply (L3)', attainedCount: 56, totalStudents: 64, attainedPercent: 87.5, avgScore: 83.5, status: 'MET' },
                { code: 'CO5', title: 'Superconductivity & Nanomaterials Synthesis', bloom: 'Evaluate (L5)', attainedCount: 57, totalStudents: 64, attainedPercent: 89.1, avgScore: 85.0, status: 'MET' }
              ],
              remarks: 'Benchmark exceeded comfortably across all continuous internal assessments (CIE).'
            },
            {
              id: 'PHY101-SecB',
              courseCode: 'PHY101',
              courseName: 'Engineering Physics',
              section: 'Section B (B.Tech 1st Year)',
              type: 'Lecture',
              room: 'Block 34 - Hall 403',
              schedule: 'Mon, Wed, Fri (11:00 - 12:00 PM)',
              enrolled: 62,
              attainedCount: 53,
              attainedPercent: 85.5,
              classAvgScore: 81.7,
              status: 'MET',
              variance: '+2.1% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Wave Optics & Interference Phenomena', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 56, totalStudents: 62, attainedPercent: 90.3, avgScore: 84.1, status: 'MET' },
                { code: 'CO2', title: 'Lasers, Einstein Coefficients & Fiber Optics', bloom: 'Understand & Apply (L2/L3)', attainedCount: 54, totalStudents: 62, attainedPercent: 87.1, avgScore: 82.3, status: 'MET' },
                { code: 'CO3', title: 'Quantum Mechanics & 1D Schrödinger Wave Equation', bloom: 'Analyze & Evaluate (L4/L5)', attainedCount: 51, totalStudents: 62, attainedPercent: 82.3, avgScore: 79.5, status: 'MET' },
                { code: 'CO4', title: 'Electromagnetic Waves, Maxwell Equations & Poynting Vector', bloom: 'Apply (L3)', attainedCount: 52, totalStudents: 62, attainedPercent: 83.9, avgScore: 80.6, status: 'MET' },
                { code: 'CO5', title: 'Superconductivity & Nanomaterials Synthesis', bloom: 'Evaluate (L5)', attainedCount: 52, totalStudents: 62, attainedPercent: 83.9, avgScore: 81.4, status: 'MET' }
              ],
              remarks: 'Inter-section variance between Sec A (89.1%) and Sec B (85.5%) is 3.6% (within 5% NBA acceptable bound).'
            },
            {
              id: 'PHY111-BatchP1',
              courseCode: 'PHY111',
              courseName: 'Physics Laboratory',
              section: 'Batch P1 (Practical Hands-on)',
              type: 'Laboratory',
              room: 'Central Physics Lab 102',
              schedule: 'Tuesday (02:00 - 04:00 PM)',
              enrolled: 32,
              attainedCount: 30,
              attainedPercent: 93.8,
              classAvgScore: 88.5,
              status: 'MET',
              variance: '+10.4% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Spectrometer, Newton Rings & Optical Bench Precision', bloom: 'Practical Application (P4)', attainedCount: 31, totalStudents: 32, attainedPercent: 96.9, avgScore: 90.2, status: 'MET' },
                { code: 'CO2', title: 'Hall Effect, Bandgap Estimation & Photodiode Response', bloom: 'Experimental Analysis (P5)', attainedCount: 29, totalStudents: 32, attainedPercent: 90.6, avgScore: 86.8, status: 'MET' }
              ],
              remarks: 'Exceptional laboratory notebook rigor and hands-on optical alignment accuracy.'
            }
          ]
        },
        {
          id: 'fac-phy-02',
          empId: 'LPU-PHY-1088',
          name: 'Dr. Priya Sharma',
          designation: 'Assistant Professor',
          specialization: 'Electrodynamics, Photonics & Nanotechnology',
          experience: '7 Years Academic Experience',
          email: 'priya.sharma@lpu.co.in',
          overallScore: 78.2,
          directScore: 77.2,
          indirectScore: 82.0,
          target: 80.0,
          status: 'GAP',
          rating: 4.2,
          studentSatisfaction: 84,
          classes: [
            {
              id: 'PHY101-SecC',
              courseCode: 'PHY101',
              courseName: 'Engineering Physics',
              section: 'Section C (B.Tech 1st Year)',
              type: 'Lecture',
              room: 'Block 34 - Hall 405',
              schedule: 'Tue, Thu, Sat (09:00 - 10:00 AM)',
              enrolled: 65,
              attainedCount: 54,
              attainedPercent: 83.1,
              classAvgScore: 80.4,
              status: 'MET',
              variance: '-0.3% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Wave Optics & Interference Phenomena', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 58, totalStudents: 65, attainedPercent: 89.2, avgScore: 83.2, status: 'MET' },
                { code: 'CO2', title: 'Lasers, Einstein Coefficients & Fiber Optics', bloom: 'Understand & Apply (L2/L3)', attainedCount: 55, totalStudents: 65, attainedPercent: 84.6, avgScore: 81.0, status: 'MET' },
                { code: 'CO3', title: 'Quantum Mechanics & 1D Schrödinger Wave Equation', bloom: 'Analyze & Evaluate (L4/L5)', attainedCount: 50, totalStudents: 65, attainedPercent: 76.9, avgScore: 77.4, status: 'MET' },
                { code: 'CO4', title: 'Electromagnetic Waves, Maxwell Equations & Poynting Vector', bloom: 'Apply (L3)', attainedCount: 52, totalStudents: 65, attainedPercent: 80.0, avgScore: 79.1, status: 'MET' },
                { code: 'CO5', title: 'Superconductivity & Nanomaterials Synthesis', bloom: 'Evaluate (L5)', attainedCount: 55, totalStudents: 65, attainedPercent: 84.6, avgScore: 81.5, status: 'MET' }
              ],
              remarks: 'Satisfactory course progress. Additional tutorial sessions helped students meet CO1 and CO2 benchmarks.'
            },
            {
              id: 'PHY101-SecD',
              courseCode: 'PHY101',
              courseName: 'Engineering Physics',
              section: 'Section D (B.Tech 1st Year)',
              type: 'Lecture',
              room: 'Block 34 - Hall 406',
              schedule: 'Tue, Thu, Sat (11:00 - 12:00 PM)',
              enrolled: 63,
              attainedCount: 46,
              attainedPercent: 73.0,
              classAvgScore: 74.8,
              status: 'GAP',
              variance: '-10.4% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Wave Optics & Interference Phenomena', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 52, totalStudents: 63, attainedPercent: 82.5, avgScore: 78.0, status: 'MET' },
                { code: 'CO2', title: 'Lasers, Einstein Coefficients & Fiber Optics', bloom: 'Understand & Apply (L2/L3)', attainedCount: 48, totalStudents: 63, attainedPercent: 76.2, avgScore: 74.5, status: 'MET' },
                { code: 'CO3', title: 'Quantum Mechanics & 1D Schrödinger Wave Equation', bloom: 'Analyze & Evaluate (L4/L5)', attainedCount: 38, totalStudents: 63, attainedPercent: 60.3, avgScore: 63.2, status: 'GAP' },
                { code: 'CO4', title: 'Electromagnetic Waves, Maxwell Equations & Poynting Vector', bloom: 'Apply (L3)', attainedCount: 45, totalStudents: 63, attainedPercent: 71.4, avgScore: 71.0, status: 'MET' },
                { code: 'CO5', title: 'Superconductivity & Nanomaterials Synthesis', bloom: 'Evaluate (L5)', attainedCount: 47, totalStudents: 63, attainedPercent: 74.6, avgScore: 73.8, status: 'MET' }
              ],
              remarks: '⚠ CQI GAP ALERT: 25 out of 63 students scored <60% in CO3 (Schrödinger equations). HOD scheduled 6 hours of remedial problem clinics before End-Term examination.'
            }
          ]
        },
        {
          id: 'fac-phy-03',
          empId: 'LPU-PHY-1055',
          name: 'Prof. Sandeep Verma',
          designation: 'Associate Professor',
          specialization: 'Experimental Condensed Matter & Advanced Optics',
          experience: '11 Years Academic Experience',
          email: 'sandeep.verma@lpu.co.in',
          overallScore: 88.2,
          directScore: 87.5,
          indirectScore: 91.0,
          target: 80.0,
          status: 'MET',
          rating: 4.9,
          studentSatisfaction: 98,
          classes: [
            {
              id: 'PHY111-BatchP2P3',
              courseCode: 'PHY111',
              courseName: 'Physics Laboratory',
              section: 'Batch P2 & P3 (Practical Hands-on)',
              type: 'Laboratory',
              room: 'Central Physics Lab 104',
              schedule: 'Wed, Thu (02:00 - 04:00 PM)',
              enrolled: 64,
              attainedCount: 59,
              attainedPercent: 92.2,
              classAvgScore: 89.1,
              status: 'MET',
              variance: '+8.8% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Diffraction Grating & Laser Wavelength Measurement', bloom: 'Practical Application (P4)', attainedCount: 61, totalStudents: 64, attainedPercent: 95.3, avgScore: 91.4, status: 'MET' },
                { code: 'CO2', title: 'Planck Constant Measurement via Photocell Apparatus', bloom: 'Experimental Analysis (P5)', attainedCount: 57, totalStudents: 64, attainedPercent: 89.1, avgScore: 86.8, status: 'MET' }
              ],
              remarks: 'Highest laboratory attainment rate across SCEPS. High praise from NBA review panel.'
            }
          ]
        },
        {
          id: 'fac-phy-04',
          empId: 'LPU-PHY-1102',
          name: 'Dr. Neha Gupta',
          designation: 'Assistant Professor',
          specialization: 'Electromagnetic Field Theory & Mathematical Physics',
          experience: '5 Years Academic Experience',
          email: 'neha.gupta@lpu.co.in',
          overallScore: 82.9,
          directScore: 82.4,
          indirectScore: 85.0,
          target: 80.0,
          status: 'MET',
          rating: 4.6,
          studentSatisfaction: 92,
          classes: [
            {
              id: 'PHY201-SecA',
              courseCode: 'PHY201',
              courseName: 'Electromagnetic Theory',
              section: 'Section A (B.Tech 2nd Year)',
              type: 'Lecture',
              room: 'Block 34 - Room 301',
              schedule: 'Mon, Wed (02:00 - 03:30 PM)',
              enrolled: 58,
              attainedCount: 49,
              attainedPercent: 84.5,
              classAvgScore: 82.6,
              status: 'MET',
              variance: '+1.1% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Vector Calculus & Electrostatic Potential Solutions', bloom: 'Apply (L3)', attainedCount: 51, totalStudents: 58, attainedPercent: 87.9, avgScore: 85.1, status: 'MET' },
                { code: 'CO2', title: 'Poisson & Laplace Equations with Boundary Conditions', bloom: 'Analyze (L4)', attainedCount: 48, totalStudents: 58, attainedPercent: 82.8, avgScore: 81.3, status: 'MET' },
                { code: 'CO3', title: 'Poynting Theorem, Energy Conservation & Guided Waves', bloom: 'Analyze & Apply (L4)', attainedCount: 48, totalStudents: 58, attainedPercent: 82.8, avgScore: 81.4, status: 'MET' }
              ],
              remarks: 'Solid grasp of electrodynamic boundary value problems demonstrated via computational MATLAB rubrics.'
            }
          ]
        }
      ]
    },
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
        activeCourses: '5 Offerings',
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
        { code: 'CS303', name: 'Operating Systems & Systems Prog.', faculty: 'Prof. Vikram Joshi', credits: 4.0, direct: 76.0, indirect: 82.0, final: 77.2, target: 80.0, status: 'GAP', cqi: 'CQI Mandate: Add remedial process scheduling tutorials' },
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
              remarks: 'Strong performance on algorithmic problem solving platforms (LeetCode/CodeChef).'
            },
            {
              id: 'CS301-SecB',
              courseCode: 'CS301',
              courseName: 'Data Structures & Algorithms',
              section: 'Section B (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 202',
              schedule: 'Mon, Wed, Fri (01:00 - 02:00 PM)',
              enrolled: 60,
              attainedCount: 49,
              attainedPercent: 81.7,
              classAvgScore: 81.3,
              status: 'MET',
              variance: '-2.7% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Asymptotic Analysis & Recurrences', bloom: 'Analyze (L4)', attainedCount: 52, totalStudents: 60, attainedPercent: 86.7, avgScore: 83.0, status: 'MET' },
                { code: 'CO2', title: 'Self-Balancing Trees (AVL, Red-Black)', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 48, totalStudents: 60, attainedPercent: 80.0, avgScore: 79.4, status: 'MET' },
                { code: 'CO3', title: 'Dynamic Programming & Greedy Algorithms', bloom: 'Evaluate (L5)', attainedCount: 46, totalStudents: 60, attainedPercent: 76.7, avgScore: 78.1, status: 'MET' },
                { code: 'CO4', title: 'Graph Traversal & Shortest Paths', bloom: 'Apply (L3)', attainedCount: 50, totalStudents: 60, attainedPercent: 83.3, avgScore: 81.5, status: 'MET' }
              ],
              remarks: 'Attainment benchmark met; recommended additional lab session for dynamic programming.'
            }
          ]
        },
        {
          id: 'fac-cse-02',
          empId: 'LPU-CSE-1034',
          name: 'Prof. Vikram Joshi',
          designation: 'Assistant Professor',
          specialization: 'Operating Systems, Concurrency & Kernel Systems',
          experience: '8 Years Academic Experience',
          email: 'vikram.joshi@lpu.co.in',
          overallScore: 77.2,
          directScore: 76.0,
          indirectScore: 82.0,
          target: 80.0,
          status: 'GAP',
          rating: 4.1,
          studentSatisfaction: 81,
          classes: [
            {
              id: 'CS303-SecC',
              courseCode: 'CS303',
              courseName: 'Operating Systems & Systems Prog.',
              section: 'Section C (B.Tech CSE 3rd Sem)',
              type: 'Lecture',
              room: 'Block 32 - Hall 304',
              schedule: 'Tue, Thu (10:00 - 11:30 AM)',
              enrolled: 60,
              attainedCount: 44,
              attainedPercent: 73.3,
              classAvgScore: 74.2,
              status: 'GAP',
              variance: '-8.4% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Process Lifecycle & IPC Mechanisms', bloom: 'Understand (L2)', attainedCount: 48, totalStudents: 60, attainedPercent: 80.0, avgScore: 77.5, status: 'MET' },
                { code: 'CO2', title: 'CPU Scheduling Algorithms & Real-Time Constraints', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 45, totalStudents: 60, attainedPercent: 75.0, avgScore: 73.4, status: 'MET' },
                { code: 'CO3', title: 'Synchronization, Deadlocks & Semaphore Implementation', bloom: 'Evaluate (L5)', attainedCount: 39, totalStudents: 60, attainedPercent: 65.0, avgScore: 68.2, status: 'GAP' },
                { code: 'CO4', title: 'Virtual Memory & Page Replacement Strategies', bloom: 'Analyze (L4)', attainedCount: 44, totalStudents: 60, attainedPercent: 73.3, avgScore: 74.1, status: 'GAP' }
              ],
              remarks: '⚠ CQI GAP: Students showed struggle in POSIX semaphore and memory paging assessments. 2-week bridge clinic assigned.'
            }
          ]
        }
      ]
    },
    MTH: {
      code: 'MTH',
      name: 'Department of Mathematics',
      school: 'School of Chemical Engineering & Physical Sciences (SCEPS)',
      hodName: 'Dr. Anuradha Ramanujan, Ph.D. (ISI / Princeton)',
      hodTitle: 'Head of Department (Mathematics) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-MTH-001',
      metrics: {
        cohort: '280 Students',
        sections: '4 Sections',
        activeCourses: '2 Offerings (MTH101, MTH201)',
        totalCredits: '8 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '85.2%',
        targetMet: '2/2 Courses Met',
        cqiGaps: '0 Course Alerts',
        cqiDetail: 'All sections meeting 80% benchmark'
      },
      courses: [
        { code: 'MTH101', name: 'Engineering Mathematics I (Calculus & Linear Algebra)', faculty: 'Dr. Anuradha Ramanujan', credits: 4.0, direct: 85.0, indirect: 88.0, final: 85.6, target: 80.0, status: 'MET', cqi: 'Excellent matrix diagonalization mastery' },
        { code: 'MTH201', name: 'Probability, Random Processes & Statistics', faculty: 'Prof. K. Venkatesh', credits: 4.0, direct: 84.1, indirect: 87.0, final: 84.7, target: 80.0, status: 'MET', cqi: 'Bayesian inference case studies effective' }
      ],
      faculties: [
        {
          id: 'fac-mth-01',
          empId: 'LPU-MTH-1002',
          name: 'Prof. K. Venkatesh',
          designation: 'Associate Professor',
          specialization: 'Stochastic Processes, Markov Chains & Probability',
          experience: '16 Years Teaching',
          email: 'k.venkatesh@lpu.co.in',
          overallScore: 84.7,
          directScore: 84.1,
          indirectScore: 87.0,
          target: 80.0,
          status: 'MET',
          rating: 4.7,
          studentSatisfaction: 94,
          classes: [
            {
              id: 'MTH201-SecA',
              courseCode: 'MTH201',
              courseName: 'Probability, Random Processes & Statistics',
              section: 'Section A (B.Tech 2nd Year)',
              type: 'Lecture',
              room: 'Block 34 - Room 101',
              schedule: 'Mon, Wed, Fri (08:00 - 09:00 AM)',
              enrolled: 70,
              attainedCount: 61,
              attainedPercent: 87.1,
              classAvgScore: 85.4,
              status: 'MET',
              variance: '+1.9% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Probability Distributions & Central Limit Theorem', bloom: 'Apply (L3)', attainedCount: 63, totalStudents: 70, attainedPercent: 90.0, avgScore: 87.2, status: 'MET' },
                { code: 'CO2', title: 'Markov Chains & Random Walks', bloom: 'Analyze (L4)', attainedCount: 59, totalStudents: 70, attainedPercent: 84.3, avgScore: 83.6, status: 'MET' }
              ],
              remarks: 'Strong computational verification using Python SciPy libraries.'
            }
          ]
        }
      ]
    },
    ECE: {
      code: 'ECE',
      name: 'Department of Electronics & Communication',
      school: 'School of Electronics & Electrical Engineering (SEEE)',
      hodName: 'Dr. Vikram Malhotra, Ph.D. (IISc Bangalore)',
      hodTitle: 'Head of Department (ECE) • Lovely Professional University',
      hodEmpId: 'LPU-HOD-ECE-001',
      metrics: {
        cohort: '220 Students',
        sections: '3 Sections',
        activeCourses: '3 Offerings (ECE201, ECE211, ECE301)',
        totalCredits: '11 Credits',
        matrixStatus: '100% Mapped',
        deptAttainment: '82.8%',
        targetMet: '3/3 Courses Met',
        cqiGaps: '0 Course Alerts',
        cqiDetail: 'All benchmarks in compliance'
      },
      courses: [
        { code: 'ECE201', name: 'Digital Logic Design & Verilog HDL', faculty: 'Dr. Vikram Malhotra', credits: 4.0, direct: 84.0, indirect: 87.0, final: 84.6, target: 80.0, status: 'MET', cqi: 'FPGA implementation labs successfully integrated' },
        { code: 'ECE211', name: 'Analog Electronic Circuits', faculty: 'Prof. Shilpa Nair', credits: 4.0, direct: 81.2, indirect: 84.5, final: 81.9, target: 80.0, status: 'MET', cqi: 'BJT amplifier frequency response rubrics met' }
      ],
      faculties: [
        {
          id: 'fac-ece-01',
          empId: 'LPU-ECE-1015',
          name: 'Prof. Shilpa Nair',
          designation: 'Associate Professor',
          specialization: 'Analog VLSI Design & Microelectronics',
          experience: '10 Years Teaching',
          email: 'shilpa.nair@lpu.co.in',
          overallScore: 81.9,
          directScore: 81.2,
          indirectScore: 84.5,
          target: 80.0,
          status: 'MET',
          rating: 4.5,
          studentSatisfaction: 90,
          classes: [
            {
              id: 'ECE211-SecA',
              courseCode: 'ECE211',
              courseName: 'Analog Electronic Circuits',
              section: 'Section A (B.Tech ECE 2nd Year)',
              type: 'Lecture',
              room: 'Block 36 - Room 204',
              schedule: 'Tue, Thu (08:30 - 10:00 AM)',
              enrolled: 62,
              attainedCount: 52,
              attainedPercent: 83.9,
              classAvgScore: 81.8,
              status: 'MET',
              variance: '+1.1% vs Dept Average',
              cos: [
                { code: 'CO1', title: 'Small Signal Analysis of BJT and MOSFET', bloom: 'Apply & Analyze (L3/L4)', attainedCount: 54, totalStudents: 62, attainedPercent: 87.1, avgScore: 83.5, status: 'MET' },
                { code: 'CO2', title: 'Feedback Amplifiers & Stability Analysis', bloom: 'Evaluate (L5)', attainedCount: 50, totalStudents: 62, attainedPercent: 80.6, avgScore: 80.1, status: 'MET' }
              ],
              remarks: 'Cadence Virtuoso SPICE simulation lab assessments completed on schedule.'
            }
          ]
        }
      ]
    }
  };

  const activeDept = departmentRegistry[selectedDiscipline];
  const courseAttainmentList = activeDept.courses;


  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1E293B] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER: HOD Department Control */}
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
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {activeDept.name} • Academic &amp; Outcome Oversight
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 max-w-3xl leading-relaxed">
            Head of Department portal for Lovely Professional University. Review assigned faculty teaching schedules, multi-section student Course Outcome (CO) attainment counts, continuous internal evaluation rubrics, and automated CQI remediation alerts.
          </p>

          {/* Quick Department / Discipline Switcher */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-slate-400 mr-1">Switch Department:</span>
            {[
              { code: 'CSE', label: '💻 School of CSE (Dr. Sarah Jenkins)', active: selectedDiscipline === 'CSE' },
              { code: 'PHY', label: '⚛️ Dept. of Physics (Dr. Rajeshwar Sharma)', active: selectedDiscipline === 'PHY' },
              { code: 'MTH', label: '📐 Dept. of Mathematics (Dr. A. Ramanujan)', active: selectedDiscipline === 'MTH' },
              { code: 'ECE', label: '⚡ Dept. of ECE (Dr. Vikram Malhotra)', active: selectedDiscipline === 'ECE' },
            ].map((dept) => (
              <button
                key={dept.code}
                onClick={() => setSelectedDiscipline(dept.code as any)}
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

        {/* Quick HOD Actions */}
        <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 min-w-[200px]">
          <button
            onClick={handleLockBatch}
            disabled={isLocking}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94F1E] text-white text-xs font-bold transition shadow-xs disabled:opacity-50 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-white" />
            <span>{isLocking ? 'Locking Snapshot...' : 'Lock Dept Attainment'}</span>
          </button>
          
          <Link
            href="/co-po-mapping"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
          >
            <PieChart className="w-3.5 h-3.5 text-slate-500" />
            <span>Audit CO-PO Matrices</span>
          </Link>
        </div>
      </div>

      {/* UNIVERSAL SMART OMNISEARCH BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#F15A24]/10 text-[11px] font-bold text-[#F15A24] border border-[#F15A24]/20">
              <Sparkles className="w-3 h-3 text-[#F15A24]" />
              <span>Universal Entity Intelligence</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              Instant 360° Dossier Search
            </h2>
          </div>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Auto-detects Student UIDs &amp; Faculty Names in real-time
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
              <div className="p-2.5 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center justify-between">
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
                        <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${
                          item.type === 'STUDENT'
                            ? 'bg-blue-50 text-[#233876] border border-blue-200'
                            : 'bg-orange-50 text-[#F15A24] border border-orange-200'
                        }`}>
                          {item.type === 'STUDENT' ? 'STUDENT' : 'FACULTY'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium">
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
          <span className="text-slate-400 font-bold text-[11px]">Quick Samples:</span>
          <button
            onClick={() => handleQuickSearch('22CSE001')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 transition cursor-pointer"
          >
            🎓 22CSE001 (Aarav Sharma)
          </button>
          <button
            onClick={() => handleQuickSearch('22CSE002')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 transition cursor-pointer"
          >
            🎓 22CSE002 (Ananya Verma)
          </button>
          <button
            onClick={() => handleQuickSearch('David Chen')}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold border border-slate-200 transition cursor-pointer"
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
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Back to Department Courses"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#233876] text-[10px] font-black border border-blue-200">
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
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Current CGPA</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.student.cgpa} <span className="text-xs font-semibold text-slate-400">/ 10</span>
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">CO Attainment</div>
                  <div className="text-lg font-black text-emerald-800">
                    {selectedEntity.data.student.overallCoAttainment}
                  </div>
                </div>
                <div className="px-3.5 py-2 rounded-xl bg-[#233876] text-white border border-[#233876] text-right shadow-xs">
                  <div className="text-[10px] font-black text-orange-200 uppercase tracking-wide">PO Attainment %</div>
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
                      <span className="text-[10px] font-normal opacity-80">({semGroup.academicYear || 'AY 2026-27'})</span>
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
                            <tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400">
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
                                      <div className="text-[10px] text-slate-500 font-semibold">{course.courseName}</div>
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
                                      <div className="font-black text-slate-900">{course.marks.percentage}%</div>
                                      <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                                        Grade {course.marks.grade}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4">
                                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                        {course.coSummary}
                                      </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right">
                                      <button
                                        onClick={() => setExpandedCourseCo(isExpanded ? null : course.courseCode)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-[#F15A24] hover:bg-orange-50 rounded-lg transition cursor-pointer"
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
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Outcomes Evaluated</span>
                      <div className="text-xl font-black text-slate-900 mt-1">
                        {selectedEntity.data.programOutcomes.summary.total} (12 POs + 2 PSOs)
                      </div>
                      <span className="text-[10px] text-slate-500">NBA Washington Accord Standard</span>
                    </div>

                    <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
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

                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Average Outcome Score</span>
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
                      <span className="text-[10px] font-bold text-amber-800 uppercase">Pending Gaps / CQI</span>
                      <div className="text-xl font-black text-amber-800 mt-1">
                        {selectedEntity.data.programOutcomes.summary.gaps} Outcome
                      </div>
                      <span className="text-[10px] text-amber-700 font-bold">PO11 (Capstones in Sem 7)</span>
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
                      <tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400">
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
                              <span className="px-2 py-0.5 rounded font-black text-[11px] bg-[#233876] text-white">
                                {po.code}
                              </span>
                              <span className="font-extrabold text-slate-900">{po.title}</span>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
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
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-4">
                <button
                  onClick={handleClearDossier}
                  className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                  title="Back to Department Courses"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-orange-50 text-[#F15A24] text-[10px] font-black border border-orange-200">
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
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Active Sections</div>
                  <div className="text-lg font-black text-slate-900">
                    {selectedEntity.data.faculty.activeCoursesCount} Sections
                  </div>
                </div>
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
                  <div className="text-[10px] font-bold text-emerald-800 uppercase">Course Attainment</div>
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
                    <span className="text-[11px] font-black text-[#233876] uppercase tracking-wider">
                      Multi-Section Aggregated Teaching Load
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-700 text-white">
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
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Combined Score</div>
                    <div className="text-2xl font-black text-emerald-800">
                      {selectedEntity.data.multiSectionSummary.combinedAttainmentScore}%
                    </div>
                  </div>
                  <div className="text-right border-l border-blue-200 pl-4">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Target</div>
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
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  Previous Semesters Teaching History &amp; CO Attainments
                </h3>
                <span className="text-[11px] text-slate-400 font-medium">Longitudinal Accreditation Record</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400">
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
                          <div className="text-[10px] text-slate-500">{hist.courseName}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.section}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.studentCount}</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.directScore}%</td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{hist.indirectScore}%</td>
                        <td className="py-3 px-4 font-black text-slate-900">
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
      {/* CASE C: DEFAULT DEPARTMENT METRICS & FACULTIES / COURSES VIEW */}
      {/* ============================================================= */}
      {!selectedEntity && (
        <div className="space-y-6">
          {/* 5 DYNAMIC DEPARTMENT METRICS */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Cohort</span>
                <div className="text-2xl font-black text-slate-900 mt-2">{activeDept.metrics.cohort}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-700 font-bold">{activeDept.metrics.sections}</span>
                <span className="text-emerald-700 font-extrabold">Active</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Active Courses</span>
                <div className="text-2xl font-black text-slate-900 mt-2">{activeDept.metrics.activeCourses}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-emerald-700 font-bold">{activeDept.metrics.totalCredits}</span>
                <span className="text-xs font-bold text-slate-400">R2022 Reg</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">CO-PO Matrix Status</span>
                <div className="text-2xl font-black text-emerald-700 mt-2">{activeDept.metrics.matrixStatus}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-emerald-700 font-bold">All Mapped</span>
                <span className="text-[#233876] font-bold">Verified</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Dept Attainment</span>
                <div className="text-2xl font-black text-slate-900 mt-2">{activeDept.metrics.deptAttainment}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-bold">Target 80%</span>
                <span className="text-emerald-700 font-black">{activeDept.metrics.targetMet}</span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col justify-between col-span-2 lg:col-span-1 hover:border-slate-300 transition">
              <div>
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">CQI Alerts</span>
                <div className="text-2xl font-black text-amber-600 mt-2">{activeDept.metrics.cqiGaps}</div>
              </div>
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-amber-700 font-bold truncate">{activeDept.metrics.cqiDetail}</span>
                <span className="text-slate-500 font-bold">Review</span>
              </div>
            </div>

          </div>

          {/* SUB-TABS: FACULTIES ROSTER VS COURSE ATTAINMENT LEDGER */}
          <div className="flex items-center gap-4 border-b border-slate-200 pb-1">
            <button
              onClick={() => setHodTab('faculties')}
              className={`pb-3 px-3 text-sm font-black flex items-center gap-2 border-b-2 transition cursor-pointer ${
                hodTab === 'faculties'
                  ? 'border-[#F15A24] text-[#F15A24]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className={`w-4 h-4 ${hodTab === 'faculties' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>Faculties Teaching &amp; Student CO Attainment Roster</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                hodTab === 'faculties'
                  ? 'bg-orange-50 text-[#F15A24] border border-orange-200'
                  : 'bg-slate-100 text-slate-600'
              }`}>
                {activeDept.faculties.length} Faculty Members
              </span>
            </button>

            <button
              onClick={() => setHodTab('courses')}
              className={`pb-3 px-3 text-sm font-black flex items-center gap-2 border-b-2 transition cursor-pointer ${
                hodTab === 'courses'
                  ? 'border-[#F15A24] text-[#F15A24]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpen className={`w-4 h-4 ${hodTab === 'courses' ? 'text-[#F15A24]' : 'text-slate-400'}`} />
              <span>Course Outcome Attainment &amp; CQI Analysis Ledger</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                hodTab === 'courses'
                  ? 'bg-orange-50 text-[#F15A24] border border-orange-200'
                  : 'bg-slate-100 text-slate-600'
              }`}>
                {activeDept.courses.length} Courses
              </span>
            </button>
          </div>

          {/* ======================================================== */}
          {/* TAB 1: FACULTIES SECTION (TEACHERS, SECTIONS, COs, SCORES) */}
          {/* ======================================================== */}
          {hodTab === 'faculties' && (
            <div className="space-y-6">
              
              {/* Context Guidance Card */}
              <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#233876] text-white text-[10px] font-black tracking-wider uppercase">
                      HOD Oversight Matrix
                    </span>
                    <span className="text-xs font-extrabold text-slate-900">
                      {activeDept.name} • Faculty Supervisory Ledger
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 max-w-3xl">
                    Below is the live roster of all professors and lecturers reporting to <strong className="text-slate-800">{activeDept.hodName}</strong>. Inspect which sections each teacher handles, exact counts and percentages of students attaining course outcomes, and multi-component appraisal scores.
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-slate-700 shadow-2xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>Target Met (≥ 80%)</span>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 font-bold text-amber-700 shadow-2xs">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span>CQI Gap Action</span>
                  </div>
                </div>
              </div>

              {/* FACULTY CARDS LIST */}
              <div className="space-y-6">
                {activeDept.faculties.map((faculty) => (
                  <div 
                    key={faculty.id}
                    className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-6 transition hover:border-slate-300"
                  >
                    {/* Top Row: Faculty Profile & Holistic Scores */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100">
                      
                      {/* Left: Faculty Identity */}
                      <div className="flex items-start gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-[#233876] text-white flex items-center justify-center font-black text-xl shadow-xs shrink-0">
                          {faculty.name.split(' ').map(n => n[0]).filter(Boolean).slice(0, 2).join('')}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-lg font-black text-slate-900">{faculty.name}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-[#233876]/10 text-[#233876] text-[11px] font-bold border border-[#233876]/20">
                              {faculty.designation}
                            </span>
                            <span className="text-xs text-slate-500 font-mono font-bold">
                              {faculty.empId}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-500">
                            {faculty.specialization} • <span className="text-slate-600">{faculty.experience}</span>
                          </p>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Official Email: <span className="font-mono text-slate-800 font-bold">{faculty.email}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Teacher Performance Appraisal Scores */}
                      <div className="flex flex-wrap items-center gap-3">
                        
                        {/* Direct CIE/SEE Score */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-center min-w-[90px]">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Direct (80%)</span>
                          <span className="text-sm font-black text-slate-900">{faculty.directScore}%</span>
                        </div>

                        {/* Indirect Student Exit Feedback */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-center min-w-[90px]">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Indirect (20%)</span>
                          <span className="text-sm font-black text-slate-900">{faculty.indirectScore}%</span>
                        </div>

                        {/* Student Exit Rating */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-center min-w-[95px]">
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">Student Rating</span>
                          <span className="text-sm font-black text-amber-700 flex items-center justify-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            {faculty.rating} / 5.0
                          </span>
                        </div>

                        {/* Final Attainment Score Badge */}
                        <div className={`rounded-xl px-4 py-2 border text-center min-w-[130px] ${
                          faculty.status === 'MET'
                            ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                            : 'bg-amber-50 text-amber-900 border-amber-200'
                        }`}>
                          <span className="text-[10px] font-extrabold uppercase block tracking-wider">
                            {faculty.status === 'MET' ? 'Final Score (MET)' : 'Final Score (GAP)'}
                          </span>
                          <span className="text-lg font-black">{faculty.overallScore}%</span>
                          <span className="text-[10px] font-bold block opacity-80">Target: {faculty.target}%</span>
                        </div>

                      </div>

                    </div>

                    {/* Classes & Sections Roster */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-[#F15A24]" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-900">
                            Assigned Classes, Sections &amp; Student Outcome Attainment ({faculty.classes.length} Offerings)
                          </h4>
                        </div>
                        <span className="text-[11px] font-bold text-slate-400">
                          NBA Washington Accord Criteria 3 &amp; 4 Audit
                        </span>
                      </div>

                      <div className="space-y-3">
                        {faculty.classes.map((cls) => {
                          const isExpanded = expandedClassCo === cls.id;
                          return (
                            <div 
                              key={cls.id}
                              className="bg-slate-50/70 rounded-xl border border-slate-200/90 p-4 sm:p-5 space-y-4 hover:border-slate-300 transition"
                            >
                              {/* Class Row Header */}
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                                
                                <div className="space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-black text-slate-900 text-sm">
                                      {cls.courseCode} — {cls.courseName}
                                    </span>
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#233876] text-white text-[11px] font-bold">
                                      {cls.section}
                                    </span>
                                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                                      cls.type === 'Lecture' 
                                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                        : 'bg-purple-50 text-purple-800 border border-purple-200'
                                    }`}>
                                      {cls.type}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                                    <span className="flex items-center gap-1">
                                      <Building className="w-3.5 h-3.5 text-slate-400" />
                                      {cls.room}
                                    </span>
                                    <span>•</span>
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                                      {cls.schedule}
                                    </span>
                                    <span>•</span>
                                    <span className="font-bold text-slate-700">
                                      Cohort: {cls.enrolled} Students Enrolled
                                    </span>
                                  </div>
                                </div>

                                {/* Right: Class CO Attainment Rate Pill */}
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="text-right">
                                    <div className="text-xs font-bold text-slate-400">Class Average</div>
                                    <div className="text-sm font-black text-slate-900">{cls.classAvgScore}%</div>
                                  </div>
                                  <span className={`px-2.5 py-1 rounded-xl text-xs font-black border flex items-center gap-1.5 ${
                                    cls.status === 'MET'
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border-amber-200'
                                  }`}>
                                    {cls.status === 'MET' ? (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    ) : (
                                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                    )}
                                    <span>{cls.status === 'MET' ? 'BENCHMARK MET' : 'CQI GAP'}</span>
                                  </span>
                                </div>

                              </div>

                              {/* Student CO Attainment Progress Bar & Key Numbers */}
                              <div className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                                  <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                                    <Target className="w-3.5 h-3.5 text-[#F15A24]" />
                                    <span>Students Attained CO Benchmark (≥ 60% Score):</span>
                                    <span className="text-sm font-black text-slate-900 underline decoration-[#F15A24] underline-offset-2">
                                      {cls.attainedCount} / {cls.enrolled} Students ({cls.attainedPercent}%)
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-bold text-slate-500">
                                    Variance: <span className="font-mono text-slate-800">{cls.variance}</span>
                                  </div>
                                </div>

                                {/* Visual Progress Bar */}
                                <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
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
                                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F15A24] hover:underline cursor-pointer"
                                >
                                  {isExpanded ? (
                                    <>
                                      <ChevronUp className="w-3.5 h-3.5 text-[#F15A24]" />
                                      <span>Hide Detailed CO1-CO5 Student Counts</span>
                                    </>
                                  ) : (
                                    <>
                                      <ChevronDown className="w-3.5 h-3.5 text-[#F15A24]" />
                                      <span>Inspect Detailed Student Counts for Each Course Outcome ({cls.cos.length} COs)</span>
                                    </>
                                  )}
                                </button>

                                <span className="text-[11px] font-semibold text-slate-400 italic">
                                  {cls.remarks.includes('CQI GAP') ? '⚠️ Action Required' : '✓ Normal'}
                                </span>
                              </div>

                              {/* Detailed CO Breakdown Table (Expanded) */}
                              {isExpanded && (
                                <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 animate-in fade-in duration-200">
                                  <div className="text-[11px] font-black uppercase text-slate-800 tracking-wider flex items-center justify-between">
                                    <span>Course Outcomes Competency &amp; Exact Student Attainment Ledger</span>
                                    <span className="text-slate-400">Benchmark Criterion: ≥ 60% Raw Score</span>
                                  </div>

                                  <div className="overflow-x-auto">
                                    <table className="w-full min-w-[700px] text-left text-xs">
                                      <thead>
                                        <tr className="border-b border-slate-200 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                          <th className="py-2 px-3">CO Code</th>
                                          <th className="py-2 px-3">Bloom&apos;s Level</th>
                                          <th className="py-2 px-3">Course Outcome Description</th>
                                          <th className="py-2 px-3">Students Attained (≥ 60%)</th>
                                          <th className="py-2 px-3">Attainment %</th>
                                          <th className="py-2 px-3">Class Avg Score</th>
                                          <th className="py-2 px-3">Status</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-100">
                                        {cls.cos.map((co) => (
                                          <tr key={co.code} className="hover:bg-slate-50 transition">
                                            <td className="py-2.5 px-3 font-mono font-black text-[#233876]">
                                              {co.code}
                                            </td>
                                            <td className="py-2.5 px-3 font-medium text-slate-600">
                                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                                                {co.bloom}
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3 font-medium text-slate-800 max-w-xs">
                                              {co.title}
                                            </td>
                                            <td className="py-2.5 px-3 font-extrabold text-slate-900">
                                              {co.attainedCount} / {co.totalStudents} Students
                                            </td>
                                            <td className="py-2.5 px-3 font-black">
                                              <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                                                co.status === 'MET'
                                                  ? 'bg-emerald-50 text-emerald-800'
                                                  : 'bg-rose-50 text-rose-800'
                                              }`}>
                                                {co.attainedPercent}%
                                              </span>
                                            </td>
                                            <td className="py-2.5 px-3 font-bold text-slate-700">
                                              {co.avgScore}%
                                            </td>
                                            <td className="py-2.5 px-3">
                                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black ${
                                                co.status === 'MET'
                                                  ? 'bg-emerald-100 text-emerald-800'
                                                  : 'bg-rose-100 text-rose-800'
                                              }`}>
                                                {co.status === 'MET' ? 'MET' : 'GAP'}
                                              </span>
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>

                                  {/* HOD Continuous Quality Improvement (CQI) Remark */}
                                  <div className="pt-2 border-t border-slate-100 text-xs">
                                    <span className="font-extrabold text-slate-900 mr-1">HOD Observation &amp; CQI Mandate:</span>
                                    <span className="text-slate-600 font-medium">{cls.remarks}</span>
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
                  <h2 className="text-base font-black text-slate-900">
                    {activeDept.name} • Course Outcome Attainment &amp; CQI Analysis Ledger
                  </h2>
                  <p className="text-xs text-slate-500">
                    Computed direct continuous evaluation (40% CIE + 60% SEE) combined with 20% indirect student survey input.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href="/co-attainment"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <BarChart4 className="w-3.5 h-3.5 text-slate-500" />
                    <span>Full Attainment Engine</span>
                  </Link>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">Course &amp; Code</th>
                      <th className="py-3 px-4">Instructor</th>
                      <th className="py-3 px-4">Direct (80%)</th>
                      <th className="py-3 px-4">Indirect (20%)</th>
                      <th className="py-3 px-4">Final Attain %</th>
                      <th className="py-3 px-4">NBA Benchmark</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">CQI Improvement Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courseAttainmentList.map((item) => (
                      <tr key={item.code} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          <div className="font-extrabold">{item.code}</div>
                          <div className="text-[10px] text-slate-500 font-semibold">{item.name}</div>
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-700">{item.faculty}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{item.direct}%</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-800">{item.indirect}%</td>
                        <td className="py-3.5 px-4 font-black text-slate-900">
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
          )}

        </div>
      )}

    </div>
  );
}
