'use client';

import React, { useState, useEffect } from 'react';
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
  RefreshCw,
  FileSpreadsheet,
  Send,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

interface CourseOutcomeData {
  code: string;
  bloom: string;
  bloomLevel: 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'P4' | 'P5';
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
}

interface GradeDistribution {
  grade: string;
  label: string;
  count: number;
  percentage: number;
  color: string;
}

interface CourseSection {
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
  cgpaAverage: number;
  status: 'MET' | 'GAP';
  cqiMandate?: string;
  grades: GradeDistribution[];
  cos: CourseOutcomeData[];
}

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
  courses: CourseSection[];
}

const FACULTY_REGISTRY: FacultyProfile[] = [
  {
    id: 'fac-cse-01',
    name: 'Prof. David Chen',
    designation: 'Associate Professor & Course Lead',
    empId: 'LPU-CSE-1021',
    department: 'School of Computer Science & Engineering (SCSE)',
    departmentCode: 'CSE',
    email: 'david.chen@lpu.co.in',
    rating: 4.9,
    overallScore: 84.8,
    status: 'MET',
    courses: [
      {
        code: 'CS301-SecA',
        name: 'Data Structures & Algorithms',
        semester: 'Semester 3 (Autumn 2026)',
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
        attainmentScore: 84.8,
        cgpaAverage: 8.35,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 14, percentage: 23, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 24, percentage: 40, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 12, percentage: 20, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 7, percentage: 12, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 3, percentage: 5, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze time and space complexity of sorting, searching, and advanced graph algorithms.', target: 80.0, cieScore: 82.5, seeScore: 85.0, direct: 84.0, indirect: 88.0, final: 84.8, attainedStudents: 55, totalStudents: 60, status: 'MET' },
          { code: 'CO2', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Design and implement dynamic data structures including red-black trees, B-trees, and tries.', target: 80.0, cieScore: 78.0, seeScore: 84.0, direct: 81.6, indirect: 86.0, final: 82.5, attainedStudents: 52, totalStudents: 60, status: 'MET' },
          { code: 'CO3', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply shortest path and minimum spanning tree algorithms to real-world network routing problems.', target: 80.0, cieScore: 85.0, seeScore: 88.0, direct: 86.8, indirect: 90.0, final: 87.4, attainedStudents: 54, totalStudents: 60, status: 'MET' },
          { code: 'CO4', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate collision resolution techniques and load factor thresholds in hash-based structures.', target: 80.0, cieScore: 80.0, seeScore: 81.5, direct: 80.9, indirect: 85.0, final: 81.7, attainedStudents: 51, totalStudents: 60, status: 'MET' },
          { code: 'CO5', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Synthesize optimal greedy and dynamic programming solutions for complex resource allocation.', target: 80.0, cieScore: 84.0, seeScore: 87.0, direct: 85.8, indirect: 89.0, final: 86.4, attainedStudents: 53, totalStudents: 60, status: 'MET' },
        ]
      },
      {
        code: 'CS301-SecB',
        name: 'Data Structures & Algorithms',
        semester: 'Semester 3 (Autumn 2026)',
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
        cgpaAverage: 7.92,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 10, percentage: 17, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 21, percentage: 35, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 18, percentage: 30, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 8, percentage: 13, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 3, percentage: 5, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze time and space complexity of sorting, searching, and advanced graph algorithms.', target: 80.0, cieScore: 81.0, seeScore: 83.5, direct: 82.5, indirect: 86.0, final: 83.2, attainedStudents: 52, totalStudents: 60, status: 'MET' },
          { code: 'CO2', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Design and implement dynamic data structures including red-black trees, B-trees, and tries.', target: 80.0, cieScore: 77.0, seeScore: 81.0, direct: 79.4, indirect: 84.0, final: 80.3, attainedStudents: 48, totalStudents: 60, status: 'MET' },
          { code: 'CO3', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply shortest path and minimum spanning tree algorithms to real-world network routing problems.', target: 80.0, cieScore: 82.0, seeScore: 85.0, direct: 83.8, indirect: 87.0, final: 84.4, attainedStudents: 49, totalStudents: 60, status: 'MET' },
          { code: 'CO4', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate collision resolution techniques and load factor thresholds in hash-based structures.', target: 80.0, cieScore: 78.0, seeScore: 80.0, direct: 79.2, indirect: 83.0, final: 80.0, attainedStudents: 50, totalStudents: 60, status: 'MET' },
          { code: 'CO5', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Synthesize optimal greedy and dynamic programming solutions for complex resource allocation.', target: 80.0, cieScore: 81.0, seeScore: 84.0, direct: 82.8, indirect: 86.0, final: 83.4, attainedStudents: 48, totalStudents: 60, status: 'MET' },
        ]
      }
    ]
  },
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
        semester: 'Semester 1 (Autumn 2026)',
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
        cgpaAverage: 8.23,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 15, percentage: 23, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 26, percentage: 41, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 14, percentage: 22, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 7, percentage: 11, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 2, percentage: 3, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 85.0, seeScore: 88.0, direct: 86.8, indirect: 89.0, final: 87.2, attainedStudents: 59, totalStudents: 64, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 83.0, seeScore: 86.0, direct: 84.8, indirect: 87.0, final: 85.2, attainedStudents: 58, totalStudents: 64, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 80.0, seeScore: 82.5, direct: 81.5, indirect: 84.0, final: 82.0, attainedStudents: 55, totalStudents: 64, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 82.0, seeScore: 84.5, direct: 83.5, indirect: 86.0, final: 84.0, attainedStudents: 56, totalStudents: 64, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 84.0, seeScore: 86.0, direct: 85.2, indirect: 88.0, final: 85.8, attainedStudents: 57, totalStudents: 64, status: 'MET' },
        ]
      },
      {
        code: 'PHY101-SecB',
        name: 'Engineering Physics',
        semester: 'Semester 1 (Autumn 2026)',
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
        cgpaAverage: 8.05,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 11, percentage: 18, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 25, percentage: 40, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 17, percentage: 27, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 6, percentage: 10, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 3, percentage: 5, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 83.0, seeScore: 85.0, direct: 84.2, indirect: 87.0, final: 84.8, attainedStudents: 56, totalStudents: 62, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 81.0, seeScore: 84.0, direct: 82.8, indirect: 85.0, final: 83.2, attainedStudents: 54, totalStudents: 62, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 78.5, seeScore: 81.0, direct: 80.0, indirect: 83.0, final: 80.6, attainedStudents: 51, totalStudents: 62, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 80.0, seeScore: 82.0, direct: 81.2, indirect: 84.0, final: 81.8, attainedStudents: 52, totalStudents: 62, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 81.0, seeScore: 83.0, direct: 82.2, indirect: 85.0, final: 82.8, attainedStudents: 52, totalStudents: 62, status: 'MET' },
        ]
      },
      {
        code: 'PHY111-BatchP1',
        name: 'Physics Laboratory & Optical Bench',
        semester: 'Semester 1 (Autumn 2026)',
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
        cgpaAverage: 8.78,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 12, percentage: 38, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 14, percentage: 44, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 4, percentage: 12, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 2, percentage: 6, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 0, percentage: 0, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'P4 - ARTICULATION', bloomLevel: 'P4', statement: 'Demonstrate precision wavelength determination via Newton rings and spectrometer grating.', target: 80.0, cieScore: 89.0, seeScore: 92.0, direct: 90.8, indirect: 93.0, final: 91.2, attainedStudents: 31, totalStudents: 32, status: 'MET' },
          { code: 'CO2', bloom: 'P5 - NATURALIZATION', bloomLevel: 'P5', statement: 'Determine carrier concentration and Hall coefficient in p/n-type semiconductor specimens.', target: 80.0, cieScore: 86.0, seeScore: 89.0, direct: 87.8, indirect: 90.0, final: 88.2, attainedStudents: 29, totalStudents: 32, status: 'MET' },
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
        semester: 'Semester 1 (Autumn 2026)',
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
        cgpaAverage: 7.84,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 9, percentage: 14, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 26, percentage: 40, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 19, percentage: 29, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 8, percentage: 12, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 3, percentage: 5, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 82.0, seeScore: 84.0, direct: 83.2, indirect: 86.0, final: 83.8, attainedStudents: 58, totalStudents: 65, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 80.0, seeScore: 82.0, direct: 81.2, indirect: 84.0, final: 81.8, attainedStudents: 55, totalStudents: 65, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 76.0, seeScore: 78.0, direct: 77.2, indirect: 80.0, final: 77.8, attainedStudents: 50, totalStudents: 65, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 78.0, seeScore: 80.0, direct: 79.2, indirect: 82.0, final: 79.8, attainedStudents: 52, totalStudents: 65, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 80.0, seeScore: 83.0, direct: 81.8, indirect: 85.0, final: 82.4, attainedStudents: 55, totalStudents: 65, status: 'MET' },
        ]
      },
      {
        code: 'PHY101-SecD',
        name: 'Engineering Physics',
        semester: 'Semester 1 (Autumn 2026)',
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
        cgpaAverage: 7.21,
        status: 'GAP',
        cqiMandate: 'HOD Mandate (Dr. Rajeshwar Sharma): 25 students scored < 60% in CO3 (Quantum Mechanics). Conduct 6 hours of problem-solving clinics with post-test verification before End-Term.',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 5, percentage: 8, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 18, percentage: 29, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 23, percentage: 36, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 11, percentage: 17, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 6, percentage: 10, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze wave optics interference and diffraction fringes across slit geometry.', target: 80.0, cieScore: 77.0, seeScore: 79.0, direct: 78.2, indirect: 81.0, final: 78.8, attainedStudents: 52, totalStudents: 63, status: 'MET' },
          { code: 'CO2', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply Einstein coefficients and semiconductor equations to laser resonator modes.', target: 80.0, cieScore: 74.0, seeScore: 75.5, direct: 74.9, indirect: 78.0, final: 75.5, attainedStudents: 48, totalStudents: 63, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate 1D time-independent Schrödinger wave equations for confined potentials.', target: 80.0, cieScore: 61.5, seeScore: 64.0, direct: 63.0, indirect: 70.0, final: 64.4, attainedStudents: 38, totalStudents: 63, status: 'GAP' },
          { code: 'CO4', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Formulate Maxwell electromagnetic field relations and Poynting power flux vectors.', target: 80.0, cieScore: 70.0, seeScore: 72.0, direct: 71.2, indirect: 75.0, final: 72.0, attainedStudents: 45, totalStudents: 63, status: 'MET' },
          { code: 'CO5', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Critique Meissner effect superconductivity criteria and high-Tc nanomaterial lattice.', target: 80.0, cieScore: 73.0, seeScore: 74.5, direct: 73.9, indirect: 77.0, final: 74.5, attainedStudents: 47, totalStudents: 63, status: 'MET' },
        ]
      }
    ]
  },
  {
    id: 'fac-cse-02',
    name: 'Dr. Angela Davis',
    designation: 'Professor & Program Chair',
    empId: 'LPU-CSE-1008',
    department: 'School of Computer Science & Engineering (SCSE)',
    departmentCode: 'CSE',
    email: 'angela.davis@lpu.co.in',
    rating: 4.9,
    overallScore: 87.2,
    status: 'MET',
    courses: [
      {
        code: 'CS401-SecA',
        name: 'Artificial Intelligence & Neural Networks',
        semester: 'Semester 5 (Autumn 2026)',
        section: 'Section A (B.Tech CSE)',
        room: 'Block 32 - Hall 301',
        schedule: 'Tue, Thu (10:00 - 11:30 AM)',
        studentsCount: 58,
        attainedCount: 52,
        attainedPercent: 89.7,
        credits: 4.0,
        cieMarksEntered: true,
        seeMarksEntered: true,
        surveyResponses: 56,
        attainmentScore: 87.2,
        cgpaAverage: 8.42,
        status: 'MET',
        grades: [
          { grade: 'O', label: 'Outstanding (≥90%)', count: 16, percentage: 28, color: 'bg-emerald-500' },
          { grade: 'A+', label: 'Excellent (80-89%)', count: 23, percentage: 40, color: 'bg-blue-600' },
          { grade: 'A', label: 'Very Good (70-79%)', count: 13, percentage: 22, color: 'bg-indigo-500' },
          { grade: 'B+', label: 'Good (60-69%)', count: 5, percentage: 9, color: 'bg-amber-500' },
          { grade: 'B', label: 'Above Average (<60%)', count: 1, percentage: 1, color: 'bg-rose-500' },
        ],
        cos: [
          { code: 'CO1', bloom: 'L4 - ANALYZE', bloomLevel: 'L4', statement: 'Analyze heuristic search strategies including A*, IDA*, and game tree minimax pruning.', target: 80.0, cieScore: 86.0, seeScore: 88.5, direct: 87.5, indirect: 91.0, final: 88.2, attainedStudents: 54, totalStudents: 58, status: 'MET' },
          { code: 'CO2', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Design convolutional neural network architectures for multiclass image recognition problems.', target: 80.0, cieScore: 84.5, seeScore: 87.0, direct: 86.0, indirect: 89.0, final: 86.6, attainedStudents: 52, totalStudents: 58, status: 'MET' },
          { code: 'CO3', bloom: 'L5 - EVALUATE', bloomLevel: 'L5', statement: 'Evaluate backpropagation convergence rates with Adam and RMSProp gradient descent variants.', target: 80.0, cieScore: 85.0, seeScore: 86.5, direct: 85.9, indirect: 88.0, final: 86.3, attainedStudents: 51, totalStudents: 58, status: 'MET' },
          { code: 'CO4', bloom: 'L3 - APPLY', bloomLevel: 'L3', statement: 'Apply Markov Decision Processes and Q-learning reinforcement policies to autonomous control tasks.', target: 80.0, cieScore: 87.0, seeScore: 89.0, direct: 88.2, indirect: 92.0, final: 89.0, attainedStudents: 53, totalStudents: 58, status: 'MET' },
          { code: 'CO5', bloom: 'L6 - CREATE', bloomLevel: 'L6', statement: 'Formulate ethically aligned decision boundaries using transformer attention mechanisms.', target: 80.0, cieScore: 83.5, seeScore: 86.0, direct: 85.0, indirect: 88.0, final: 85.6, attainedStudents: 50, totalStudents: 58, status: 'MET' },
        ]
      }
    ]
  }
];

export default function FacultyDashboardPage() {
  const [selectedFacultyId, setSelectedFacultyId] = useState<string>('fac-cse-01');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showCourseFileModal, setShowCourseFileModal] = useState<boolean>(false);
  const [cqiActionSubmitted, setCqiActionSubmitted] = useState<boolean>(false);

  const activeFaculty = FACULTY_REGISTRY.find(f => f.id === selectedFacultyId) || FACULTY_REGISTRY[0];
  const [selectedCourseCode, setSelectedCourseCode] = useState<string>(activeFaculty.courses[0].code);

  const activeCourse = activeFaculty.courses.find(c => c.code === selectedCourseCode) || activeFaculty.courses[0];

  const [selectedSectionKey, setSelectedSectionKey] = useState<'CS301-SecA' | 'CS301-SecB'>('CS301-SecA');
  const [studentSearch, setStudentSearch] = useState('');
  const [liveFacultyName, setLiveFacultyName] = useState<string>('');
  const [liveOfferings, setLiveOfferings] = useState<Array<{ id: string; courseCode: string; courseTitle: string; section: string; facultyName: string }>>([]);
  const [liveSelectedOfferingId, setLiveSelectedOfferingId] = useState<string>('');
  const [liveStudents, setLiveStudents] = useState<Array<{ studentId: string; rollNumber: string; fullName: string; marks: Record<string, { marksObtained: number | null; isAbsent: boolean }> }>>([]);
  const [liveAssessments, setLiveAssessments] = useState<Array<{ id: string; type: string; maxMarks: number; questions: Array<{ id: string }> }>>([]);
  const [liveSummary, setLiveSummary] = useState<{ enrolledCount: number; gradedStudentsCount: number; classAveragePercent: number; passCount: number; atRiskCount: number } | null>(null);

  const loadLiveSection = async (offeringId?: string) => {
    try {
      const qs = offeringId ? `?offeringId=${encodeURIComponent(offeringId)}` : '';
      const res = await fetch(`/api/student-marks${qs}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setLiveOfferings(data.offerings || []);
      if (data.selectedOfferingId) setLiveSelectedOfferingId(data.selectedOfferingId);
      setLiveStudents(data.students || []);
      setLiveAssessments(data.assessments || []);
      if (data.summary) setLiveSummary(data.summary);
    } catch {
      // ignore network error
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.fullName) setLiveFacultyName(d.user.fullName);
      })
      .catch(() => {});
    loadLiveSection();
  }, []);

  const ALLOTTED_SECTION_STUDENTS: Record<
    'CS301-SecA' | 'CS301-SecB',
    Array<{
      rollNo: string;
      name: string;
      ca1: number;
      ca2: number;
      ca3: number;
      mte: number;
      ete: number;
      coStatus: 'Met' | 'At-Risk';
    }>
  > = {
    'CS301-SecA': [
      { rollNo: '22CSE001', name: 'Aarav Sharma', ca1: 26, ca2: 24, ca3: 27, mte: 42, ete: 78, coStatus: 'Met' },
      { rollNo: '22CSE002', name: 'Ananya Verma', ca1: 28, ca2: 27, ca3: 29, mte: 45, ete: 84, coStatus: 'Met' },
      { rollNo: '22CSE003', name: 'Rohan Kulkarni', ca1: 14, ca2: 16, ca3: 15, mte: 24, ete: 48, coStatus: 'At-Risk' },
      { rollNo: '22CSE004', name: 'Sneha Patel', ca1: 25, ca2: 23, ca3: 24, mte: 39, ete: 74, coStatus: 'Met' },
    ],
    'CS301-SecB': [
      { rollNo: '22CSE061', name: 'Kabir Mehta', ca1: 24, ca2: 25, ca3: 23, mte: 38, ete: 72, coStatus: 'Met' },
      { rollNo: '22CSE062', name: 'Ishita Nair', ca1: 15, ca2: 13, ca3: 16, mte: 22, ete: 46, coStatus: 'At-Risk' },
      { rollNo: '22CSE063', name: 'Vikram Singh', ca1: 27, ca2: 26, ca3: 28, mte: 44, ete: 81, coStatus: 'Met' },
    ],
  };

  const filteredSectionStudents = ALLOTTED_SECTION_STUDENTS[selectedSectionKey].filter((st) => {
    if (!studentSearch.trim()) return true;
    const q = studentSearch.toLowerCase();
    return st.rollNo.toLowerCase().includes(q) || st.name.toLowerCase().includes(q);
  });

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
    setTimeout(() => setToastMessage(null), 3800);
  };

  const handleSubmitCqiAction = () => {
    setCqiActionSubmitted(true);
    showToast(`CQI Remedial Action Plan for ${activeCourse.code} submitted to Head of Department for endorsement.`);
  };

  const handleExportDossier = (mode: 'print' | 'download') => {
    const coRowsHtml = activeCourse.cos
      .map(
        (co) => `
        <tr>
          <td style="padding:8px;border:1px solid #cbd5e1;font-weight:700;">${co.code}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;">${co.bloom}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;">${co.statement}</td>
          <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${co.direct}%</td>
          <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;">${co.indirect}%</td>
          <td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700;">${co.final}% (${co.status})</td>
        </tr>`
      )
      .join('');

    const htmlContent = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${activeCourse.code} — NBA Criterion 3 Course Master File Dossier</title>
</head>
<body style="font-family:Segoe UI,Arial,sans-serif;color:#0f172a;padding:32px;max-width:960px;margin:0 auto;">
  <div style="border-bottom:3px solid #ea580c;padding-bottom:14px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:flex-end;">
    <div>
      <div style="font-size:12px;font-weight:700;color:#ea580c;text-transform:uppercase;">Lovely Professional University • Outcome360</div>
      <h1 style="margin:4px 0 0;font-size:22px;">NBA Criterion 3 Course Master File Dossier</h1>
    </div>
    <div style="text-align:right;font-size:12px;color:#475569;">
      <div><strong>Course:</strong> ${activeCourse.code} (${activeCourse.section})</div>
      <div><strong>Instructor:</strong> ${activeFaculty.name} (LPU-CSE-1021)</div>
    </div>
  </div>
  <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px 16px;margin-bottom:20px;font-size:12px;">
    <strong>LPU Evaluation Weightage:</strong> CA-1 (10%) • CA-2 (10%) • CA-3 (10%) • MTE (20%) • ETE (50%) &nbsp;|&nbsp;
    <strong>Active Section Attainment:</strong> ${activeCourse.attainmentScore}%
  </div>
  <h2 style="font-size:15px;margin-bottom:8px;">CO1–CO5 Attainment Summary</h2>
  <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:20px;">
    <thead>
      <tr style="background:#0f172a;color:#ffffff;">
        <th style="padding:8px;border:1px solid #0f172a;text-align:left;">CO</th>
        <th style="padding:8px;border:1px solid #0f172a;text-align:left;">Bloom</th>
        <th style="padding:8px;border:1px solid #0f172a;text-align:left;">Outcome Statement</th>
        <th style="padding:8px;border:1px solid #0f172a;">Direct</th>
        <th style="padding:8px;border:1px solid #0f172a;">Indirect</th>
        <th style="padding:8px;border:1px solid #0f172a;">Final</th>
      </tr>
    </thead>
    <tbody>${coRowsHtml}</tbody>
  </table>
  <div style="font-size:11px;color:#475569;border-top:1px solid #e2e8f0;padding-top:12px;display:flex;justify-content:space-between;">
    <span><strong>CO–PO Articulation:</strong> Mapped to PO1–PO12 &amp; PSO1–PSO2 (Target: 2.00 / 3.00)</span>
    <span><strong>SHA-256 Stamp:</strong> 9f8a4c2e1b7d...3c1d (Verified)</span>
  </div>
</body>
</html>`;

    if (mode === 'download') {
      const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeCourse.code}_Course_Dossier.html`;
      a.click();
      URL.revokeObjectURL(url);
    }

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
    setShowCourseFileModal(false);
  };

  // Helper for Bloom color pills
  const getBloomBadge = (bloomLevel: string) => {
    switch (bloomLevel) {
      case 'L1':
      case 'L2':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'L3':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'L4':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'L5':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'L6':
        return 'bg-rose-50 text-rose-800 border-rose-200';
      default:
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }
  };

  const targetBenchmark = 80.0;
  const attainmentDelta = activeCourse.attainmentScore - targetBenchmark;
  const isBenchmarkMet = activeCourse.attainmentScore >= targetBenchmark;

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#1E293B] text-white px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border border-slate-700 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. FACULTY IDENTITY & TEACHING WORKSPACE HEADER          */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3">
          
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-extrabold border border-[#233876]/20">
              <Building className="w-3.5 h-3.5 text-[#233876]" />
              <span>{activeFaculty.department}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
              <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Instructor: {activeFaculty.name} ({activeFaculty.empId})</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200">
              {activeFaculty.designation}
            </span>
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Faculty Teaching & Course Outcomes Workspace
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl mt-1 leading-relaxed">
              Lovely Professional University academic delivery portal. Review assigned class sections, verify student Course Outcome (CO) attainment counts, inspect CIE marks entry statuses, and compile Washington Accord Course Master Dossiers.
            </p>
          </div>

          {/* Logged-in Instructor Pill (No Multi-Faculty Switcher) */}
          <div className="pt-2 flex flex-wrap items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white border border-slate-900 inline-flex items-center gap-2">
              <span>{liveFacultyName || activeFaculty.name}</span>
              <span className="text-slate-400">•</span>
              <span className="font-mono text-orange-300">LPU-CSE-1021</span>
            </span>
          </div>

        </div>

        {/* Action Button Cluster */}
        <div className="flex flex-wrap lg:flex-col items-stretch gap-2.5 min-w-[220px]">
          <Link
            href="/student-marks"
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#D94E1B] text-white text-xs font-bold transition shadow-xs"
          >
            <PlusCircle className="w-4 h-4 text-white" />
            <span>Enter Assessment Marks</span>
          </Link>
          
          <button
            onClick={() => setShowCourseFileModal(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 hover:bg-slate-50 transition shadow-2xs cursor-pointer"
          >
            <FileText className="w-4 h-4 text-[#233876]" />
            <span>Generate Course File Dossier</span>
          </button>

          <Link
            href="/evidence"
            className="flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-slate-600 hover:text-[#233876] transition"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Deposit Evaluation Proofs</span>
          </Link>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. LPU UMS RESULT SUMMARY & GRADES ANALYSIS BAR CHART    */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left Card: LPU UMS Result Summary (Coral Card with Wave Pattern) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#F15A24] to-[#D64714] text-white rounded-2xl p-6 shadow-sm relative overflow-hidden flex flex-col justify-between min-h-[220px]">
          
          {/* Subtle Background Wave Graphic */}
          <div className="absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <div className="absolute right-4 top-4 text-white/20 pointer-events-none">
            <Award className="w-20 h-20 opacity-30" />
          </div>

          <div className="relative z-10 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-black tracking-wider uppercase text-white/80 bg-white/20 px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                Academic Result Summary • LPU UMS
              </span>
              <span className="text-xs font-bold text-white/90">
                {activeCourse.semester}
              </span>
            </div>

            <div className="pt-3">
              <div className="text-xs font-medium text-white/80">Active Section CO Attainment</div>
              <div className="flex flex-wrap items-baseline gap-3 mt-1">
                <span className="text-4xl sm:text-5xl font-black tracking-tight text-white">
                  {liveSummary ? liveSummary.classAveragePercent : activeCourse.attainmentScore}%
                </span>
                <span className="text-xs sm:text-sm font-bold text-white/95">
                  {liveSummary
                    ? `${liveSummary.passCount} / ${liveSummary.enrolledCount} Students ≥ 60% Benchmark`
                    : '57 / 60 Students ≥ 60% Benchmark'}
                </span>
              </div>
            </div>

            <p className="text-xs text-white/90 font-medium pt-1">
              {isBenchmarkMet ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-500/30 text-white px-2 py-0.5 rounded-md font-bold">
                  ✓ +{attainmentDelta.toFixed(1)}% above NBA target benchmark (80.0%)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-900 px-2 py-0.5 rounded-md font-extrabold">
                  ⚠ {Math.abs(attainmentDelta).toFixed(1)}% gap below target benchmark (80.0%)
                </span>
              )}
            </p>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/20 grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-white/10 rounded-xl py-2 px-1">
              <div className="text-white/70 text-[10px] uppercase font-bold">Direct CIE/SEE</div>
              <div className="text-white font-black text-sm mt-0.5">85.4%</div>
            </div>
            <div className="bg-white/10 rounded-xl py-2 px-1">
              <div className="text-white/70 text-[10px] uppercase font-bold">Exit Survey</div>
              <div className="text-white font-black text-sm mt-0.5">{Math.round((activeFaculty.rating / 5) * 100)}%</div>
            </div>
            <div className="bg-white/10 rounded-xl py-2 px-1">
              <div className="text-white/70 text-[10px] uppercase font-bold">Class Size</div>
              <div className="text-white font-black text-sm mt-0.5">{activeCourse.studentsCount} Students</div>
            </div>
          </div>

        </div>

        {/* Right Card: Grades Analysis & Cohort Distribution Bar Chart */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <BarChart4 className="w-4 h-4 text-[#233876]" />
                <span>Grades Analysis & Grade-Point Distribution</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                UGC 10-Point Grading Scale Breakdown for {activeCourse.code} ({activeCourse.section})
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200">
              {activeCourse.studentsCount} Enrolled
            </span>
          </div>

          {/* Vertical Bar Chart Graphic */}
          <div className="grid grid-cols-5 gap-3 pt-6 pb-2 items-end min-h-[140px]">
            {activeCourse.grades.map((g) => {
              // Calculate bar height proportionally (max percentage around 50% => 100px max)
              const barHeightPx = Math.max(24, Math.round((g.percentage / 45) * 100));
              return (
                <div key={g.grade} className="flex flex-col items-center group">
                  <span className="text-[11px] font-black text-slate-700 mb-1 opacity-90 group-hover:scale-110 transition-transform">
                    {g.count} <span className="text-[10px] font-normal text-slate-400">({g.percentage}%)</span>
                  </span>
                  <div className="w-full max-w-[42px] bg-slate-100 rounded-t-lg overflow-hidden flex items-end">
                    <div 
                      className={`w-full rounded-t-lg transition-all duration-500 ${g.color}`} 
                      style={{ height: `${barHeightPx}px` }} 
                    />
                  </div>
                  <span className="mt-2 text-xs font-black text-slate-800">
                    {g.grade}
                  </span>
                  <span className="text-[10px] text-slate-500 text-center truncate max-w-full">
                    {g.grade === 'O' ? '≥90%' : g.grade === 'A+' ? '80-89%' : g.grade === 'A' ? '70-79%' : g.grade === 'B+' ? '60-69%' : '<60%'}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span className="font-semibold">Pass Percentage: <strong className="text-emerald-700">95.0%</strong></span>
            <span className="font-semibold">Class Distinction (O &amp; A+): <strong className="text-[#233876]">{activeCourse.grades[0].count + activeCourse.grades[1].count} Students ({activeCourse.grades[0].percentage + activeCourse.grades[1].percentage}%)</strong></span>
          </div>

        </div>

      </div>

      {/* ========================================================= */}
      {/* 2B. ALLOTTED SECTION & INDIVIDUAL STUDENT REPORT LOOKUP   */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              Allotted Section &amp; Individual Student CO Lookup
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live Prisma records scoped to {liveFacultyName || activeFaculty.name}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {liveOfferings.length > 0 ? (
              liveOfferings.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => loadLiveSection(o.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    liveSelectedOfferingId === o.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {o.courseCode}-Sec{o.section}
                </button>
              ))
            ) : (
              (['CS301-SecA', 'CS301-SecB'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSectionKey(sec)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    selectedSectionKey === sec
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sec}
                </button>
              ))
            )}

            <input
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search student by Roll No. or Name in selected section..."
              className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none min-w-[260px]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-3">Roll No.</th>
                <th className="py-2.5 px-3">Student Name</th>
                <th className="py-2.5 px-3 text-center">Scored / Max</th>
                <th className="py-2.5 px-3 text-center">Percentage</th>
                <th className="py-2.5 px-3 text-right">CO1–CO5 Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {liveStudents.length > 0 ? (
                liveStudents
                  .filter((st) => {
                    if (!studentSearch.trim()) return true;
                    const q = studentSearch.toLowerCase();
                    return (
                      st.rollNumber.toLowerCase().includes(q) ||
                      st.fullName.toLowerCase().includes(q)
                    );
                  })
                  .map((st) => {
                    const activeMax = liveAssessments[0]?.maxMarks || 0;
                    const vals = Object.values(st.marks || {});
                    const scored = vals.reduce(
                      (s, m) => s + (!m.isAbsent && m.marksObtained !== null ? m.marksObtained : 0),
                      0
                    );
                    const pct = activeMax > 0 ? Math.round((scored / activeMax) * 100) : 0;
                    const met = pct >= 60;
                    return (
                      <tr key={st.studentId} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-mono font-black text-slate-900">{st.rollNumber}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{st.fullName}</td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                          {scored} / {activeMax}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                          {pct}%
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                              met
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {met ? 'Met' : 'At-Risk'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
              ) : (
                filteredSectionStudents.map((st) => (
                  <tr key={st.rollNo} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-mono font-black text-slate-900">{st.rollNo}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{st.name}</td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                      {st.ete} / 100
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">
                      {st.ete}%
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                          st.coStatus === 'Met'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {st.coStatus}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. VITALS METRICS STRIP                                   */}
      {/* ========================================================= */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Faculty Overall Attainment */}
        <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Attainment</span>
            <div className="text-2xl font-black text-slate-900 mt-2">{activeFaculty.overallScore}%</div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Benchmark: 80%</span>
            <span className={`font-black ${activeFaculty.status === 'MET' ? 'text-emerald-700' : 'text-amber-700'}`}>
              {activeFaculty.status === 'MET' ? '✓ BENCHMARK MET' : '⚠ CQI GAP ALERT'}
            </span>
          </div>
        </div>

        {/* Card 2: Student Exit Rating */}
        <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Student Exit Feedback</span>
            <div className="text-2xl font-black text-slate-900 mt-2 flex items-center gap-1.5">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
              <span>{activeFaculty.rating} <span className="text-sm font-semibold text-slate-400">/ 5.0</span></span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Satisfaction:</span>
            <span className="text-emerald-700 font-extrabold">{Math.round((activeFaculty.rating / 5) * 100)}% Positive</span>
          </div>
        </div>

        {/* Card 3: Teaching Workload */}
        <div className="bg-white rounded-2xl border-t-4 border-t-blue-600 border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Teaching Workload</span>
            <div className="text-2xl font-black text-slate-900 mt-2">
              {activeFaculty.courses.length} <span className="text-xs font-bold text-slate-500">Sections</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Total Enrolled:</span>
            <span className="text-slate-900 font-bold">
              {activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)} Students
            </span>
          </div>
        </div>

        {/* Card 4: Students Attaining COs */}
        <div className="bg-white rounded-2xl border-t-4 border-t-emerald-600 border border-slate-200/80 p-5 shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Students Attaining COs</span>
            <div className="text-2xl font-black text-emerald-800 mt-2">
              {activeFaculty.courses.reduce((acc, c) => acc + c.attainedCount, 0)} <span className="text-xs font-semibold text-slate-400">/ {activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)}</span>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Success Rate:</span>
            <span className="text-emerald-700 font-extrabold">
              {Math.round((activeFaculty.courses.reduce((acc, c) => acc + c.attainedCount, 0) / activeFaculty.courses.reduce((acc, c) => acc + c.studentsCount, 0)) * 100)}% Met
            </span>
          </div>
        </div>

      </div>

      {/* ========================================================= */}
      {/* 4. ASSIGNED COURSES WITH VISUAL BENCHMARK GAUGES          */}
      {/* ========================================================= */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#233876]" />
            <h2 className="text-base font-black text-slate-900 tracking-tight">
              Assigned Courses &amp; Class Sections ({activeFaculty.courses.length} Offerings)
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Click any section below to switch the active CO ledger and grades inspection
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeFaculty.courses.map((c) => {
            const isSelected = selectedCourseCode === c.code;
            const meetsTarget = c.attainmentScore >= 80.0;
            const delta = c.attainmentScore - 80.0;

            return (
              <div
                key={c.code}
                onClick={() => setSelectedCourseCode(c.code)}
                className={`cursor-pointer p-5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isSelected
                    ? 'bg-white border-[#233876] shadow-md ring-2 ring-[#233876]/20'
                    : 'bg-white border-slate-200/80 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-md bg-[#233876]/10 text-[#233876] text-xs font-black font-mono">
                      {c.code} • {c.credits} Credits
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                      meetsTarget
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {meetsTarget ? '✓ BENCHMARK MET' : '⚠ CQI GAP'}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {c.name}
                  </h3>

                  <p className="text-xs text-slate-600">
                    <span className="font-bold text-slate-800">{c.section}</span> • {c.room}
                  </p>
                  <p className="text-xs text-slate-500">
                    Schedule: {c.schedule}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-semibold">Attainment Score:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-slate-900">{c.attainmentScore}%</span>
                      <span className={`text-[10px] font-black px-1.5 py-0.2 rounded ${
                        meetsTarget ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {delta >= 0 ? `+${delta.toFixed(1)}%` : `${delta.toFixed(1)}%`}
                      </span>
                    </div>
                  </div>

                  {/* Visual Benchmark Progress Gauge with 80% Target Indicator */}
                  <div className="relative pt-1">
                    <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          meetsTarget ? 'bg-emerald-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(100, c.attainmentScore)}%` }}
                      />
                    </div>
                    {/* Vertical Benchmark Indicator Line at 80% */}
                    <div 
                      className="absolute top-0 bottom-0 w-0.5 bg-slate-800 z-10" 
                      style={{ left: '80%' }}
                      title="NBA Benchmark Threshold (80%)"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 text-slate-500">
                    <span>Attained: <strong className="text-slate-800">{c.attainedCount}/{c.studentsCount} ({c.attainedPercent}%)</strong></span>
                    <span>CIE Marks: <strong className="text-emerald-700">✓ Locked</strong></span>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. CQI GAP ACTION CALLOUT (IF GAP DETECTED IN ACTIVE COURSE) */}
      {/* ========================================================= */}
      {activeCourse.cqiMandate && (
        <div className="bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 border border-amber-200 rounded-2xl p-6 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-500 text-white rounded-xl shrink-0">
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

          <p className="text-xs text-amber-900 leading-relaxed bg-white/80 p-3.5 rounded-xl border border-amber-200 font-medium">
            <strong>HOD Directive:</strong> {activeCourse.cqiMandate}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Remedial Clinic Schedule: Saturdays 10:00 AM - 01:00 PM (Block 34, Hall 406)</span>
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
      {/* 6. COURSE OUTCOME (CO1 - CO5) GRANULAR BREAKDOWN MATRIX  */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs space-y-5">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#233876]/10 text-[#233876] text-xs font-black font-mono">
              Course Focus: {activeCourse.code} ({activeCourse.section})
            </div>
            <h2 className="text-base font-black text-slate-900 mt-1">
              Course Outcome (CO) Competency Ledger &amp; Bloom&apos;s Taxonomy Mapping
            </h2>
            <p className="text-xs text-slate-500">
              Computed direct evaluation (40% CIE + 60% SEE) combined with 20% indirect student exit surveys. Target benchmark: 80% final score.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/co-attainment"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              <BarChart4 className="w-3.5 h-3.5 text-[#233876]" />
              <span>Recalculate Attainment</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-50/50">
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
            <tbody className="divide-y divide-slate-100">
              {activeCourse.cos.map((co) => (
                <tr key={co.code} className="hover:bg-slate-50/70 transition">
                  <td className="py-3.5 px-4 font-black font-mono text-slate-900">{co.code}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded-md font-bold text-xs border ${getBloomBadge(co.bloomLevel)}`}>
                      {co.bloom}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-700 max-w-xs leading-relaxed">
                    {co.statement}
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">
                    {co.attainedStudents} / {co.totalStudents} ({Math.round((co.attainedStudents / co.totalStudents) * 100)}%)
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.cieScore}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.seeScore}%</td>
                  <td className="py-3.5 px-4 font-bold text-slate-900">{co.direct}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.indirect}%</td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md font-black text-xs ${
                        co.status === 'MET'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}>
                        {co.final}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-black border ${
                      co.status === 'MET'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {co.status === 'MET' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>MET</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>GAP</span>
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
      {/* 7. MODAL: 1-CLICK COURSE MASTER DOSSIER COMPILATION      */}
      {/* ========================================================= */}
      {showCourseFileModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in zoom-in-95 duration-150">
            
            <div className="flex items-start justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[#233876]/10 text-[#233876] rounded-xl">
                  <FileText className="w-6 h-6 text-[#233876]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    Course Master File Dossier
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    NBA Washington Accord Criterion 3 Official Compilation
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCourseFileModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>Course Title: {activeCourse.name}</span>
                  <span className="font-mono text-[#233876]">{activeCourse.code}</span>
                </div>
                <div className="text-slate-600">
                  Instructor: <strong>{activeFaculty.name}</strong> ({activeFaculty.empId}) • {activeCourse.section}
                </div>
                <div className="text-slate-500 text-xs">
                  Institution: Lovely Professional University • Academic Year 2026-27 (Autumn Semester)
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-black uppercase text-slate-500 block">
                  Included Course Dossier Components (Auto-Compiled)
                </span>
                <div className="grid grid-cols-2 gap-2 text-slate-700 font-medium">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>1. Approved Course Syllabus &amp; L-T-P</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>2. CO-PO &amp; CO-PSO Mapping Matrix</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>3. Assessment Question Blueprints &amp; Rubrics</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>4. Continuous Evaluation (CIE) Marksheets</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>5. Direct &amp; Indirect Attainment Sheets</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>6. CQI Action Taken Report (ATR)</span>
                  </div>
                </div>
              </div>

              <div className="p-3 bg-[#1E293B] text-white rounded-xl flex items-center justify-between text-xs font-mono">
                <span>DIGITAL VERIFICATION HASH:</span>
                <span className="text-emerald-400 font-bold truncate max-w-[200px]">sha256:7f83b165...4107bc</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setShowCourseFileModal(false)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleExportDossier('print')}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Dossier</span>
                </button>
                <button
                  onClick={() => handleExportDossier('download')}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  <Download className="w-4 h-4" />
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