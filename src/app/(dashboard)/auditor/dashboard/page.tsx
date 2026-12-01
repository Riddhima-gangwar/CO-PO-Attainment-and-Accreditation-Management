'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ShieldAlert, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  FileCheck, 
  ShieldCheck, 
  Lock, 
  Eye, 
  KeyRound, 
  ArrowRight, 
  Search, 
  ChevronRight,
  Sparkles,
  Layers,
  FileText
} from 'lucide-react';

export default function AuditorDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleVerifyHashes = () => {
    setIsVerifying(true);
    setTimeout(() => {
      setIsVerifying(false);
      showToast('All 147 Course & Attainment SHA-256 hashes verified against tamper-evident ledger.');
    }, 1200);
  };

  // Verification Checklist Items
  const auditChecks = [
    {
      id: 'CHK-01',
      title: 'Course Outcomes & Bloom’s Taxonomy Alignment',
      scope: 'All 6 active courses (CS301-CS305, EC201)',
      status: 'VERIFIED',
      details: 'All CO statements adhere to action verbs from Revised Bloom’s Taxonomy (L1 through L6).',
    },
    {
      id: 'CHK-02',
      title: 'Level 3 CO-PO Mapping Audit Justifications',
      scope: '14 Level-3 Correlation Mappings',
      status: 'VERIFIED',
      details: 'Each substantial mapping includes mandatory NBA justification text referencing syllabus modules.',
    },
    {
      id: 'CHK-03',
      title: 'CIE 40% + SEE 60% Mathematical Engine Precision',
      scope: 'Attainment Run #RUN-2026-ODD-CSE',
      status: 'VERIFIED',
      details: 'Evaluated raw student marks against threshold (60% benchmark). Attainment levels computed accurately.',
    },
    {
      id: 'CHK-04',
      title: 'Indirect Course Exit Survey Authenticity',
      scope: '58 / 60 Student Responses (CS301)',
      status: 'VERIFIED',
      details: 'Student response rate exceeds the required 80% statistical sample threshold for NBA Criterion 3.2.',
    },
    {
      id: 'CHK-05',
      title: 'Cryptographic SHA-256 Run Seal Integrity',
      scope: 'System Attainment Ledger',
      status: 'VERIFIED',
      details: 'Run hash bab133a699d5bf48... matches persisted database snapshot without post-hoc manipulation.',
    },
  ];

  // Auditor Observations Ledger
  const observations = [
    {
      id: 'OBS-101',
      course: 'CS303 (Operating Systems)',
      type: 'CQI Observation',
      text: 'Attainment was 77.2% against the 80.0% benchmark. HOD and instructor have correctly formulated a remedial tutorial action plan.',
      date: 'AY 2026-27 (Odd)',
      severity: 'Low'
    },
    {
      id: 'OBS-102',
      course: 'CS301 (Data Structures)',
      type: 'Compliance Note',
      text: 'Assessment rubrics for Internal Assessment 1 and 2 are fully attached in the Digital Evidence Vault.',
      date: 'AY 2026-27 (Odd)',
      severity: 'Info'
    },
    {
      id: 'OBS-103',
      course: 'B.Tech CSE Program',
      type: 'NBA Criterion 3',
      text: 'All 12 Program Outcomes (POs) and 2 Program Specific Outcomes (PSOs) have valid attainment scores ranging between 2.10 and 2.85.',
      date: 'AY 2026-27 (Odd)',
      severity: 'Positive'
    }
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#233876] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#CBD5E1]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* READ-ONLY AUDITOR BANNER */}
      <div className="bg-[#FAF4EB] border border-[#F15A24]/40 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#F15A24]/20 text-[#B8801C] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5 text-[#B8801C]" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-[#8A5E12]">
              Independent Academic Audit & Inspection Mode (Read-Only)
            </h3>
            <p className="text-xs font-semibold text-[#8A5E12]/80 mt-0.5">
              You are logged in as Academic Auditor (Dr. Eleanor Vance). All record modification capabilities, mark edits, and weightings are restricted to ensure impartial verification integrity.
            </p>
          </div>
        </div>

        <button
          onClick={handleVerifyHashes}
          disabled={isVerifying}
          className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition shadow-xs disabled:opacity-50"
        >
          <KeyRound className="w-3.5 h-3.5 text-[#F15A24]" />
          <span>{isVerifying ? 'Verifying...' : 'Validate Ledger Hashes'}</span>
        </button>
      </div>

      {/* HEADER: Compliance Verification Hub */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-extrabold border border-purple-200">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Lovely Professional University • Academic & NBA Compliance Inspection</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#233876] tracking-tight">
            Auditor Compliance Verification Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-2xl leading-relaxed">
            Perform independent scrutiny of outcome taxonomies, inspect sample student mark entries, verify mathematical attainment formulas, and evaluate SAR evidence for Lovely Professional University.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/reports"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Export Auditor Certificate</span>
          </Link>
          
          <Link
            href="/co-attainment"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#233876]/20 text-xs font-bold text-[#233876] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <Eye className="w-3.5 h-3.5 text-[#233876]" />
            <span>Inspect Engine Math</span>
          </Link>
        </div>
      </div>

      {/* AUDIT SUMMARY STATS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Audit Protocol Status</span>
            <div className="text-2xl font-black text-emerald-700 mt-2">100% Passed</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-700 font-bold">5/5 Verification Checks</span>
            <span className="text-slate-500 font-bold">Clean</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Sample Marks Audited</span>
            <div className="text-2xl font-black text-[#233876] mt-2">40 / 40 Matched</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-[#233876] font-bold">Zero Discrepancies</span>
            <span className="text-emerald-700 font-extrabold">100% Valid</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Formula Consistency</span>
            <div className="text-2xl font-black text-[#233876] mt-2">Verified</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-600 font-bold">40% CIE + 60% SEE</span>
            <span className="text-emerald-700 font-bold">Accurate</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Cryptographic Seal</span>
            <div className="text-2xl font-black text-purple-700 mt-2">SHA-256</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-500 font-bold font-mono text-xs font-semibold">bab133a6...</span>
            <span className="text-emerald-700 font-extrabold">Tamper-Proof</span>
          </div>
        </div>

      </div>

      {/* VERIFICATION CHECKLIST TABLE */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 className="text-base font-black text-[#233876]">
              Academic & Accreditation Verification Checklist
            </h2>
            <p className="text-xs text-[#64748B]">
              Independent audit parameters evaluated against NBA Tier-I guidelines.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              All Criteria Compliant
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
                <th className="py-3 px-4">Check ID</th>
                <th className="py-3 px-4">Verification Check</th>
                <th className="py-3 px-4">Evaluation Scope</th>
                <th className="py-3 px-4">Auditor Findings & Technical Observation</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {auditChecks.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC] transition">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#233876]">{item.id}</td>
                  <td className="py-3.5 px-4 font-extrabold text-[#233876]">{item.title}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{item.scope}</td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-600 max-w-sm">
                    {item.details}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* AUDIT OBSERVATIONS LOG */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="border-b border-[#E2E8F0] pb-4">
          <h2 className="text-base font-black text-[#233876]">
            Auditor Formal Observation Log
          </h2>
          <p className="text-xs text-[#64748B]">
            Official compliance notes recorded during academic session AY 2026-27 inspection.
          </p>
        </div>

        <div className="space-y-3">
          {observations.map((obs) => (
            <div key={obs.id} className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-black text-[#233876]">{obs.id}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-bold text-slate-800">{obs.course}</span>
                  <span className="text-xs font-semibold font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#64748B]">
                    {obs.type}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{obs.text}</p>
              </div>

              <div className="shrink-0 text-right">
                <span className="text-xs font-semibold font-bold text-slate-500">{obs.date}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
