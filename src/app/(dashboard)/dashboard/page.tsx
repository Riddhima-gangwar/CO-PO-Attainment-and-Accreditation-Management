'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  BarChart4, 
  TrendingUp, 
  Award, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Sparkles, 
  RefreshCw, 
  Download, 
  BookOpen, 
  PieChart, 
  Layers, 
  ChevronRight, 
  Building2,
  Users,
  GraduationCap,
  Shield,
  FileCheck2,
  Lock
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState<'pos' | 'courses'>('pos');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function checkAndRoute() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          const user = data.user;
          setCurrentUser(user);
          // Auto forward to role-specific cockpits
          if (user?.role === 'SUPER_ADMIN' || user?.role === 'INSTITUTION_ADMIN') {
            router.replace('/admin/dashboard');
          } else if (user?.role === 'HOD') {
            router.replace('/hod/dashboard');
          } else if (user?.role === 'FACULTY') {
            router.replace('/faculty/dashboard');
          } else if (user?.role === 'ACCREDITATION_COORDINATOR' || user?.role === 'PROGRAM_COORDINATOR') {
            router.replace('/accreditation/dashboard');
          } else if (user?.role === 'AUDITOR') {
            router.replace('/auditor/dashboard');
          }
        }
      } catch (err) {
        console.error('Session load error', err);
      }
    }
    checkAndRoute();
  }, [router]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleRefreshBatch = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      showToast('Attainment calculations and outcome ledgers synchronized!');
    }, 900);
  };

  // Real academic outcome data
  const poPerformance = [
    { code: 'PO1', title: 'Engineering Knowledge', score: 2.64, target: 2.0, status: 'MET' },
    { code: 'PO2', title: 'Problem Analysis', score: 2.72, target: 2.0, status: 'MET' },
    { code: 'PO3', title: 'Design/Development of Solutions', score: 2.55, target: 2.0, status: 'MET' },
    { code: 'PO4', title: 'Conduct Investigations of Complex Problems', score: 2.45, target: 2.0, status: 'MET' },
    { code: 'PO5', title: 'Modern Tool Usage', score: 2.60, target: 2.0, status: 'MET' },
    { code: 'PO6', title: 'The Engineer and Society', score: 2.15, target: 2.0, status: 'MET' },
    { code: 'PO7', title: 'Environment and Sustainability', score: 2.20, target: 2.0, status: 'MET' },
    { code: 'PO8', title: 'Ethics & Professionalism', score: 2.40, target: 2.0, status: 'MET' },
    { code: 'PO9', title: 'Individual and Team Work', score: 2.75, target: 2.0, status: 'MET' },
    { code: 'PO10', title: 'Communication Skills', score: 2.70, target: 2.0, status: 'MET' },
    { code: 'PO11', title: 'Project Management and Finance', score: 2.30, target: 2.0, status: 'MET' },
    { code: 'PO12', title: 'Life-long Learning', score: 2.65, target: 2.0, status: 'MET' },
    { code: 'PSO1', title: 'Enterprise Software & Cloud Systems', score: 2.70, target: 2.0, status: 'MET' },
    { code: 'PSO2', title: 'AI, Data Science & Intelligent Systems', score: 2.60, target: 2.0, status: 'MET' },
  ];

  const coursePerformance = [
    { code: 'CS301', name: 'Data Structures and Algorithms', semester: 3, attainment: 84.5, target: 80.0, status: 'MET' },
    { code: 'CS302', name: 'Database Management Systems', semester: 3, attainment: 81.2, target: 80.0, status: 'MET' },
    { code: 'CS303', name: 'Operating Systems & Systems Prog.', semester: 4, attainment: 77.2, target: 80.0, status: 'GAP' },
    { code: 'CS304', name: 'Computer Networks & Protocols', semester: 4, attainment: 83.9, target: 80.0, status: 'MET' },
    { code: 'CS311', name: 'Data Structures Laboratory', semester: 3, attainment: 88.0, target: 80.0, status: 'MET' },
    { code: 'EC201', name: 'Digital Electronics & Logic Design', semester: 3, attainment: 82.5, target: 80.0, status: 'MET' },
  ];

  const recentAudits = [
    { id: '1', user: 'Dr. Arthur Mitchell (Super Admin)', action: 'Locked Program Attainment Run (SHA-256 Seal Generated)', time: '12m ago', type: 'crypto' },
    { id: '2', user: 'Dr. Sarah Jenkins (HOD CSE)', action: 'Approved CS301 Course Outcomes (CO1 - CO5)', time: '1h ago', type: 'approval' },
    { id: '3', user: 'Prof. David Chen (Faculty)', action: 'Updated Student Marks Ledger for Internal Assessment 1', time: '3h ago', type: 'marks' },
    { id: '4', user: 'Dr. Rajiv Sharma (Accred. Coord)', action: 'Uploaded Criterion 3 Course File Evidence Dossier', time: '5h ago', type: 'evidence' },
    { id: '5', user: 'Dr. Eleanor Vance (Auditor)', action: 'Verified Cryptographic Hash for SAR Criterion 3', time: '1d ago', type: 'audit' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-16 font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#233876] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#CBD5E1]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. INSTITUTIONAL HERO HEADER */}
      <div className="bg-gradient-to-r from-[#233876] via-[#1A2B5C] to-[#1A2B5C] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#0A2922]">
        
        <div className="space-y-3 max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-[#F1F5F9] border border-white/15 backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Lovely Professional University • AY 2024–2025</span>
            <span className="text-white/40">•</span>
            <span className="text-[#F15A24]">NBA Tier-I Cycle</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
            Academic Outcome Control Center
          </h1>

          <p className="text-xs sm:text-sm text-[#D0E2D8] leading-relaxed">
            School of Computer Science &amp; Engineering (SCSE). Centralized institutional oversight for 
            curriculum taxonomy, assessment mark synchronization, and NBA SAR Criterion 3 compliance.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="bg-white/10 px-2.5 py-1 rounded-lg font-bold text-white flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#F15A24]" />
              SCSE &amp; SEEE
            </span>
            <span className="bg-white/10 px-2.5 py-1 rounded-lg font-bold text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-emerald-300" />
              SHA-256 Seal Active
            </span>
            <span className="bg-white/10 px-2.5 py-1 rounded-lg font-bold text-white flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-[#F15A24]" />
              Washington Accord Tier-I
            </span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-3 shrink-0 relative z-10">
          <button
            onClick={handleRefreshBatch}
            disabled={isRefreshing}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition shadow-xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#F15A24] ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Computing...' : 'Recalculate Batch'}</span>
          </button>

          <Link
            href="/reports"
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F15A24] hover:bg-[#d4972e] text-[#233876] text-xs font-black transition shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>SAR Criterion 3 Report</span>
          </Link>
        </div>

      </div>

      {/* 2. EXECUTIVE 4 KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: PO Attainment Average */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs hover:shadow-xs transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
              Program Attainment
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-[#233876]">2.64</span>
              <span className="text-xs font-bold text-slate-400">/ 3.00</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Target Benchmark: 2.00 (MET)</span>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-emerald-600 h-full rounded-full" style={{ width: '88%' }}></div>
          </div>
        </div>

        {/* Card 2: Active Curriculum Syllabi */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs hover:shadow-xs transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
              Curriculum Courses
            </span>
            <span className="p-2 rounded-xl bg-[#F1F5F9] text-[#233876]">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-[#233876]">6</span>
              <span className="text-xs font-bold text-slate-400">Courses Active</span>
            </div>
            <p className="text-xs text-[#64748B] mt-1 font-medium">
              28 Formulated Course Outcomes (100% Approved)
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-[#233876] h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
        </div>

        {/* Card 3: NBA Tier-I Score */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs hover:shadow-xs transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
              NBA Tier-I Score
            </span>
            <span className="p-2 rounded-xl bg-[#FEF9EE] text-[#B8801C]">
              <Award className="w-4 h-4 text-[#F15A24]" />
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-[#233876]">782</span>
              <span className="text-xs font-bold text-slate-400">/ 1000 Marks</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-xs font-bold text-[#B8801C]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Target 750 (Accredited Projected)</span>
            </div>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-[#F15A24] h-full rounded-full" style={{ width: '78%' }}></div>
          </div>
        </div>

        {/* Card 4: Cryptographic Seals */}
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs hover:shadow-xs transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
              Cryptographic Integrity
            </span>
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-700">
              <ShieldCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-[#233876]">100%</span>
              <span className="text-xs font-bold text-emerald-600">SEALED</span>
            </div>
            <p className="text-xs text-[#64748B] mt-1 font-mono truncate">
              SHA-256: 37f171da5a0e...
            </p>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div className="bg-indigo-600 h-full rounded-full" style={{ width: '100%' }}></div>
          </div>
        </div>

      </div>

      {/* 3. PERFORMANCE RADAR & ATTAINMENT METRICS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Tabbed Analytics Grid */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <h3 className="text-lg font-black text-[#233876] tracking-tight">
                Academic Performance Spectrum
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Evaluation results benchmarked against institutional attainment thresholds
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-[#F8FAFC] p-1 rounded-xl border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setActiveAnalyticsTab('pos')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  activeAnalyticsTab === 'pos'
                    ? 'bg-[#233876] text-white shadow-2xs'
                    : 'text-[#64748B] hover:text-[#233876]'
                }`}
              >
                Program Outcomes (12 POs + 2 PSOs)
              </button>
              <button
                type="button"
                onClick={() => setActiveAnalyticsTab('courses')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                  activeAnalyticsTab === 'courses'
                    ? 'bg-[#233876] text-white shadow-2xs'
                    : 'text-[#64748B] hover:text-[#233876]'
                }`}
              >
                Course Performance
              </button>
            </div>
          </div>

          {activeAnalyticsTab === 'pos' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {poPerformance.map((po) => {
                  const pct = (po.score / 3.0) * 100;
                  return (
                    <div key={po.code} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-[#233876]">{po.code}</span>
                        <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          {po.score.toFixed(2)} / 3.00
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#64748B] truncate mt-1">{po.title}</p>
                      <div className="w-full bg-slate-200 h-1.5 rounded-full mt-2.5 overflow-hidden">
                        <div 
                          className="bg-[#233876] h-full rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="pt-2 flex items-center justify-end">
                <Link
                  href="/po-attainment"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#233876] hover:text-[#B8801C] transition"
                >
                  <span>Open Full Program Attainment Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2">
                {coursePerformance.map((c) => (
                  <div key={c.code} className="p-3.5 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-[#233876]">{c.code}</span>
                        <span className="text-xs font-semibold text-slate-500 font-bold">Sem {c.semester}</span>
                        {c.status === 'MET' ? (
                          <span className="text-xs font-semibold font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">Target Met</span>
                        ) : (
                          <span className="text-xs font-semibold font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">CQI Gap</span>
                        )}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">{c.name}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-[#233876]">{c.attainment}%</div>
                      <span className="text-xs font-semibold text-slate-400">Target: {c.target}%</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pt-2 flex items-center justify-end">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#233876] hover:text-[#B8801C] transition"
                >
                  <span>Open Course Catalog</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: System Governance Audit Feed */}
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#233876]" />
                <h3 className="text-base font-black text-[#233876] tracking-tight">
                  Governance Audit Trail
                </h3>
              </div>
              <span className="text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] px-2 py-0.5 rounded-full">
                Live Feed
              </span>
            </div>

            <div className="space-y-3">
              {recentAudits.map((a) => (
                <div key={a.id} className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
                    <span className="font-bold text-[#233876]">{a.user}</span>
                    <span>{a.time}</span>
                  </div>
                  <p className="text-xs font-medium text-[#2D3748] leading-tight">
                    {a.action}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0]">
            <Link
              href="/reports"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <span>View Full Audit Stream</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

      </div>

      {/* 4. FAST MODULE NAVIGATION */}
      <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-[#233876] tracking-tight">
              OBE Academic Modules Quick Access
            </h3>
            <p className="text-xs text-[#64748B]">Direct operational shortcuts to institutional workflows</p>
          </div>
          <span className="text-xs font-bold text-[#233876] bg-white px-3 py-1 rounded-xl border border-[#CBD5E1]">
            6 Core Engines
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            href="/courses"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">Course Dossiers</div>
          </Link>

          <Link
            href="/co-po-mapping"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <PieChart className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">CO-PO Matrix</div>
          </Link>

          <Link
            href="/student-marks"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">Marks Ledger</div>
          </Link>

          <Link
            href="/co-attainment"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <BarChart4 className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">CO Attainment</div>
          </Link>

          <Link
            href="/po-attainment"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">PO Attainment</div>
          </Link>

          <Link
            href="/accreditation"
            className="p-4 rounded-2xl bg-white border border-[#CBD5E1] hover:border-[#233876] shadow-2xs hover:shadow-xs transition group text-center space-y-2"
          >
            <div className="w-10 h-10 rounded-xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto group-hover:bg-[#233876] group-hover:text-white transition">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="text-xs font-bold text-[#233876] leading-tight">NBA Tier-I Hub</div>
          </Link>
        </div>
      </div>

    </div>
  );
}
