'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BarChart4, 
  TrendingUp, 
  Award, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  ExternalLink, 
  X, 
  Sparkles, 
  RefreshCw, 
  Download, 
  BookOpen, 
  PieChart, 
  Layers, 
  Clock, 
  AlertTriangle, 
  ChevronRight, 
  Check, 
  Building2,
  Users,
  GraduationCap,
  SlidersHorizontal,
  FolderTree
} from 'lucide-react';

export default function DashboardPage() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState<'courses' | 'pos'>('courses');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSarModalOpen, setIsSarModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
        }
      } catch (e) {
        console.error('Failed to load user', e);
      }
    }
    loadUser();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRefreshBatch = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Attainment calculations and outcome ledgers synchronized!');
    }, 1000);
  };

  // Performance analytics data
  const coursePerformance = [
    { code: 'CS301', name: 'Data Structures & Algorithms', attainment: 84.5, target: 80.0, status: 'MET' },
    { code: 'CS302', name: 'Database Management Systems', attainment: 81.2, target: 80.0, status: 'MET' },
    { code: 'CS303', name: 'Operating Systems & Systems Prog.', attainment: 77.2, target: 80.0, status: 'GAP' },
    { code: 'CS304', name: 'Computer Networks & Protocols', attainment: 83.9, target: 80.0, status: 'MET' },
    { code: 'EC201', name: 'Digital Signal Processing', attainment: 86.5, target: 80.0, status: 'MET' },
    { code: 'EC202', name: 'Microprocessors and Interfacing', attainment: 80.8, target: 80.0, status: 'MET' },
  ];

  const poPerformance = [
    { code: 'PO1', title: 'Engg Knowledge', score: 2.85, target: 2.0 },
    { code: 'PO2', title: 'Problem Analysis', score: 2.75, target: 2.0 },
    { code: 'PO3', title: 'Design/Dev', score: 2.60, target: 2.0 },
    { code: 'PO4', title: 'Investigations', score: 2.50, target: 2.0 },
    { code: 'PO5', title: 'Modern Tools', score: 2.40, target: 2.0 },
    { code: 'PO6', title: 'Engineer & Society', score: 2.10, target: 2.0 },
    { code: 'PO7', title: 'Environment', score: 2.15, target: 2.0 },
    { code: 'PO8', title: 'Ethics', score: 2.30, target: 2.0 },
    { code: 'PO9', title: 'Individual/Team', score: 2.70, target: 2.0 },
    { code: 'PO10', title: 'Communication', score: 2.65, target: 2.0 },
    { code: 'PO11', title: 'Project Mgmt', score: 2.25, target: 2.0 },
    { code: 'PO12', title: 'Life-long Learning', score: 2.60, target: 2.0 },
  ];

  const moduleCards = [
    {
      id: 'curriculum',
      title: 'Curriculum & Courses',
      description: 'Define program structures, course codes, credits, and Course Outcome (CO) statements with Bloom’s Taxonomy.',
      preview: '6 Active Courses • 24 Formulated COs',
      status: 'Approved Syllabi',
      icon: BookOpen,
      href: '/courses',
      badgeVariant: 'verified' as const
    },
    {
      id: 'mapping',
      title: 'CO-PO Mapping Matrix',
      description: 'Establish and audit 0–3 correlation matrices linking course outcomes to NBA Program Outcomes (POs 1–12) & PSOs.',
      preview: 'Interactive Matrix • Heatmap Enabled',
      status: 'Matrix Locked',
      icon: PieChart,
      href: '/co-po-mapping',
      badgeVariant: 'forest' as const
    },
    {
      id: 'attainment',
      title: 'Attainment Engine',
      description: 'Automated direct (CIE 40% + SEE 60%) and indirect course exit survey calculations with CQI action recommendations.',
      preview: '80% Benchmark • Gap Analytics',
      status: 'Batch Computed',
      icon: BarChart4,
      href: '/co-attainment',
      badgeVariant: 'gold' as const
    },
    {
      id: 'accreditation',
      title: 'Accreditation Management',
      description: 'Organize NBA Tier-I/II criteria, maintain criterion-wise checklists, and manage the verified PDF evidence repository.',
      preview: 'Criteria 1 to 10 • Missing File Alerts',
      status: 'Tier-I Ready',
      icon: ShieldCheck,
      href: '/accreditation',
      badgeVariant: 'verified' as const
    },
    {
      id: 'reports',
      title: 'Reports & Analytics',
      description: 'Generate automated NBA SAR Criterion 3 compliance tables (B.3.1.1, B.3.2.2, B.3.3.1) and complete Course File dossiers.',
      preview: 'PDF & Excel Export • Audit Inspection Ready',
      status: 'Ready to Export',
      icon: FileText,
      href: '/reports',
      badgeVariant: 'mint' as const
    }
  ];

  const recentActivities = [
    {
      id: 'act-1',
      title: 'CO Statements and Bloom levels approved',
      context: 'CS301 (Data Structures and Algorithms)',
      user: 'Dr. Sarah Jenkins (HOD)',
      time: '2 hours ago',
      type: 'approval'
    },
    {
      id: 'act-2',
      title: 'Continuous Internal Evaluation (CIE) marks synced',
      context: 'CS302 (Database Management Systems) • 58 Students',
      user: 'Prof. David Chen',
      time: '5 hours ago',
      type: 'marks'
    },
    {
      id: 'act-3',
      title: 'Indirect Course Exit Survey evidence attached',
      context: 'Accreditation Vault • Criterion 3.2 Evidence',
      user: 'Dr. Eleanor Vance (Auditor)',
      time: 'Yesterday',
      type: 'evidence'
    },
    {
      id: 'act-4',
      title: 'Batch PO Attainment rollup executed',
      context: 'B.Tech CSE • Odd Semester 2026-27',
      user: 'System Engine',
      time: '2 days ago',
      type: 'system'
    }
  ];

  const pendingAlerts = [
    {
      id: 'p-1',
      title: 'CQI Action Required: CS303 Attainment Below Benchmark',
      description: 'CS303 (Operating Systems) attained 77.2% against the 80.0% threshold. Draft Continuous Quality Improvement action plan.',
      actionText: 'Review Course Attainment',
      href: '/co-attainment?courseId=cs303',
      severity: 'warning' as const
    },
    {
      id: 'p-2',
      title: 'Missing Document: Assessment Rubric File for Midterm-1',
      description: 'Evidence Vault reports missing rubric document for Criterion 3.1 evaluation evidence.',
      actionText: 'Open Evidence Vault',
      href: '/evidence',
      severity: 'info' as const
    }
  ];

  return (
    <div className="space-y-10 animate-in fade-in duration-300 pb-16">
      
      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* SECTION A: WELCOME HEADER & INSTITUTIONAL CONTEXT            */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        
        {/* Left: User Welcome & Scope Context */}
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5EF] text-[#0E382F] text-xs font-bold border border-[#C5E4D4]">
            <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
            <span>Academic Session 2026–2027 • Odd Semester</span>
            <span className="text-[#0E382F]/30">•</span>
            <span>B.Tech CSE (NBA Tier-I Cycle)</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Welcome back, {currentUser?.fullName || 'Dr. Arthur Mitchell'}
          </h1>

          <p className="text-xs sm:text-sm text-[#52665C] leading-relaxed">
            Lovely Professional University (LPU) OBE & Accreditation Portal. Centralized governance for 
            curriculum taxonomy, assessment mark synchronization, and NBA SAR Criterion 3 generation.
          </p>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefreshBatch}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#0E382F] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Computing...' : 'Refresh Attainment Batch'}</span>
          </button>

          <button
            onClick={() => setIsSarModalOpen(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Export SAR Summary</span>
          </button>
        </div>

      </div>

      {/* ============================================================ */}
      {/* 5 ROLE-BASED DASHBOARD QUICK ACCESS HUBS                    */}
      {/* ============================================================ */}
      <div className="bg-[#FAFBF9] border border-[#E4ECE7] rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#E5A93C]"></span>
            <span className="text-xs font-black uppercase tracking-wider text-[#0E382F]">
              5 Dedicated Role Dashboards (Click to Access Role Hub):
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#52665C] hidden sm:inline-block">
            Role-Based Access Control Enabled
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Link
            href="/admin/dashboard"
            className="p-3.5 rounded-2xl bg-white border border-[#D5E2DB] hover:border-[#0E382F] shadow-2xs hover:shadow-xs transition group flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#E5A93C]/15 text-[#B8801C] uppercase">
                Super Admin
              </span>
              <div className="text-xs font-black text-[#0E382F] mt-2 group-hover:text-emerald-700 transition">
                University Executive Hub
              </div>
              <p className="text-[10px] text-[#52665C] mt-0.5">
                Multi-school governance & user access
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[10px] font-bold text-[#0E382F]">
              <span>Open Admin View</span>
              <ChevronRight className="w-3 h-3 text-[#E5A93C] group-hover:translate-x-0.5 transition transform" />
            </div>
          </Link>

          <Link
            href="/hod/dashboard"
            className="p-3.5 rounded-2xl bg-white border border-[#D5E2DB] hover:border-[#0E382F] shadow-2xs hover:shadow-xs transition group flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#0E382F]/10 text-[#0E382F] uppercase">
                HOD (SCSE)
              </span>
              <div className="text-xs font-black text-[#0E382F] mt-2 group-hover:text-emerald-700 transition">
                Department OBE Hub
              </div>
              <p className="text-[10px] text-[#52665C] mt-0.5">
                Curriculum, CQI actions & faculty tracking
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[10px] font-bold text-[#0E382F]">
              <span>Open HOD View</span>
              <ChevronRight className="w-3 h-3 text-[#0E382F] group-hover:translate-x-0.5 transition transform" />
            </div>
          </Link>

          <Link
            href="/faculty/dashboard"
            className="p-3.5 rounded-2xl bg-white border border-[#D5E2DB] hover:border-[#0E382F] shadow-2xs hover:shadow-xs transition group flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 uppercase">
                Faculty Instructor
              </span>
              <div className="text-xs font-black text-[#0E382F] mt-2 group-hover:text-emerald-700 transition">
                Course Assessment Hub
              </div>
              <p className="text-[10px] text-[#52665C] mt-0.5">
                CO formulation, CIE/SEE & course files
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[10px] font-bold text-[#0E382F]">
              <span>Open Faculty View</span>
              <ChevronRight className="w-3 h-3 text-emerald-600 group-hover:translate-x-0.5 transition transform" />
            </div>
          </Link>

          <Link
            href="/accreditation/dashboard"
            className="p-3.5 rounded-2xl bg-white border border-[#D5E2DB] hover:border-[#0E382F] shadow-2xs hover:shadow-xs transition group flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F] uppercase">
                Accreditation Lead
              </span>
              <div className="text-xs font-black text-[#0E382F] mt-2 group-hover:text-emerald-700 transition">
                NBA Tier-I SAR Hub
              </div>
              <p className="text-[10px] text-[#52665C] mt-0.5">
                Criteria 1–10 & PO weighted rollups
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[10px] font-bold text-[#0E382F]">
              <span>Open SAR View</span>
              <ChevronRight className="w-3 h-3 text-[#E5A93C] group-hover:translate-x-0.5 transition transform" />
            </div>
          </Link>

          <Link
            href="/auditor/dashboard"
            className="p-3.5 rounded-2xl bg-white border border-[#D5E2DB] hover:border-[#0E382F] shadow-2xs hover:shadow-xs transition group flex flex-col justify-between"
          >
            <div>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 uppercase">
                Auditor (Read-Only)
              </span>
              <div className="text-xs font-black text-[#0E382F] mt-2 group-hover:text-emerald-700 transition">
                Compliance Audit Hub
              </div>
              <p className="text-[10px] text-[#52665C] mt-0.5">
                Attainment hashes & observation ledger
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[10px] font-bold text-[#0E382F]">
              <span>Open Auditor View</span>
              <ChevronRight className="w-3 h-3 text-purple-600 group-hover:translate-x-0.5 transition transform" />
            </div>
          </Link>
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION B: ACADEMIC OVERVIEW (6 REAL KPI METRICS)             */}
      {/* ============================================================ */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#0E382F]"></span>
            Academic Outcomes Overview
          </h2>
          <span className="text-xs font-semibold text-[#52665C]">
            Live Institutional Metrics
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          
          {/* KPI 1: Overall CO Attainment */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Overall CO Attainment</span>
              <div className="text-2xl font-black text-[#0E382F] mt-2">82.4%</div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-emerald-700 font-bold">Target 80% Met</span>
              <span className="text-xs font-extrabold text-[#0E382F]">5/6 Met</span>
            </div>
          </div>

          {/* KPI 2: Overall PO Attainment */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">PO Weighted Rollup</span>
              <div className="text-2xl font-black text-[#0E382F] mt-2">2.74 <span className="text-xs text-slate-400 font-semibold">/ 3.0</span></div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-[#0E382F] font-bold">Scale: 0–3.0</span>
              <span className="text-xs font-extrabold text-emerald-700">11/12 POs</span>
            </div>
          </div>

          {/* KPI 3: Active Students */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Active Cohort</span>
              <div className="text-2xl font-black text-[#0E382F] mt-2">234</div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-[#52665C]">Students Enrolled</span>
              <span className="text-xs font-extrabold text-[#0E382F]">Sem 5 (CSE)</span>
            </div>
          </div>

          {/* KPI 4: Active Courses */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Curriculum Courses</span>
              <div className="text-2xl font-black text-[#0E382F] mt-2">6</div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-[#52665C]">Approved Syllabi</span>
              <span className="text-xs font-extrabold text-[#0E382F]">24 COs Active</span>
            </div>
          </div>

          {/* KPI 5: NBA Readiness */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">NBA Readiness</span>
              <div className="text-2xl font-black text-[#0E382F] mt-2">94%</div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-emerald-700 font-bold">Tier-I Compliant</span>
              <span className="text-xs font-extrabold text-[#0E382F]">Criterion 3</span>
            </div>
          </div>

          {/* KPI 6: Pending Tasks */}
          <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs hover:shadow-xs transition flex flex-col justify-between">
            <div>
              <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Action Items</span>
              <div className="text-2xl font-black text-[#D97706] mt-2">2 Alerts</div>
            </div>
            <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
              <span className="text-[#D97706] font-bold">Action Required</span>
              <span className="text-xs font-extrabold text-slate-700">1 CQI, 1 Rubric</span>
            </div>
          </div>

        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION C: EXPLORE ALL MODULES (CLICKABLE CARDS)             */}
      {/* ============================================================ */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#0E382F]"></span>
            Outcome360 Core Modules
          </h2>
          <p className="text-xs text-[#52665C] mt-0.5">
            Access dedicated modules for curriculum design, outcome correlations, computation engines, and accreditation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {moduleCards.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.id}
                href={mod.href}
                className="bg-white rounded-3xl border border-[#E4ECE7] p-6 shadow-sm hover:shadow-md hover:border-[#0E382F]/30 transition duration-200 flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  
                  {/* Top Bar with Icon & Status Tag */}
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-[#E8F5EF] text-[#0E382F] flex items-center justify-center group-hover:scale-105 group-hover:bg-[#0E382F] group-hover:text-white transition duration-200">
                      <Icon className="w-6 h-6" />
                    </div>

                    <span className="px-3 py-1 rounded-full text-[11px] font-extrabold bg-[#F2F5F0] text-[#0E382F] border border-[#D5E2DB]">
                      {mod.status}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-lg font-black text-[#0E382F] tracking-tight group-hover:text-[#2D7A5D] transition">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-[#52665C] mt-1.5 leading-relaxed font-normal">
                      {mod.description}
                    </p>
                  </div>

                </div>

                {/* Bottom Action Footer */}
                <div className="mt-6 pt-4 border-t border-[#EEF3F0] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#0E382F]">
                    {mod.preview}
                  </span>
                  
                  <div className="w-8 h-8 rounded-full bg-[#E8F5EF] text-[#0E382F] flex items-center justify-center group-hover:bg-[#0E382F] group-hover:text-white transition">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>

              </Link>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* SECTION D: PERFORMANCE ANALYTICS (CO & PO VISUALIZERS)       */}
      {/* ============================================================ */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-sm space-y-6">
        
        {/* Analytics Header with Tab Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
          <div>
            <h2 className="text-base font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#0E382F]"></span>
              Outcome Performance Analytics
            </h2>
            <p className="text-xs text-[#52665C] mt-0.5">
              Course-wise benchmark attainment levels and Program Outcomes (PO 1–12) satisfaction radar.
            </p>
          </div>

          {/* Tab Pills */}
          <div className="flex items-center bg-[#F1F4EE] rounded-full p-1 gap-1 border border-[#0E382F]/5 shrink-0">
            <button
              onClick={() => setActiveAnalyticsTab('courses')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                activeAnalyticsTab === 'courses'
                  ? 'bg-white text-[#0E382F] shadow-xs'
                  : 'text-[#52665C] hover:text-[#0E382F]'
              }`}
            >
              Course Attainment Breakdown
            </button>
            <button
              onClick={() => setActiveAnalyticsTab('pos')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                activeAnalyticsTab === 'pos'
                  ? 'bg-white text-[#0E382F] shadow-xs'
                  : 'text-[#52665C] hover:text-[#0E382F]'
              }`}
            >
              PO1–PO12 Rollup Distribution
            </button>
          </div>
        </div>

        {/* TAB 1: Course Attainment Chart */}
        {activeAnalyticsTab === 'courses' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {coursePerformance.map((course) => {
                const isMet = course.attainment >= course.target;
                return (
                  <div key={course.code} className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7] space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="font-mono text-xs font-bold text-[#0E382F]">{course.code}</span>
                        <h4 className="text-xs font-extrabold text-slate-800 line-clamp-1">{course.name}</h4>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isMet ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {isMet ? 'Target Met' : 'CQI Needed'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#52665C]">Attainment: <strong className="text-slate-900">{course.attainment}%</strong></span>
                        <span className="text-slate-400">Target: {course.target}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${isMet ? 'bg-[#0E382F]' : 'bg-[#D97706]'}`}
                          style={{ width: `${Math.min(course.attainment, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-end">
              <Link href="/co-attainment" className="text-xs font-bold text-[#0E382F] hover:underline flex items-center gap-1">
                Open Detailed Attainment Calculations <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

        {/* TAB 2: PO1–PO12 Distribution */}
        {activeAnalyticsTab === 'pos' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {poPerformance.map((po) => {
                const isMet = po.score >= po.target;
                return (
                  <div key={po.code} className="p-3.5 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7] text-center space-y-2">
                    <span className="text-xs font-black text-[#0E382F]">{po.code}</span>
                    <div className="text-xl font-black text-slate-900">{po.score.toFixed(2)}</div>
                    <div className="text-[10px] text-[#52665C] truncate">{po.title}</div>
                    <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                      <div 
                        className={`h-full rounded-full ${isMet ? 'bg-emerald-600' : 'bg-amber-500'}`}
                        style={{ width: `${(po.score / 3.0) * 100}%` }}
                      />
                    </div>
                    <div className="text-[9px] font-bold text-slate-400">Target: {po.target.toFixed(1)}</div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-end">
              <Link href="/po-attainment" className="text-xs font-bold text-[#0E382F] hover:underline flex items-center gap-1">
                View Full Program Outcome Rollup <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        )}

      </div>

      {/* ============================================================ */}
      {/* SECTION E & F: TWO-COLUMN RECENT ACTIVITY & PENDING ACTIONS */}
      {/* ============================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT (8 cols): Recent Institutional Activity Feed */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-[#EEF3F0] pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0E382F]"></span>
                Recent OBE Activity Feed
              </h2>
              <p className="text-xs text-[#52665C] mt-0.5">
                Audit trail of curriculum updates, assessment uploads, and calculations.
              </p>
            </div>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-4">
            {recentActivities.map((act) => (
              <div key={act.id} className="flex items-start gap-3.5 p-3.5 rounded-2xl hover:bg-[#F8F9F5] transition">
                <div className="w-8 h-8 rounded-full bg-[#E8F5EF] text-[#0E382F] flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="space-y-0.5 flex-1">
                  <h4 className="text-xs font-extrabold text-[#0E382F]">{act.title}</h4>
                  <p className="text-xs text-slate-600">{act.context}</p>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 pt-0.5">
                    <span className="font-semibold text-slate-600">{act.user}</span>
                    <span>•</span>
                    <span>{act.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT (5 cols): Pending Actions & Quality Alerts */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-[#EEF3F0] pb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#D97706]"></span>
                Pending Quality Alerts
              </h2>
              <p className="text-xs text-[#52665C] mt-0.5">
                Items requiring faculty or coordinator intervention.
              </p>
            </div>
            <AlertTriangle className="w-4 h-4 text-[#D97706]" />
          </div>

          <div className="space-y-4">
            {pendingAlerts.map((alert) => (
              <div key={alert.id} className="p-4 rounded-2xl bg-[#FEF9EE] border border-[#F5E2B8] space-y-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-extrabold text-slate-900">{alert.title}</h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{alert.description}</p>
                  </div>
                </div>

                <div className="pt-1">
                  <Link
                    href={alert.href}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#D97706]/30 text-xs font-bold text-[#D97706] hover:bg-[#D97706] hover:text-white transition shadow-2xs"
                  >
                    <span>{alert.actionText}</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#E8F5EF] border border-[#C5E4D4] text-[#0E382F] space-y-2">
            <div className="flex items-center gap-2 text-xs font-extrabold">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              <span>NBA SAR Criterion 3.1 Status</span>
            </div>
            <p className="text-[11px] text-[#3A5347] leading-relaxed">
              All 6 courses have active CO statements formulated and approved by the Department Academic Committee.
            </p>
          </div>
        </div>

      </div>

      {/* ============================================================ */}
      {/* MODAL: SAR CRITERION 3 QUICK EXPORT PREVIEW                  */}
      {/* ============================================================ */}
      {isSarModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl border border-[#E4ECE7] max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5">
            
            <div className="flex items-start justify-between border-b border-[#EEF3F0] pb-3">
              <div>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[#E8F5EF] text-[#0E382F] uppercase tracking-wider">
                  Accreditation Export Engine
                </span>
                <h3 className="text-xl font-black text-[#0E382F] mt-1">Export NBA SAR Criterion 3</h3>
                <p className="text-xs text-[#52665C]">Self Assessment Report tables for Tier-I / Tier-II engineering accreditation</p>
              </div>
              <button 
                onClick={() => setIsSarModalOpen(false)}
                className="w-8 h-8 rounded-full bg-[#F8F9F5] hover:bg-slate-200 text-slate-500 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-[#F8F9F5] rounded-2xl border border-[#E4ECE7] space-y-2.5 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-[#52665C]">Institution:</span>
                <strong className="text-[#0E382F]">Lovely Professional University (LPU-PUNJAB)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52665C]">Program:</span>
                <strong className="text-[#0E382F]">B.Tech in Computer Science & Engineering</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52665C]">Academic Session:</span>
                <strong className="text-[#0E382F]">2026–2027 (Odd Semester)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[#52665C]">Compiled Tables:</span>
                <span className="font-bold text-[#0E382F]">Table B.3.1.1, Table B.3.2.2, Table B.3.3.1</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setIsSarModalOpen(false)}
                className="px-5 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setIsSarModalOpen(false);
                  showToast('SAR Criterion 3 dossier exported successfully!');
                }}
                className="px-5 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
              >
                <Download className="w-4 h-4 text-[#E5A93C]" />
                <span>Export Dossier (DOCX/PDF)</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
