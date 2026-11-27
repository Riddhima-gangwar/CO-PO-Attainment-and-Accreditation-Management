'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  BarChart4, 
  PieChart, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Sparkles, 
  ArrowRight, 
  Clock, 
  FileText, 
  PlusCircle,
  GraduationCap,
  Layers,
  Award,
  ChevronRight,
  TrendingUp,
  Percent,
  Star,
  UserCheck,
  Building,
  Target,
  ShieldCheck,
  AlertTriangle,
  Check,
  X,
  Printer,
  Eye,
  SlidersHorizontal,
  RefreshCw
} from 'lucide-react';

interface FacultyProfile {
  id: string;
  name: string;
  designation: string;
  empId: string;
  department: string;
  departmentCode: 'PHY' | 'CSE';
  email: string;
  rating: number;
  overallScore: number;
  status: 'MET' | 'GAP';
  courses: Array<{
    code: string;
    name: string;
    semester: string;
    section: string;
    room: string;
    schedule: string;
    studentsCount: number;
    attainedCount: number;
    attainedPercent: number;
    credits: number;
    cieMarksEntered: boolean;
    seeMarksEntered: boolean;
    surveyResponses: number;
    attainmentScore: number;
    status: 'MET' | 'GAP';
    cqiMandate?: string;
    cos: Array<{
      code: string;
      bloom: string;
      statement: string;
      target: number;
      cieScore: number;
      seeScore: number;
      direct: number;
      indirect: number;
      final: number;
      attainedStudents: number;
      totalStudents: number;
      status: 'MET' | 'GAP';
    }>;
  }>;
}

const FACULTY_REGISTRY: FacultyProfile[] = [
  {
    id: 'fac-phy-01',
    name: 'Dr. Ramanathan Iyer',
    designation: 'Associate Professor',
    empId: 'LPU-PHY-1042',
    department: 'Department of Physics (SCEPS)',
    departmentCode: 'PHY',
    email: 'ramanathan.iyer@lpu.co.in',
    rating: 4.8,
    overallScore: 85.6,
    status: 'MET',
    courses: [
      {
        code: 'PHY101-SecA',
        name: 'Engineering Physics (Wave Optics & Quantum)',
        semester: 'Semester 1',
        section: 'Section A (B.Tech 1st Year)',
        room: 'Block 34 - Hall 402',
        schedule: 'Mon, Wed, Fri (09:00 - 10:00 AM)',
        studentsCount: 64,
        attainedCount: 57,
        attainedPercent: 89.1,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 62,
        attainmentScore: 85.6,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 85.0, seeScore: 88.0, direct: 86.8, indirect: 89.0, final: 87.2, attainedStudents: 59, totalStudents: 64, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 83.0, seeScore: 86.0, direct: 84.8, indirect: 87.0, final: 85.2, attainedStudents: 58, totalStudents: 64, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 80.0, seeScore: 82.5, direct: 81.5, indirect: 84.0, final: 82.0, attainedStudents: 55, totalStudents: 64, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 82.0, seeScore: 84.5, direct: 83.5, indirect: 86.0, final: 84.0, attainedStudents: 56, totalStudents: 64, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 84.0, seeScore: 86.0, direct: 85.2, indirect: 88.0, final: 85.8, attainedStudents: 57, totalStudents: 64, status: 'MET' },
        ]
      },
      {
        code: 'PHY101-SecB',
        name: 'Engineering Physics',
        semester: 'Semester 1',
        section: 'Section B (B.Tech 1st Year)',
        room: 'Block 34 - Hall 403',
        schedule: 'Mon, Wed, Fri (11:00 - 12:00 PM)',
        studentsCount: 62,
        attainedCount: 53,
        attainedPercent: 85.5,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 59,
        attainmentScore: 83.8,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 83.0, seeScore: 85.0, direct: 84.2, indirect: 87.0, final: 84.8, attainedStudents: 56, totalStudents: 62, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 81.0, seeScore: 84.0, direct: 82.8, indirect: 85.0, final: 83.2, attainedStudents: 54, totalStudents: 62, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 78.5, seeScore: 81.0, direct: 80.0, indirect: 83.0, final: 80.6, attainedStudents: 51, totalStudents: 62, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 80.0, seeScore: 82.0, direct: 81.2, indirect: 84.0, final: 81.8, attainedStudents: 52, totalStudents: 62, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 81.0, seeScore: 83.0, direct: 82.2, indirect: 85.0, final: 82.8, attainedStudents: 52, totalStudents: 62, status: 'MET' },
        ]
      },
      {
        code: 'PHY111-BatchP1',
        name: 'Physics Laboratory & Optical Bench',
        semester: 'Semester 1',
        section: 'Batch P1 (Practical Hands-on)',
        room: 'Central Physics Lab 102',
        schedule: 'Tuesday (02:00 - 04:00 PM)',
        studentsCount: 32,
        attainedCount: 30,
        attainedPercent: 93.8,
        credits: 2.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 32,
        attainmentScore: 89.8,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'P4 - ARTICULATION', statement: 'Demonstrate precision wavelength determination via Newton rings and spectrometer grating.', target: 80.0, cieScore: 89.0, seeScore: 92.0, direct: 90.8, indirect: 93.0, final: 91.2, attainedStudents: 31, totalStudents: 32, status: 'MET' },
          { code: 'CO2', bloom: 'P5 - NATURALIZATION', statement: 'Determine carrier concentration and Hall coefficient in p/n-type semiconductor specimens.', target: 80.0, cieScore: 86.0, seeScore: 89.0, direct: 87.8, indirect: 90.0, final: 88.2, attainedStudents: 29, totalStudents: 32, status: 'MET' },
        ]
      }
    ]
  },
  {
    id: 'fac-phy-02',
    name: 'Dr. Priya Sharma',
    designation: 'Assistant Professor',
    empId: 'LPU-PHY-1088',
    department: 'Department of Physics (SCEPS)',
    departmentCode: 'PHY',
    email: 'priya.sharma@lpu.co.in',
    rating: 4.2,
    overallScore: 78.2,
    status: 'GAP',
    courses: [
      {
        code: 'PHY101-SecC',
        name: 'Engineering Physics',
        semester: 'Semester 1',
        section: 'Section C (B.Tech 1st Year)',
        room: 'Block 34 - Hall 405',
        schedule: 'Tue, Thu, Sat (09:00 - 10:00 AM)',
        studentsCount: 65,
        attainedCount: 54,
        attainedPercent: 83.1,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 60,
        attainmentScore: 81.2,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 82.0, seeScore: 84.0, direct: 83.2, indirect: 86.0, final: 83.8, attainedStudents: 58, totalStudents: 65, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 80.0, seeScore: 82.0, direct: 81.2, indirect: 84.0, final: 81.8, attainedStudents: 55, totalStudents: 65, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 76.0, seeScore: 78.0, direct: 77.2, indirect: 80.0, final: 77.8, attainedStudents: 50, totalStudents: 65, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 78.0, seeScore: 80.0, direct: 79.2, indirect: 82.0, final: 79.8, attainedStudents: 52, totalStudents: 65, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 80.0, seeScore: 83.0, direct: 81.8, indirect: 85.0, final: 82.4, attainedStudents: 55, totalStudents: 65, status: 'MET' },
        ]
      },
      {
        code: 'PHY101-SecD',
        name: 'Engineering Physics',
        semester: 'Semester 1',
        section: 'Section D (B.Tech 1st Year)',
        room: 'Block 34 - Hall 406',
        schedule: 'Tue, Thu, Sat (11:00 - 12:00 PM)',
        studentsCount: 63,
        attainedCount: 46,
        attainedPercent: 73.0,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 58,
        attainmentScore: 74.8,
        status: 'GAP',
        cqiMandate: 'HOD Mandate: 25 students scored < 60% in CO3 (Quantum Mechanics). Conduct 6 hours of problem-solving clinics before End-Term.',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 77.0, seeScore: 79.0, direct: 78.2, indirect: 81.0, final: 78.8, attainedStudents: 52, totalStudents: 63, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 74.0, seeScore: 75.5, direct: 74.9, indirect: 78.0, final: 75.5, attainedStudents: 48, totalStudents: 63, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 61.5, seeScore: 64.0, direct: 63.0, indirect: 70.0, final: 64.4, attainedStudents: 38, totalStudents: 63, status: 'GAP' },
          { code: 'CO4', bloom: 'L3 - APPLY', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 70.0, seeScore: 72.0, direct: 71.2, indirect: 75.0, final: 72.0, attainedStudents: 45, totalStudents: 63, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 73.0, seeScore: 74.5, direct: 73.9, indirect: 77.0, final: 74.5, attainedStudents: 47, totalStudents: 63, status: 'MET' },
        ]
      }
    ]
  },
  {
    id: 'fac-cse-01',
    name: 'Prof. David Chen',
    designation: 'Associate Professor',
    empId: 'LPU-CSE-1021',
    department: 'School of Computer Science & Engineering (SCSE)',
    departmentCode: 'CSE',
    email: 'david.chen@lpu.co.in',
    rating: 4.8,
    overallScore: 84.4,
    status: 'MET',
    courses: [
      {
        code: 'CS301-SecA',
        name: 'Data Structures & Algorithms',
        semester: 'Semester 3',
        section: 'Section A (B.Tech CSE)',
        room: 'Block 32 - Hall 201',
        schedule: 'Mon, Wed, Fri (10:00 - 11:00 AM)',
        studentsCount: 60,
        attainedCount: 53,
        attainedPercent: 88.3,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 58,
        attainmentScore: 84.4,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze time and space complexity of sorting, searching, and advanced graph algorithms.', target: 80.0, cieScore: 82.5, seeScore: 85.0, direct: 84.0, indirect: 88.0, final: 84.8, attainedStudents: 55, totalStudents: 60, status: 'MET' },
          { code: 'CO2', bloom: 'L6 - CREATE', statement: 'Design and implement dynamic data structures including red-black trees, B-trees, and tries.', target: 80.0, cieScore: 78.0, seeScore: 84.0, direct: 81.6, indirect: 86.0, final: 82.5, attainedStudents: 52, totalStudents: 60, status: 'MET' },
          { code: 'CO3', bloom: 'L3 - APPLY', statement: 'Apply shortest path and minimum spanning tree algorithms to real-world routing problems.', target: 80.0, cieScore: 85.0, seeScore: 88.0, direct: 86.8, indirect: 90.0, final: 87.4, attainedStudents: 51, totalStudents: 60, status: 'MET' },
          { code: 'CO4', bloom: 'L5 - EVALUATE', statement: 'Evaluate collision resolution techniques and load factor thresholds in hash-based structures.', target: 80.0, cieScore: 80.0, seeScore: 81.5, direct: 80.9, indirect: 85.0, final: 81.7, attainedStudents: 54, totalStudents: 60, status: 'MET' },
          { code: 'CO5', bloom: 'L6 - CREATE', statement: 'Synthesize optimal greedy and dynamic programming solutions for complex resource allocation.', target: 80.0, cieScore: 84.0, seeScore: 87.0, direct: 85.8, indirect: 89.0, final: 86.4, attainedStudents: 53, totalStudents: 60, status: 'MET' },
        ]
      },
      {
        code: 'CS301-SecB',
        name: 'Data Structures & Algorithms',
        semester: 'Semester 3',
        section: 'Section B (B.Tech CSE)',
        room: 'Block 32 - Hall 202',
        schedule: 'Mon, Wed, Fri (01:00 - 02:00 PM)',
        studentsCount: 60,
        attainedCount: 49,
        attainedPercent: 81.7,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 57,
        attainmentScore: 81.3,
        status: 'MET',
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', statement: 'Analyze time and space complexity of sorting, searching, and advanced graph algorithms.', target: 80.0, cieScore: 81.0, seeScore: 83.5, direct: 82.5, indirect: 86.0, final: 83.2, attainedStudents: 52, totalStudents: 60, status: 'MET' },
          { code: 'CO2', bloom: 'L6 - CREATE', statement: 'Design and implement dynamic data structures including red-black trees, B-trees, and tries.', target: 80.0, cieScore: 77.0, seeScore: 81.0, direct: 79.4, indirect: 84.0, final: 80.3, attainedStudents: 48, totalStudents: 60, status: 'MET' },
          { code: 'CO3', bloom: 'L3 - APPLY', statement: 'Apply shortest path and minimum spanning tree algorithms to real-world routing problems.', target: 80.0, cieScore: 82.0, seeScore: 85.0, direct: 83.8, indirect: 87.0, final: 84.4, attainedStudents: 49, totalStudents: 60, status: 'MET' },
          { code: 'CO4', bloom: 'L5 - EVALUATE', statement: 'Evaluate collision resolution techniques and load factor thresholds in hash-based structures.', target: 80.0, cieScore: 78.0, seeScore: 80.0, direct: 79.2, indirect: 83.0, final: 80.0, attainedStudents: 50, totalStudents: 60, status: 'MET' },
          { code: 'CO5', bloom: 'L6 - CREATE', statement: 'Synthesize optimal greedy and dynamic programming solutions for complex resource allocation.', target: 80.0, cieScore: 81.0, seeScore: 84.0, direct: 82.8, indirect: 86.0, final: 83.4, attainedStudents: 48, totalStudents: 60, status: 'MET' },
        ]
      }
    ]
  }
];

export default function FacultyDashboardPage() {
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('fac-phy-01');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showCourseFileModal, setShowCourseFileModal] = useState<boolean>(false);
  const [cqiActionSubmitted, setCqiActionSubmitted] = useState<boolean>(false);

  const activeFaculty = FACULTY_REGISTRY.find(f => f.id === selectedFacultyId) || FACULTY_REGISTRY[0];
  const [selectedCourseCode, setSelectedCourseCode] = useState<string>(activeFaculty.courses[0].code);

  const activeCourse = activeFaculty.courses.find(c => c.code === selectedCourseCode) || activeFaculty.courses[0];

  const handleSwitchFaculty = (facId: string) => {
    setSelectedFacultyId(facId);
    const target = FACULTY_REGISTRY.find(f => f.id === facId);
    if (target && target.courses.length > 0) {
      setSelectedCourseCode(target.courses[0].code);
    }
    setCqiActionSubmitted(false);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleSubmitCqiAction = () => {
    setCqiActionSubmitted(true);
    showToast('CQI Remedial Action Plan submitted to Head of Department (Dr. Rajeshwar Sharma) for approval.');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2.5 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. FACULTY IDENTITY & DEPARTMENT HUB BANNER              */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0E382F]/10 text-[#0E382F] text-xs font-extrabold border border-[#0E382F]/20">
              <Building className="w-3.5 h-3.5 text-[#0E382F]" />
              <span>{activeFaculty.department}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Logged in as: {activeFaculty.name} ({activeFaculty.empId})</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Faculty Teaching, Outcomes & Marks Workspace
          </h1>

          <p className="text-xs sm:text-sm text-[#52665C] max-w-3xl leading-relaxed">
            Manage your assigned courses and multi-section classes for Lovely Professional University. Verify student Course Outcome (CO) attainment counts, inspect Continuous Internal Evaluation (CIE) rubrics, and generate Washington Accord Course Files.
          </p>

          {/* Teacher Selector Pills (Switch Instructor Perspective) */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-black uppercase text-[#52665C] mr-1">Switch Instructor:</span>
            {FACULTY_REGISTRY.map((fac) => (
              <button
                key={fac.id}
                onClick={() => handleSwitchFaculty(fac.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition border flex items-center gap-1.5 ${
                  fac.id === selectedFacultyId
                    ? 'bg-[#0E382F] text-white border-[#0E382F] shadow-sm'
                    : 'bg-[#F8F9F5] hover:bg-[#E8F5EF] text-[#52665C] border-[#DCE6E0]'
                }`}
              >
                <span>{fac.name}</span>
                {fac.status === 'GAP' && (
                  <span className="w-2 h-2 rounded-full bg-amber-400" title="CQI Gap Alert" />
                )}
              </button>
            ))}
          </div>

        </div>

        {/* Quick Action Cluster */}
        <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 min-w-[210px]">
          <Link
            href="/assessments"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Enter Assessment Marks</span>
          </Link>
          
          <button
            onClick={() => setShowCourseFileModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Generate Course File Dossier</span>
          </button>

          <Link
            href="/evidence"
            className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#52665C] hover:text-[#0E382F] transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Deposit Evaluation Proofs</span>
          </Link>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. INSTRUCTOR APPRAISAL & PERFORMANCE OVERVIEW            */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Final Attainment Score */}
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Overall Attainment</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">{activeFaculty.overallScore}%</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#52665C]">Target: 80%</span>
            <span className={`font-black ${activeFaculty.status === 'MET' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {activeFaculty.status === 'MET' ? '✓ BENCHMARK MET' : '⚠ CQI GAP ALERT'}
            </span>
          </div>
        </div>

        {/* Card 2: Student Exit Rating */}
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Student Exit Feedback</span>
            <div className="text-2xl font-black text-amber-700 mt-2 flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>{activeFaculty.rating} / 5.0</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#52665C]">Exit Survey Rubric</span>
            <span className="text-emerald-700 font-extrabold">{Math.round((activeFaculty.rating / 5) * 100)}% Satisfaction</span>
          </div>
        </div>

        {/* Card 3: Active Class Sections */}
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Teaching Workload</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">
              {activeFaculty.courses.length} <span className="text-xs font-bold text-slate-500">Offerings</span>
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#52665C]">Total Enrolled</span>
            <span className="text-[#0E382F] font-bold">
              {activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)} Students
            </span>
          </div>
        </div>

        {/* Card 4: Overall Attainment Cohort */}
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Students Attaining COs</span>
            <div className="text-2xl font-black text-emerald-800 mt-2">
              {activeFaculty.courses.reduce((acc, c) => acc + c.attainedCount, 0)} / {activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)}
            </div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#52665C]">Class Success Rate</span>
            <span className="text-emerald-700 font-extrabold">
              {Math.round((activeFaculty.courses.reduce((acc, c) => acc + c.attainedCount, 0) / activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)) * 100)}% Met
            </span>
          </div>
        </div>

      </div>

      {/* ========================================================= */}
      {/* 3. ASSIGNED COURSES & SECTION SELECTION CARDS             */}
      {/* ========================================================= */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#0E382F]" />
            <h2 className="text-sm font-black text-[#0E382F] uppercase tracking-wider">
              Assigned Courses & Class Sections ({activeFaculty.courses.length} Sections)
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500">
            Select course below to inspect student outcome scores
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeFaculty.courses.map((c) => {
            const isSelected = selectedCourseCode === c.code;
            return (
              <div
                key={c.code}
                onClick={() => setSelectedCourseCode(c.code)}
                className={`cursor-pointer p-5 rounded-3xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-white border-[#0E382F] shadow-md ring-2 ring-[#0E382F]/20'
                    : 'bg-white/80 border-[#E4ECE7] hover:border-[#0E382F]/40'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F] text-[10px] font-black font-mono">
                      {c.code} • {c.credits} Credits
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      c.status === 'MET'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {c.status === 'MET' ? 'BENCHMARK MET' : 'CQI GAP'}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-[#0E382F] leading-snug">
                    {c.name}
                  </h3>

                  <p className="text-xs text-[#52665C]">
                    <span className="font-bold text-slate-800">{c.section}</span> • {c.room}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Schedule: {c.schedule}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#EEF3F0] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#52665C] font-semibold">Student CO Attainment:</span>
                    <span className="font-black text-[#0E382F]">
                      {c.attainedCount} / {c.studentsCount} ({c.attainedPercent}%)
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        c.status === 'MET' ? 'bg-[#0E382F]' : 'bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, c.attainedPercent)}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <span className="text-slate-500">CIE Marks: <strong className="text-emerald-700">✓ Synced</strong></span>
                    <span className="text-slate-500">Exit Surveys: <strong className="text-[#0E382F]">{c.surveyResponses}/{c.studentsCount}</strong></span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 4. CQI GAP ACTION CALLOUT (IF GAP DETECTED IN ACTIVE COURSE) */}
      {/* ========================================================= */}
      {activeCourse.cqiMandate && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-3xl p-6 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500 text-white rounded-2xl shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-amber-950">
                  Continuous Quality Improvement (CQI) Remedial Mandate
                </h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Assigned Course: <strong className="font-mono">{activeCourse.code}</strong> — {activeCourse.section}
                </p>
              </div>
            </div>

            <span className="px-3 py-1 rounded-full bg-amber-200 text-amber-950 text-xs font-black shrink-0">
              {cqiActionSubmitted ? 'ACTION PLAN SUBMITTED' : 'ACTION REQUIRED'}
            </span>
          </div>

          <p className="text-xs text-amber-900 leading-relaxed bg-white/70 p-3.5 rounded-2xl border border-amber-200/60 font-medium">
            <strong>HOD Directive (Dr. Rajeshwar Sharma):</strong> {activeCourse.cqiMandate}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Remedial Clinic Timing: Saturdays 10:00 AM - 01:00 PM (Block 34, Room 406)</span>
            </div>

            <button
              onClick={handleSubmitCqiAction}
              disabled={cqiActionSubmitted}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black transition shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {cqiActionSubmitted ? '✓ Remedial Action Recorded' : 'Submit Remedial Action Report to HOD'}
            </button>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. COURSE OUTCOME (CO1 - CO5) GRANULAR BREAKDOWN MATRIX  */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#E8F5EF] text-[#0E382F] text-[10px] font-extrabold uppercase font-mono">
              Course Focus: {activeCourse.code} ({activeCourse.section})
            </div>
            <h2 className="text-base font-black text-[#0E382F] mt-1">
              Course Outcome (CO) Competency Ledger & Bloom&apos;s Taxonomy Mapping
            </h2>
            <p className="text-xs text-[#52665C]">
              Computed direct evaluation (40% CIE + 60% SEE) combined with 20% indirect student exit surveys. Target benchmark: 80% final score.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/co-attainment"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F9F5] border border-[#D5E2DB] text-xs font-bold text-[#0E382F] hover:bg-[#E8F5EF]"
            >
              <BarChart4 className="w-3.5 h-3.5 text-[#0E382F]" />
              <span>Recalculate Attainment</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                <th className="py-3 px-4">CO Code</th>
                <th className="py-3 px-4">Bloom Level</th>
                <th className="py-3 px-4">Outcome Statement</th>
                <th className="py-3 px-4">Students Attained (≥60%)</th>
                <th className="py-3 px-4">CIE (40%)</th>
                <th className="py-3 px-4">SEE (60%)</th>
                <th className="py-3 px-4">Direct (80%)</th>
                <th className="py-3 px-4">Exit Survey (20%)</th>
                <th className="py-3 px-4">Final Attain</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F0]">
              {activeCourse.cos.map((co) => (
                <tr key={co.code} className="hover:bg-[#FAFBF9] transition">
                  <td className="py-3.5 px-4 font-black font-mono text-[#0E382F]">{co.code}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-[#F1F4EE] text-[#0E382F] font-bold text-[10px] border border-[#0E382F]/10">
                      {co.bloom}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-700 max-w-xs">
                    {co.statement}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-[#0E382F]">
                    {co.attainedStudents} / {co.totalStudents} ({Math.round((co.attainedStudents / co.totalStudents) * 100)}%)
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.cieScore}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.seeScore}%</td>
                  <td className="py-3.5 px-4 font-bold text-[#0E382F]">{co.direct}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.indirect}%</td>
                  <td className="py-3.5 px-4 font-black text-[#0E382F]">
                    <span className={`px-2 py-0.5 rounded-md ${
                      co.status === 'MET'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {co.final}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      co.status === 'MET'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {co.status === 'MET' ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          MET
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3 h-3 text-amber-600" />
                          GAP
                        </>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* ========================================================= */}
      {/* 6. MODAL: 1-CLICK COURSE MASTER DOSSIER GENERATOR        */}
      {/* ========================================================= */}
      {showCourseFileModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-start justify-between pb-4 border-b border-[#EEF3F0]">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[#E8F5EF] text-[#0E382F] rounded-2xl">
                  <FileText className="w-6 h-6 text-[#0E382F]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0E382F]">
                    Course Master File Dossier
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    NBA Washington Accord Criterion 3 Certification
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCourseFileModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-[#FAFBF9] p-4 rounded-2xl border border-[#E9EFEA] space-y-2">
                <div className="flex items-center justify-between font-bold text-[#0E382F]">
                  <span>Course Title: {activeCourse.name}</span>
                  <span className="font-mono">{activeCourse.code}</span>
                </div>
                <div className="text-[#52665C]">
                  Instructor: <strong>{activeFaculty.name}</strong> ({activeFaculty.empId}) • {activeCourse.section}
                </div>
                <div className="text-slate-400 text-[11px]">
                  Institution: Lovely Professional University • Academic Year 2026-27 (Odd Semester)
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[10px] font-black uppercase text-slate-400 block">
                  Included Course Dossier Components (Auto-Compiled)
                </span>
                <div className="grid grid-cols-2 gap-2 text-slate-700 font-medium">
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>1. Approved Course Syllabus & L-T-P</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>2. CO-PO & CO-PSO Mapping Matrix</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>3. Assessment Question Blueprints & Rubrics</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>4. Continuous Evaluation (CIE) Marksheets</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>5. Direct & Indirect Attainment Sheets</span>
                  </div>
                  <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>6. CQI Action Taken Report (ATR)</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[#0E382F] text-white rounded-2xl flex items-center justify-between text-xs font-mono">
                <span>DIGITAL VERIFICATION HASH:</span>
                <span className="text-emerald-300 font-bold truncate max-w-[200px]">sha256:7f83b165...4107bc</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setShowCourseFileModal(false)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    showToast(`Course Master File for ${activeCourse.code} sent to network printer.`);
                    setShowCourseFileModal(false);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Dossier</span>
                </button>
                <button
                  onClick={() => {
                    showToast(`Downloading certified Course Dossier (${activeCourse.code}_Course_File.pdf)...`);
                    setShowCourseFileModal(false);
                  }}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-black transition shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Official PDF</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
