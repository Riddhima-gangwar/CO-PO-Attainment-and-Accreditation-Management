'use client';

import React, { useState } from 'react';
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
  AlertTriangle
} from 'lucide-react';

export default function HodDashboardPage() {
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLocking, setIsLocking] = useState(false);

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

  // Department Courses Attainment & CQI Analysis
  const courseAttainmentList = [
    { 
      code: 'CS301', 
      name: 'Data Structures & Algorithms', 
      faculty: 'Prof. David Chen', 
      credits: 4.0, 
      direct: 83.5, 
      indirect: 88.0, 
      final: 84.4, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Target exceeded; introduce competitive programming modules'
    },
    { 
      code: 'CS302', 
      name: 'Database Management Systems', 
      faculty: 'Prof. Ananya Roy', 
      credits: 4.0, 
      direct: 80.2, 
      indirect: 85.0, 
      final: 81.2, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Maintain query optimization laboratory rubrics'
    },
    { 
      code: 'CS303', 
      name: 'Operating Systems & Systems Prog.', 
      faculty: 'Prof. Vikram Joshi', 
      credits: 4.0, 
      direct: 76.0, 
      indirect: 82.0, 
      final: 77.2, 
      target: 80.0, 
      status: 'GAP',
      cqi: 'CQI Mandate: Add remedial process scheduling tutorials'
    },
    { 
      code: 'CS304', 
      name: 'Computer Networks & Protocols', 
      faculty: 'Prof. Sneha Verma', 
      credits: 3.0, 
      direct: 83.0, 
      indirect: 87.5, 
      final: 83.9, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Wireshark packet capture practical sessions effective'
    },
    { 
      code: 'CS305', 
      name: 'Theory of Computation', 
      faculty: 'Dr. Sarah Jenkins', 
      credits: 3.0, 
      direct: 81.0, 
      indirect: 84.0, 
      final: 81.6, 
      target: 80.0, 
      status: 'MET',
      cqi: 'Automata proofs tutorial coverage met criteria'
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER: HOD Department Control */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0E382F]/10 text-[#0E382F] text-xs font-extrabold border border-[#0E382F]/20">
            <FolderTree className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>School of Computer Science & Engineering (SCSE) • HOD Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Department OBE & Curriculum Management
          </h1>
          <p className="text-xs sm:text-sm text-[#52665C] max-w-2xl leading-relaxed">
            Oversee course outcomes, verify faculty assessment mark entry, review CO-PO articulation matrices, and track continuous quality improvement (CQI) actions for Lovely Professional University.
          </p>
        </div>

        {/* Quick HOD Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleLockBatch}
            disabled={isLocking}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>{isLocking ? 'Locking Snapshot...' : 'Lock Department Attainment'}</span>
          </button>
          
          <Link
            href="/co-po-mapping"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <PieChart className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Audit Matrices</span>
          </Link>
        </div>
      </div>

      {/* 5 DEPARTMENT METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Active B.Tech Cohort</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">240 Students</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#0E382F] font-bold">4 Sections (A-D)</span>
            <span className="text-emerald-700 font-extrabold">Active</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Active Courses</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">5 Offerings</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">18 Total Credits</span>
            <span className="text-xs font-bold text-slate-500">R2022 Reg</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">CO-PO Matrix Status</span>
            <div className="text-2xl font-black text-emerald-700 mt-2">100%</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">All 5 Mapped</span>
            <span className="text-[#0E382F] font-bold">Verified</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Department Attainment</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">81.7%</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">Target 80% Met</span>
            <span className="text-emerald-700 font-black">4/5 Courses</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between col-span-2 lg:col-span-1">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">CQI Gap Alerts</span>
            <div className="text-2xl font-black text-amber-600 mt-2">1 Course</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-amber-700 font-bold">CS303 (77.2%)</span>
            <span className="text-slate-500 font-bold">Action Needed</span>
          </div>
        </div>

      </div>

      {/* DEPARTMENT COURSE ATTAINMENT & CQI GAP TRACKER TABLE */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
          <div>
            <h2 className="text-base font-black text-[#0E382F]">
              Course Outcome Attainment & CQI Analysis Ledger
            </h2>
            <p className="text-xs text-[#52665C]">
              Computed direct evaluation (40% CIE + 60% SEE) combined with 20% indirect survey input.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/co-attainment"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F9F5] border border-[#D5E2DB] text-xs font-bold text-[#0E382F] hover:bg-[#E8F5EF]"
            >
              <BarChart4 className="w-3.5 h-3.5 text-[#0E382F]" />
              <span>Full Attainment Engine</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                <th className="py-3 px-4">Course & Code</th>
                <th className="py-3 px-4">Instructor</th>
                <th className="py-3 px-4">Direct (80%)</th>
                <th className="py-3 px-4">Indirect (20%)</th>
                <th className="py-3 px-4">Final Attain %</th>
                <th className="py-3 px-4">NBA Benchmark</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">CQI Improvement Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F0]">
              {courseAttainmentList.map((item) => (
                <tr key={item.code} className="hover:bg-[#FAFBF9] transition">
                  <td className="py-3.5 px-4 font-bold text-[#0E382F]">
                    <div className="font-extrabold">{item.code}</div>
                    <div className="text-[10px] text-[#52665C] font-semibold">{item.name}</div>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-700">{item.faculty}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">{item.direct}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-800">{item.indirect}%</td>
                  <td className="py-3.5 px-4 font-black text-[#0E382F]">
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
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-600 max-w-xs">
                    {item.cqi}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
