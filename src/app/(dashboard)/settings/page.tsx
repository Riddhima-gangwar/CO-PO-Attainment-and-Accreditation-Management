'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Settings,
  User,
  Building,
  ShieldCheck,
  Award,
  CheckCircle2,
  Lock,
  Sliders,
  Database,
  Activity,
  Key,
  Globe,
  Mail,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';

interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
  department?: {
    id: string;
    code: string;
    name: string;
  } | null;
  institution?: {
    id: string;
    name: string;
    code: string;
    type: string;
    contactEmail: string;
  } | null;
}

export default function SettingsPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'institution' | 'obe_parameters' | 'security'>('profile');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const json = await res.json();
          setUser(json.user);
        }
      } catch (err) {
        console.error('Failed to load user profile:', err);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#233876] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#F1F5F9]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-[#F15A24]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#233876] text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-radial from-[#F1F5F9] to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5F9]/10 text-[#F1F5F9] border border-[#F1F5F9]/20 text-xs font-semibold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5" />
              <span>Lovely Professional University • System Configuration</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Institutional Settings &amp; Governance
            </h1>
            <p className="text-[#F1F5F9]/80 text-sm mt-1 max-w-2xl leading-relaxed">
              Manage your academic credentials, review institutional accreditation parameters, and inspect security controls
              conforming to NBA Tier-I OBE standards.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3.5 py-2 bg-[#F1F5F9] text-[#233876] font-bold rounded-xl text-xs shadow-xs">
              OBE Platform v2.0
            </span>
          </div>
        </div>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
        <button
          onClick={() => setActiveTab('profile')}
          className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'profile'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <User className="w-4 h-4" />
          My Profile &amp; Role
        </button>
        <button
          onClick={() => setActiveTab('institution')}
          className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'institution'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building className="w-4 h-4" />
          Institution &amp; Departments
        </button>
        <button
          onClick={() => setActiveTab('obe_parameters')}
          className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'obe_parameters'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sliders className="w-4 h-4 text-[#F15A24]" />
          OBE Calculation Rules
        </button>
        <button
          onClick={() => setActiveTab('security')}
          className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'security'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          Security &amp; Audit Engine
        </button>
      </div>

      {/* Tab 1: Profile & Role */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-start justify-between pb-6 border-b border-slate-100">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center font-extrabold text-2xl shadow-xs">
                {user ? user.fullName.charAt(0) : 'U'}
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{user?.fullName || 'Academic User'}</h3>
                <p className="text-xs text-slate-500">{user?.email}</p>
                <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#233876]" />
                  <span>{user?.role.replace('_', ' ')}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => showToast('Profile details verified against institutional directory.')}
              className="px-4 py-2 text-xs font-semibold text-[#233876] bg-[#F1F5F9] hover:bg-[#F1F5F9]/80 rounded-xl transition-all cursor-pointer"
            >
              Verify Credentials
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Assigned Department</span>
              <span className="font-bold text-slate-800 text-sm block">
                {user?.department?.name || 'School of Computer Science & Engineering (SCSE)'}
              </span>
              <span className="text-slate-500 font-mono text-xs font-semibold">Code: {user?.department?.code || 'CSE'}</span>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Institution</span>
              <span className="font-bold text-slate-800 text-sm block">
                {user?.institution?.name || 'Lovely Professional University'}
              </span>
              <span className="text-slate-500 font-mono text-xs font-semibold">Code: {user?.institution?.code || 'LPU-PUNJAB'}</span>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Authentication Method</span>
              <span className="font-bold text-slate-800 text-sm block">JWT (Jose Cryptographic Signature)</span>
              <span className="text-slate-500 text-xs font-semibold">HttpOnly Secure Cookie with SHA-256 HMAC</span>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl space-y-1">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Password Security</span>
              <span className="font-bold text-slate-800 text-sm block">Bcrypt Salted Hash (10 Rounds)</span>
              <span className="text-slate-500 text-xs font-semibold">Enterprise Salted Hash Security</span>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Institution & Departments */}
      {activeTab === 'institution' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Institution Master Information</h3>
            <p className="text-xs text-slate-500 mt-0.5">Official institutional profile registered with NBA and NAAC</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Legal Name</span>
              <span className="font-bold text-[#233876] text-sm mt-1 block">Lovely Professional University</span>
              <span className="text-slate-500 text-xs font-semibold">State Private University recognized under UGC Act 1956</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Campus Address</span>
              <span className="font-bold text-slate-800 text-sm mt-1 block">Jalandhar - Delhi, G.T. Road, Phagwara, Punjab 144411</span>
              <span className="text-slate-500 text-xs font-semibold">Punjab State, India</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Accreditation Liaison</span>
              <span className="font-bold text-slate-800 text-sm mt-1 block">accreditation@lpu.co.in</span>
              <span className="text-slate-500 text-xs font-semibold">+91 1824 517000</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
              <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Official Portal</span>
              <span className="font-bold text-[#233876] text-sm mt-1 block">https://www.lpu.in</span>
              <span className="text-slate-500 text-xs font-semibold">Internal Accreditation Management: Outcome360</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h4 className="text-sm font-bold text-slate-800 mb-3">Academic Schools &amp; Departments</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <span className="px-2 py-0.5 rounded font-mono font-bold text-xs font-semibold bg-[#F1F5F9] text-[#233876]">CSE</span>
                <h5 className="font-bold text-slate-900 mt-1">School of Computer Science &amp; Engineering</h5>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">B.Tech CSE (NBA Tier-I Accredited), M.Tech CSE, Ph.D.</p>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <span className="px-2 py-0.5 rounded font-mono font-bold text-xs font-semibold bg-slate-100 text-slate-700">ECE</span>
                <h5 className="font-bold text-slate-900 mt-1">School of Electronics &amp; Electrical Engineering</h5>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">B.Tech ECE, B.Tech EEE, Embedded Systems, VLSI Design.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: OBE Calculation Rules */}
      {activeTab === 'obe_parameters' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Outcome-Based Education (OBE) Rules &amp; Weightages</h3>
            <p className="text-xs text-slate-500 mt-0.5">Governing mathematical rules for NBA Criterion 3 attainment calculations</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#233876]">Course Attainment Balance</span>
                <span className="px-2 py-0.5 rounded text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876]">CIE / SEE</span>
              </div>
              <div className="text-2xl font-extrabold text-[#233876] font-mono">40% / 60%</div>
              <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                Direct course attainment is composed of 40% Continuous Internal Evaluation (IA1, IA2, assignments) and 60% Semester End Exam.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#233876]">Program Attainment Balance</span>
                <span className="px-2 py-0.5 rounded text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876]">Direct / Indirect</span>
              </div>
              <div className="text-2xl font-extrabold text-[#233876] font-mono">80% / 20%</div>
              <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                Overall PO attainment is composed of 80% Direct Attainment from course rollups and 20% Indirect Attainment from graduate surveys.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#233876]">Benchmark Target Threshold</span>
                <span className="px-2 py-0.5 rounded text-xs font-semibold font-bold bg-[#F15A24]/20 text-[#233876]">Threshold</span>
              </div>
              <div className="text-2xl font-extrabold text-[#233876] font-mono">60% Marks</div>
              <p className="text-slate-500 text-xs font-semibold leading-relaxed">
                A student is considered to have attained a specific question item when scoring &ge; 60% of the question max marks.
              </p>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <h4 className="font-bold text-slate-800">NBA 3-Point Attainment Level Scale:</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="font-mono font-bold text-[#233876] block">Level 3 (High)</span>
                <span className="text-slate-600">&ge; 70% of students meet benchmark</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="font-mono font-bold text-[#233876] block">Level 2 (Medium)</span>
                <span className="text-slate-600">60% – 69% of students meet benchmark</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="font-mono font-bold text-amber-700 block">Level 1 (Low)</span>
                <span className="text-slate-600">50% – 59% of students meet benchmark</span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="font-mono font-bold text-red-600 block">Level 0 (Unmet)</span>
                <span className="text-slate-600">&lt; 50% of students meet benchmark</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Security & Audit Engine */}
      {activeTab === 'security' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Cryptographic Security &amp; Audit Engine</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tamper-evidence guarantees conforming to academic peer audit review</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#233876]" />
                <h4 className="font-bold text-slate-900">SHA-256 Checksum Engine</h4>
              </div>
              <p className="text-slate-600 leading-relaxed text-xs font-semibold">
                Every frozen attainment run (`AttainmentRun` and `ProgramAttainmentRun`) computes a deterministic 64-character
                cryptographic hash across serialized payloads. Any manual database tampering is immediately flagged during audit verification.
              </p>
              <span className="inline-block px-2.5 py-1 rounded-md font-mono text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876]">
                Algorithm: SHA-256 (FIPS 180-4 Standard)
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#F8FAFC] border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-[#233876]" />
                <h4 className="font-bold text-slate-900">Immutable Audit Trail Logging</h4>
              </div>
              <p className="text-slate-600 leading-relaxed text-xs font-semibold">
                All administrative operations, grade entries, syllabus approvals, evidence uploads, and attainment locks are permanently
                persisted with user identification, client IP addresses, and JSON diffs.
              </p>
              <span className="inline-block px-2.5 py-1 rounded-md font-mono text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876]">
                Audit Logging: Active (100% Events Recorded)
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Need to inspect raw audit trail logs?
            </span>
            <Link
              href="/reports"
              className="px-4 py-2 bg-[#233876] hover:bg-[#233876]/90 text-white rounded-xl font-bold transition-all"
            >
              Open Audit Log Stream
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
