'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  ShieldCheck, 
  Award, 
  BookOpen, 
  PieChart, 
  BarChart4, 
  FileText, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  Lock, 
  Users, 
  Layers, 
  ChevronRight, 
  TrendingUp, 
  FileCheck2, 
  Database,
  ExternalLink,
  GraduationCap
} from 'lucide-react';

const ROLES = [
  {
    role: 'SUPER_ADMIN',
    title: 'Super Admin',
    name: 'Dr. Arthur Mitchell',
    email: 'admin@outcome360.edu',
    target: '/admin/dashboard',
    color: 'border-[#F15A24] bg-[#FEF9EE]',
    badgeBg: 'bg-[#F15A24]/20 text-[#B8801C]',
    desc: 'University-wide curriculum governance, academic regulations, CO approval overrides, and audit logs.'
  },
  {
    role: 'HOD',
    title: 'Head of Department',
    name: 'Dr. Sarah Jenkins',
    email: 'hod.cse@outcome360.edu',
    target: '/hod/dashboard',
    color: 'border-[#233876] bg-[#F1F5F9]/60',
    badgeBg: 'bg-[#233876]/15 text-[#233876]',
    desc: 'School of Computer Science & Engineering (SCSE) curriculum approvals, course offerings, and attainment freeze.'
  },
  {
    role: 'FACULTY',
    title: 'Course Faculty',
    name: 'Prof. David Chen',
    email: 'faculty.cse@outcome360.edu',
    target: '/faculty/dashboard',
    color: 'border-emerald-300 bg-emerald-50/60',
    badgeBg: 'bg-emerald-100 text-emerald-800',
    desc: 'CS301 course dossier, question blueprints, student marks entry, and direct/indirect CO attainment.'
  },
  {
    role: 'ACCREDITATION_COORDINATOR',
    title: 'Accreditation Coord',
    name: 'Dr. Rajiv Sharma',
    email: 'coordinator.obe@outcome360.edu',
    target: '/accreditation/dashboard',
    color: 'border-indigo-300 bg-indigo-50/60',
    badgeBg: 'bg-indigo-100 text-indigo-800',
    desc: 'B.Tech CSE NBA Tier-I criteria tracking, SAR Criterion 3 tables compilation, and evidence auditing.'
  },
  {
    role: 'AUDITOR',
    title: 'Academic Auditor',
    name: 'Dr. Eleanor Vance',
    email: 'auditor@outcome360.edu',
    target: '/auditor/dashboard',
    color: 'border-slate-300 bg-slate-50',
    badgeBg: 'bg-slate-200 text-slate-800',
    desc: 'Read-only governance, tamper-evident SHA-256 seal verification, and evidence peer verification.'
  }
];

const MODULES = [
  {
    id: 'm1',
    code: 'Module 1',
    title: 'Curriculum & Course Master Dossiers',
    href: '/courses',
    icon: BookOpen,
    desc: 'L-T-P contact hours, stored explicit credits, 4-tab course dossier, and controlled CO approval workflow.',
    badge: 'Approved Workflow'
  },
  {
    id: 'm2',
    code: 'Module 2',
    title: 'CO-PO & CO-PSO Articulation Matrix',
    href: '/co-po-mapping',
    icon: PieChart,
    desc: 'Correlation heatmap (0-3), NBA Level-3 justification narrative, and SAR Table 3.1.1 & 3.1.2 program rollup.',
    badge: 'SAR Criterion 3.1'
  },
  {
    id: 'm3',
    code: 'Module 3',
    title: 'Assessments Blueprints & Marks Ledger',
    href: '/student-marks',
    icon: FileCheck2,
    desc: 'Question-level CO mapping, Bloom level tags, ceiling validation (0-max), and batch CSV import/export.',
    badge: 'CIE & SEE Blueprint'
  },
  {
    id: 'm4',
    code: 'Module 4',
    title: 'Direct & Indirect CO Attainment Studio',
    href: '/co-attainment',
    icon: BarChart4,
    desc: 'Question 60% threshold evaluation, CIE 40% + SEE 60%, Direct 80% + Indirect 20%, and CQI actions.',
    badge: 'SAR Criterion 3.2'
  },
  {
    id: 'm5',
    code: 'Module 5',
    title: 'Program Outcomes (PO) Attainment Rollup',
    href: '/po-attainment',
    icon: TrendingUp,
    desc: 'Weighted multi-course rollup, SAR Table 3.3.2, 2.0 benchmark target compliance, and SHA-256 seal.',
    badge: 'SAR Criterion 3.3'
  },
  {
    id: 'm6',
    code: 'Module 6',
    title: 'NBA Tier-I Hub & Digital Evidence Vault',
    href: '/accreditation',
    icon: ShieldCheck,
    desc: '1000-marks Washington Accord framework across all 10 criteria with peer-audit verification repository.',
    badge: '1000 Marks Tier-I'
  },
  {
    id: 'm7',
    code: 'Module 7',
    title: 'Official SAR Reports & Course Files',
    href: '/reports',
    icon: FileText,
    desc: 'Print-ready NBA SAR Criterion 3 compilation, faculty course master dossiers, and live governance audit log.',
    badge: 'Official Print/PDF'
  }
];

export default function HomePage() {
  const [loadingRole, setLoadingRole] = useState<string | null>(null);

  const handleInstantLogin = async (roleObj: typeof ROLES[0]) => {
    setLoadingRole(roleObj.role);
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#1A2E26] flex flex-col font-sans">
      {/* 1. Institutional Top Bar */}
      <header className="sticky top-0 z-50 bg-[#233876] text-white border-b border-[#233876]/20 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Logo & Institution */}
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#F15A24] text-[#233876] flex items-center justify-center font-black text-xl shadow-xs">
              <span>O</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-black tracking-tight text-white">
                  Outcome<span className="text-[#F15A24]">360</span>
                </span>
                <span className="text-xs font-semibold uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-white/10 text-[#F1F5F9]">
                  LPU Edition
                </span>
              </div>
              <p className="text-xs font-semibold text-[#A5C4B5] font-medium hidden sm:block">
                Lovely Professional University • School of Computer Science &amp; Engineering
              </p>
            </div>
          </div>

          {/* Nav Links & Direct Actions */}
          <div className="flex items-center gap-3">
            <Link
              href="/reports"
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#F1F5F9] hover:text-white bg-white/10 hover:bg-white/15 rounded-xl transition"
            >
              <FileText className="w-3.5 h-3.5 text-[#F15A24]" />
              SAR Reports
            </Link>
            <Link
              href="/courses"
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-[#F1F5F9] hover:text-white bg-white/10 hover:bg-white/15 rounded-xl transition"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#F15A24]" />
              Course Catalog
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#F15A24] hover:bg-[#d4972e] text-[#233876] text-xs font-black rounded-xl shadow-sm transition"
            >
              <Lock className="w-3.5 h-3.5" />
              Sign In Portal
            </Link>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#233876] to-[#1A2B5C] text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-[#0A2922]">
        <div className="max-w-5xl mx-auto text-center space-y-6 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-[#F1F5F9] backdrop-blur-xs border border-white/15">
            <Sparkles className="w-3.5 h-3.5 text-[#F15A24]" />
            Lovely Professional University (Punjab) • NBA Tier-I Washington Accord
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none text-white">
            Outcome-Based Education &amp; <br />
            <span className="text-[#F15A24]">NBA Accreditation Engine</span>
          </h1>

          <p className="max-w-3xl mx-auto text-sm sm:text-base text-[#D0E2D8] font-normal leading-relaxed">
            A commercial-grade academic governance platform digitizing the complete OBE lifecycle for LPU. 
            From question-level Bloom taxonomy marks ledger to multi-course weighted PO rollups, 
            continuous improvement action plans, and tamper-evident SHA-256 sealed SAR dossiers.
          </p>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto pt-6 text-left">
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xs">
              <span className="text-2xl font-black text-[#F15A24]">1000</span>
              <p className="text-xs font-semibold font-bold text-[#A5C4B5] uppercase tracking-wider">NBA Tier-I Framework</p>
            </div>
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xs">
              <span className="text-2xl font-black text-emerald-300">12 POs + 2 PSOs</span>
              <p className="text-xs font-semibold font-bold text-[#A5C4B5] uppercase tracking-wider">Outcome Attainment</p>
            </div>
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xs">
              <span className="text-2xl font-black text-[#F15A24]">SHA-256</span>
              <p className="text-xs font-semibold font-bold text-[#A5C4B5] uppercase tracking-wider">Tamper-Proof Seals</p>
            </div>
            <div className="p-3 bg-white/5 border border-white/10 rounded-2xl backdrop-blur-xs">
              <span className="text-2xl font-black text-emerald-300">15 / 15 Suites</span>
              <p className="text-xs font-semibold font-bold text-[#A5C4B5] uppercase tracking-wider">100% Tested &amp; Verified</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. ONE-CLICK ROLE LAUNCHER (Instant Access to All 5 Personas) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-20">
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#E2E8F0] space-y-6">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold uppercase tracking-wider bg-[#233876] text-white">
                  Demo &amp; Testing
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#233876] tracking-tight">
                  1-Click Role Cockpit Launcher
                </h2>
              </div>
              <p className="text-xs text-[#64748B] mt-1">
                Select any institutional persona to instantly authenticate and test their authorized workspace:
              </p>
            </div>
            <div className="text-xs font-bold text-[#233876] bg-[#F1F5F9] px-3 py-1.5 rounded-xl border border-[#233876]/10 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#233876]" />
              Role-Based Access Guard Active
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {ROLES.map((r) => (
              <div
                key={r.role}
                className={`p-5 rounded-2xl border transition-all duration-200 flex flex-col justify-between ${r.color} hover:shadow-md hover:-translate-y-0.5`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-semibold font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${r.badgeBg}`}>
                      {r.title}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#233876]">{r.name}</h3>
                  <p className="text-xs font-semibold text-[#64748B] leading-relaxed line-clamp-3">
                    {r.desc}
                  </p>
                </div>

                <div className="pt-4 mt-3 border-t border-black/5">
                  <button
                    type="button"
                    disabled={loadingRole === r.role}
                    onClick={() => handleInstantLogin(r)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
                  >
                    {loadingRole === r.role ? (
                      <span className="inline-block animate-pulse">Launching...</span>
                    ) : (
                      <>
                        <span>Launch Cockpit</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>
                  <p className="text-[9px] text-center text-slate-400 mt-1 font-mono">
                    {r.email}
                  </p>
                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 4. Core System Modules Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        <div>
          <span className="text-xs font-semibold font-black uppercase tracking-widest text-[#B8801C] bg-[#FEF9EE] px-2.5 py-1 rounded-full border border-[#F15A24]/30">
            System Capabilities
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-[#233876] tracking-tight mt-2">
            Outcome360 Academic Governance Modules
          </h2>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1 max-w-2xl">
            Each module is strictly anchored to Lovely Professional University academic structures, 
            regulations (R2022 CBCS), and NBA Tier-I accreditation benchmarks.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <div 
                key={m.id}
                className="bg-white rounded-3xl p-6 border border-[#E2E8F0] shadow-xs hover:shadow-md hover:border-[#233876]/40 transition-all duration-200 flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-2xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center font-bold">
                      <Icon className="w-5 h-5 text-[#233876]" />
                    </div>
                    <span className="text-xs font-semibold font-extrabold uppercase tracking-wider text-[#233876] bg-[#F1F5F9] px-2 py-0.5 rounded-full">
                      {m.badge}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-semibold font-black uppercase tracking-wider text-slate-400">
                      {m.code}
                    </span>
                    <h3 className="text-base font-bold text-[#233876] tracking-tight group-hover:text-[#F15A24] transition">
                      {m.title}
                    </h3>
                  </div>

                  <p className="text-xs text-[#64748B] leading-relaxed">
                    {m.desc}
                  </p>
                </div>

                <div className="pt-5 mt-4 border-t border-[#E2E8F0]">
                  <Link
                    href={m.href}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#233876] hover:text-[#B8801C] transition"
                  >
                    <span>Open Module Interface</span>
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. NBA Tier-I Criteria Framework Overview */}
      <section className="bg-white border-y border-[#E2E8F0] py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold font-black uppercase tracking-widest text-[#233876] bg-[#F1F5F9] px-2.5 py-1 rounded-full">
                Accreditation Framework
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-[#233876] tracking-tight mt-2">
                NBA Tier-I Washington Accord (1000 Marks)
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Outcome360 dynamically computes and synthesizes Criterion 3 (120 marks) with institutional evidence.
              </p>
            </div>
            <Link
              href="/accreditation"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold rounded-xl shadow-xs transition"
            >
              <span>View Full Criteria Master</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { num: 'C1', name: 'Vision, Mission & PEOs', marks: '50' },
              { num: 'C2', name: 'Curriculum & Teaching', marks: '100' },
              { num: 'C3', name: 'Course Outcomes & POs', marks: '120', highlight: true },
              { num: 'C4', name: "Students' Performance", marks: '150' },
              { num: 'C5', name: 'Faculty Contributions', marks: '200' },
              { num: 'C6', name: 'Facilities & Tech Support', marks: '80' },
              { num: 'C7', name: 'Continuous Improvement', marks: '50' },
              { num: 'C8', name: 'First Year Academics', marks: '50' },
              { num: 'C9', name: 'Student Support Systems', marks: '50' },
              { num: 'C10', name: 'Governance & Finance', marks: '150' },
            ].map((c) => (
              <div
                key={c.num}
                className={`p-4 rounded-2xl border transition ${
                  c.highlight 
                    ? 'bg-[#233876] text-white border-[#233876] shadow-md ring-2 ring-[#F15A24]' 
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#1A2E26]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-semibold font-black uppercase tracking-wider ${c.highlight ? 'text-[#F15A24]' : 'text-slate-500'}`}>
                    {c.num}
                  </span>
                  <span className={`text-xs font-extrabold ${c.highlight ? 'text-white' : 'text-[#233876]'}`}>
                    {c.marks} Marks
                  </span>
                </div>
                <h4 className="text-xs font-bold mt-2 line-clamp-2">{c.name}</h4>
                {c.highlight && (
                  <span className="inline-block mt-2 text-[9px] font-black uppercase tracking-wider bg-[#F15A24] text-[#233876] px-1.5 py-0.5 rounded-sm">
                    Directly Automated
                  </span>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* 6. Footer */}
      <footer className="mt-auto bg-[#233876] text-[#A5C4B5] border-t border-[#0A2922] py-8 px-4 sm:px-6 lg:px-8 text-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full bg-[#F15A24] text-[#233876] flex items-center justify-center font-black text-sm">
              O
            </div>
            <div>
              <p className="font-bold text-white text-xs">
                Outcome360 Academic Governance Platform
              </p>
              <p className="text-xs font-semibold text-[#A5C4B5]">
                Exclusively developed for Lovely Professional University (LPU Punjab)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs font-semibold font-semibold">
            <Link href="/courses" className="hover:text-white transition">Course Catalog</Link>
            <Link href="/reports" className="hover:text-white transition">SAR Reports</Link>
            <Link href="/evidence" className="hover:text-white transition">Evidence Vault</Link>
            <Link href="/login" className="hover:text-white transition">Sign In</Link>
          </div>

          <p className="text-xs font-semibold text-slate-400">
            &copy; {new Date().getFullYear()} Lovely Professional University. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
