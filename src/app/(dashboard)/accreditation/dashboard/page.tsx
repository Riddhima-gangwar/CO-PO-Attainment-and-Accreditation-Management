'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  BarChart4, 
  PieChart, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Sparkles, 
  ArrowRight, 
  FileText, 
  Award, 
  Layers, 
  FolderTree, 
  FileCheck, 
  ChevronRight,
  TrendingUp,
  AlertTriangle
} from 'lucide-react';

export default function AccreditationDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportSarTable = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      showToast('NBA SAR Criterion 3 Compliance Tables (B.3.1.1, B.3.2.2, B.3.3.1) generated in PDF format!');
    }, 1200);
  };

  // NBA Tier-I Criteria 1 to 10 Breakdown
  const nbaCriteria = [
    { id: 1, name: 'Vision, Mission and PEOs', maxMarks: 50, awardedMarks: 45, status: 'Completed', proofCount: 8 },
    { id: 2, name: 'Program Curriculum and Teaching-Learning', maxMarks: 100, awardedMarks: 82, status: 'Completed', proofCount: 14 },
    { id: 3, name: 'Course Outcomes and Program Outcomes', maxMarks: 120, awardedMarks: 110, status: 'Audit Ready', proofCount: 22, highlight: true },
    { id: 4, name: 'Students’ Performance', maxMarks: 150, awardedMarks: 122, status: 'In Review', proofCount: 16 },
    { id: 5, name: 'Faculty Information and Contributions', maxMarks: 200, awardedMarks: 165, status: 'Completed', proofCount: 30 },
    { id: 6, name: 'Facilities and Technical Support', maxMarks: 80, awardedMarks: 68, status: 'Completed', proofCount: 12 },
    { id: 7, name: 'Continuous Improvement (CQI)', maxMarks: 50, awardedMarks: 42, status: 'Audit Ready', proofCount: 10 },
    { id: 8, name: 'First Year Academics', maxMarks: 50, awardedMarks: 40, status: 'Completed', proofCount: 9 },
    { id: 9, name: 'Student Support Systems', maxMarks: 50, awardedMarks: 42, status: 'Completed', proofCount: 11 },
    { id: 10, name: 'Governance, Institutional Support and Financial Resources', maxMarks: 100, awardedMarks: 85, status: 'Completed', proofCount: 15 },
  ];

  // PO1 to PO12 Rollup Status
  const poRollup = [
    { code: 'PO1', title: 'Engineering Knowledge', score: 2.85, target: 2.0, status: 'MET' },
    { code: 'PO2', title: 'Problem Analysis', score: 2.75, target: 2.0, status: 'MET' },
    { code: 'PO3', title: 'Design/Development', score: 2.60, target: 2.0, status: 'MET' },
    { code: 'PO4', title: 'Investigations', score: 2.50, target: 2.0, status: 'MET' },
    { code: 'PO5', title: 'Modern Tool Usage', score: 2.40, target: 2.0, status: 'MET' },
    { code: 'PO6', title: 'The Engineer & Society', score: 2.10, target: 2.0, status: 'MET' },
    { code: 'PO7', title: 'Environment & Sustainability', score: 2.15, target: 2.0, status: 'MET' },
    { code: 'PO8', title: 'Ethics', score: 2.30, target: 2.0, status: 'MET' },
    { code: 'PO9', title: 'Individual & Team Work', score: 2.70, target: 2.0, status: 'MET' },
    { code: 'PO10', title: 'Communication', score: 2.65, target: 2.0, status: 'MET' },
    { code: 'PO11', title: 'Project Management & Finance', score: 2.25, target: 2.0, status: 'MET' },
    { code: 'PO12', title: 'Life-long Learning', score: 2.60, target: 2.0, status: 'MET' },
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

      {/* HEADER: Accreditation Coordinator Command Hub */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5F9] text-[#233876] text-xs font-extrabold border border-[#233876]/20">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>Dr. Rajiv Sharma • NBA Tier-I & NAAC Accreditation Coordinator</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#233876] tracking-tight">
            NBA Tier-I SAR & NAAC Criterion 3 Command Hub
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-2xl leading-relaxed">
            Lead the accreditation evaluation for Lovely Professional University. Compile Criterion 1 through 10 documentation, audit Program Outcomes (POs 1–12), verify evidence proofs, and export Self Assessment Reports.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportSarTable}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>{isExporting ? 'Generating SAR...' : 'Export SAR Criterion 3 PDF'}</span>
          </button>
          
          <Link
            href="/accreditation/evidence"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#233876]/20 text-xs font-bold text-[#233876] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <FileCheck className="w-3.5 h-3.5 text-[#233876]" />
            <span>Digital Evidence Vault</span>
          </Link>
        </div>
      </div>

      {/* ACCREDITATION SCORE METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">NBA Composite Score</span>
            <div className="text-3xl font-black text-[#233876] mt-2">785 <span className="text-xs text-slate-400 font-semibold">/ 1000</span></div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-700 font-bold">Benchmark ≥650</span>
            <span className="text-emerald-700 font-black">5-Yr Tier-I Eligible</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Criterion 3 (CO-PO)</span>
            <div className="text-3xl font-black text-[#F15A24] mt-2">110 <span className="text-xs text-slate-400 font-semibold">/ 120</span></div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-[#233876] font-bold">Subcriteria 3.1-3.3</span>
            <span className="text-emerald-700 font-extrabold">Audit Ready</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">POs Attained</span>
            <div className="text-3xl font-black text-emerald-700 mt-2">12 / 12</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-700 font-bold">Target 2.0 Met</span>
            <span className="text-xs font-bold text-slate-500">100% Attained</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold font-bold text-[#64748B] uppercase tracking-wider">Evidence Locker</span>
            <div className="text-3xl font-black text-[#233876] mt-2">147 Files</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs font-semibold">
            <span className="text-emerald-700 font-bold">Verified Proofs</span>
            <span className="text-slate-500 font-bold">0 Missing</span>
          </div>
        </div>

      </div>

      {/* CRITERION 1 TO 10 PROGRESS TABLE */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 className="text-base font-black text-[#233876]">
              NBA Tier-I Criteria 1 to 10 Evaluation Matrix
            </h2>
            <p className="text-xs text-[#64748B]">
              Institutional self-evaluation scores mapped to National Board of Accreditation guidelines.
            </p>
          </div>

          <Link
            href="/accreditation/criteria"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-[#CBD5E1] text-xs font-bold text-[#233876] hover:bg-[#F1F5F9]"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#233876]" />
            <span>Detailed Criteria View</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-xs font-semibold font-black uppercase tracking-wider text-[#64748B]">
                <th className="py-3 px-4">Criterion No.</th>
                <th className="py-3 px-4">Criterion Name</th>
                <th className="py-3 px-4">Max Weightage</th>
                <th className="py-3 px-4">Awarded Score</th>
                <th className="py-3 px-4">Compliance %</th>
                <th className="py-3 px-4">Evidence Docs</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {nbaCriteria.map((c) => {
                const percent = Math.round((c.awardedMarks / c.maxMarks) * 100);
                return (
                  <tr key={c.id} className={`hover:bg-[#F8FAFC] transition ${c.highlight ? 'bg-[#F1F5F9]/30' : ''}`}>
                    <td className="py-3.5 px-4 font-black text-[#233876]">
                      Criterion {c.id}
                      {c.highlight && (
                        <span className="ml-2 px-1.5 py-0.5 rounded-sm bg-[#F15A24] text-white text-[9px] font-black">
                          OBE CORE
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">{c.name}</td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">{c.maxMarks} Marks</td>
                    <td className="py-3.5 px-4 font-black text-[#233876]">{c.awardedMarks} Marks</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-[#233876] rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="font-bold text-[#233876]">{percent}%</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-600">
                      <span className="inline-flex items-center gap-1 text-[#233876] font-bold">
                        <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {c.proofCount} files
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold font-extrabold bg-[#F1F5F9] text-[#233876]">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {c.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* PO1 TO PO12 ROLLUP OVERVIEW */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 className="text-base font-black text-[#233876]">
              Program Outcomes (PO 1–12) Weighted Rollup Matrix
            </h2>
            <p className="text-xs text-[#64748B]">
              B.Tech CSE AY 2026-27 (Odd) • 0–3.0 Scale • Direct (80%) + Indirect (20%)
            </p>
          </div>
          <Link
            href="/co-po-mapping"
            className="text-xs font-bold text-[#233876] hover:underline flex items-center gap-1"
          >
            <span>View Full Mapping Matrix</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {poRollup.map((po) => (
            <div key={po.code} className="p-3.5 rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col justify-between">
              <div>
                <span className="text-xs font-black text-[#233876] block">{po.code}</span>
                <span className="text-xs font-semibold text-[#64748B] truncate block">{po.title}</span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                <span className="text-sm font-black text-[#233876]">{po.score}</span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                  MET
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
