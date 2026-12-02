'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  BookOpen,
  PieChart,
  BarChart4,
  FileText,
  ArrowRight,
  Lock,
  FileCheck2,
  Database,
  GraduationCap,
  Activity,
} from 'lucide-react';

const ROLES = [
  {
    role: 'SUPER_ADMIN',
    title: 'Executive Dean / Admin',
    name: 'Dr. Arthur Mitchell',
    email: 'admin@outcome360.edu',
    target: '/admin/dashboard',
    badgeStyle: 'bg-orange-50 text-orange-700 border-orange-200',
    desc: 'Institution & Multi-Department Governance, academic regulations, and global audit logs.',
  },
  {
    role: 'HOD',
    title: 'Head of Department (HOD)',
    name: 'Dr. Sarah Jenkins',
    email: 'hod.cse@outcome360.edu',
    target: '/hod/dashboard',
    badgeStyle: 'bg-slate-100 text-slate-800 border-slate-200',
    desc: 'SCSE Course Allotment, Batch Enrollment, CQI Directives & Read-Only Audit.',
  },
  {
    role: 'FACULTY',
    title: 'Course Faculty',
    name: 'Prof. David Chen',
    email: 'faculty.cse@outcome360.edu',
    target: '/faculty/dashboard',
    badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    desc: 'CA-1/2/3, MTE, ETE Blueprints & Student Marks Ledger with live CO recalculation.',
  },
];

const MODULES = [
  {
    id: 'm1',
    code: 'Module 1',
    title: 'Curriculum & Course Master Dossiers',
    href: '/courses',
    icon: BookOpen,
    desc: 'L-T-P contact hours, stored explicit credits, CO1–CO5 generator, and section allotment.',
    badge: 'Approved Workflow',
  },
  {
    id: 'm2',
    code: 'Module 2',
    title: 'CO–PO & CO–PSO Articulation Matrix',
    href: '/co-po-mapping',
    icon: PieChart,
    desc: 'Click-to-cycle correlation matrix (1–3), Bloom auto-fill, and SAR Criterion 3.1 rollup.',
    badge: 'SAR Criterion 3.1',
  },
  {
    id: 'm3',
    code: 'Module 3',
    title: 'LPU Exam Blueprints & Marks Ledger',
    href: '/assessments',
    icon: FileCheck2,
    desc: 'CA-1, CA-2, CA-3, MTE & ETE question mapping, CSV import/export, and 60% target tracking.',
    badge: 'LPU Exam Structure',
  },
  {
    id: 'm4',
    code: 'Module 4',
    title: 'Student Marks & Live CO Engine',
    href: '/student-marks',
    icon: BarChart4,
    desc: 'Question-wise marks entry with instant AttainmentRun CO1–CO5 recalculation.',
    badge: 'SAR Criterion 3.2',
  },
];

export default function LandingPage() {
  const [launchingRole, setLaunchingRole] = useState<string | null>(null);

  const handleQuickLaunch = async (roleObj: (typeof ROLES)[number]) => {
    setLaunchingRole(roleObj.role);
    try {
      const res = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: roleObj.role }),
      });
      if (res.ok) {
        window.location.href = roleObj.target;
      } else {
        window.location.href = '/login';
      }
    } catch {
      window.location.href = '/login';
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col font-sans">
      {/* 1. Clean White / Frosted Top Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EA580C] text-white flex items-center justify-center font-black text-lg shadow-xs">
              O
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-black tracking-tight text-slate-900">
                  Outcome<span className="text-[#EA580C]">360</span>
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200">
                  LPU Edition
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 hidden sm:block">
                Lovely Professional University • School of Computer Science &amp; Engineering
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/courses"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-xl transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>Courses</span>
            </Link>
            <Link
              href="/reports"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200/70 rounded-xl transition"
            >
              <FileText className="w-3.5 h-3.5 text-[#EA580C]" />
              <span>SAR Reports</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-[#EA580C] rounded-xl transition shadow-xs"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Light Architectural Hero Section */}
      <section className="bg-gradient-to-b from-slate-50 via-white to-slate-50 border-b border-slate-200 py-14 sm:py-18 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-10">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-bold text-orange-700">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Outcome-Based Education &amp; NBA Tier-I Platform</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Precision <span className="text-orange-600">NBA Accreditation Engine</span> for Modern Universities
            </h1>
            <p className="text-sm sm:text-base text-slate-600 font-medium leading-relaxed">
              End-to-end CO–PO articulation, LPU exam blueprints (CA-1, CA-2, CA-3, MTE, ETE), live student marks attainment, and SHA-256 locked SAR Criterion 3 governance.
            </p>
          </div>

          {/* 4 Clean White KPI Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                SAR Criterion 3
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5">
                120 <span className="text-sm font-bold text-orange-600">Marks</span>
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">Automated PO1–PO12 rollup</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                LPU Exam Model
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5">
                5 <span className="text-sm font-bold text-emerald-600">Components</span>
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">CA-1, CA-2, CA-3, MTE, ETE</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Attainment Lock
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1.5">
                SHA-256
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">Tamper-evident HOD seal</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                CO Benchmark
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-700 mt-1.5">
                60% <span className="text-sm font-bold text-slate-500">Target</span>
              </div>
              <div className="text-xs font-medium text-slate-500 mt-1">Live Direct + Indirect</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. 1-Click Role Cockpit Launcher (Exact 3-Role LPU Hierarchy) */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              1-Click Role Cockpit Launcher
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
              Sign in instantly as any of the 3 institutional roles to inspect live Prisma-backed workflows.
            </p>
          </div>
          <Link
            href="/login"
            className="text-xs font-bold text-orange-600 hover:text-orange-700 inline-flex items-center gap-1"
          >
            <span>Standard Login</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {ROLES.map((r) => (
            <div
              key={r.role}
              className="bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-6 shadow-xs transition flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-black border ${r.badgeStyle}`}
                  >
                    {r.title}
                  </span>
                </div>
                <div>
                  <div className="text-base font-black text-slate-900">{r.name}</div>
                  <div className="text-xs font-mono text-slate-500">{r.email}</div>
                </div>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">{r.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => handleQuickLaunch(r)}
                disabled={launchingRole !== null}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-orange-600 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {launchingRole === r.role ? 'Launching...' : 'Launch Cockpit'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Academic Governance Modules & NBA Criterion 3 Highlight */}
      <section className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            Academic Governance Modules
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Direct Prisma-backed modules powering NBA SAR Criterion 3 compliance.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <Link
                key={mod.id}
                href={mod.href}
                className="bg-white rounded-2xl border border-slate-200 hover:border-orange-300 p-5 shadow-xs transition flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-xl bg-slate-100 text-slate-900 group-hover:bg-orange-50 group-hover:text-orange-600 transition">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                      {mod.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-black text-slate-900 group-hover:text-orange-600 transition">
                    {mod.title}
                  </h3>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{mod.desc}</p>
                </div>
                <div className="text-xs font-bold text-slate-900 group-hover:text-orange-600 inline-flex items-center gap-1">
                  <span>Open Module</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Sleek Dark Charcoal NBA Criterion 3 Highlight */}
        <div className="bg-slate-900 text-white border-2 border-orange-500 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500 text-white text-[11px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Directly Automated</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              C3: Course Outcomes &amp; POs (120 Marks)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              Outcome360 dynamically computes and synthesizes Criterion 3 (120 marks) with institutional evidence, CO–PO articulation rollups, and SHA-256 locked SAR exports.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/co-po-mapping"
              className="px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold transition"
            >
              View CO–PO Matrix
            </Link>
            <Link
              href="/hod/dashboard"
              className="px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition inline-flex items-center gap-1.5"
            >
              <span>HOD SAR Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Dark Charcoal Footer */}
      <footer className="mt-auto bg-slate-950 text-slate-300 border-t border-slate-800 py-8 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-lg bg-[#EA580C] text-white flex items-center justify-center font-black text-sm">
              O
            </span>
            <span className="font-bold text-white">
              Outcome<span className="text-[#EA580C]">360</span>
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-slate-400">LPU SCSE NBA Accreditation Platform</span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/api/health"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-white transition"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>System Health</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Database className="w-3.5 h-3.5" />
              <span>Prisma + Next.js</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
