'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Building2, 
  Users, 
  GraduationCap, 
  ShieldCheck, 
  BarChart4, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Download, 
  Sparkles, 
  FolderTree, 
  Settings, 
  Eye, 
  TrendingUp,
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Shield,
  Layers
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<'schools' | 'programs' | 'audit'>('schools');
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleExportSar = () => {
    setIsExporting(true);
    setTimeout(() => {
      setIsExporting(false);
      showToast('Comprehensive University SAR Accreditation Dossier downloaded successfully!');
    }, 1200);
  };

  // Academic Schools Data
  const schoolsData = [
    {
      code: 'SCSE',
      name: 'School of Computer Science & Engineering',
      dean: 'Dr. Arthur Mitchell',
      programs: 4,
      facultyCount: 52,
      studentCount: 1240,
      coAttainment: 82.4,
      sarStatus: 'Tier-I Ready',
      statusColor: 'emerald'
    },
    {
      code: 'SEEE',
      name: 'School of Electronics & Electrical Engineering',
      dean: 'Dr. Meenakshi Sundaram',
      programs: 3,
      facultyCount: 38,
      studentCount: 890,
      coAttainment: 80.8,
      sarStatus: 'Tier-I Ready',
      statusColor: 'emerald'
    },
    {
      code: 'SME',
      name: 'School of Mechanical Engineering',
      dean: 'Dr. Rajeshwar Singh',
      programs: 2,
      facultyCount: 28,
      studentCount: 620,
      coAttainment: 78.5,
      sarStatus: 'Audit Pending',
      statusColor: 'amber'
    },
    {
      code: 'SCIVIL',
      name: 'School of Civil Engineering',
      dean: 'Dr. Gurpreet Kaur',
      programs: 2,
      facultyCount: 24,
      studentCount: 510,
      coAttainment: 79.1,
      sarStatus: 'In Review',
      statusColor: 'blue'
    }
  ];

  // System Audit Activity
  const auditLogs = [
    { id: '1', user: 'Dr. Arthur Mitchell (Super Admin)', action: 'University NBA SAR Tier-I Snapshot Locked', time: '10 mins ago', ip: '10.20.1.4' },
    { id: '2', user: 'Dr. Sarah Jenkins (HOD CSE)', action: 'Approved CS301 CO-PO Articulation Matrix', time: '1 hour ago', ip: '10.20.4.18' },
    { id: '3', user: 'Prof. David Chen (Faculty CSE)', action: 'Synchronized CIE Midterm-1 Assessment Marks (CS302)', time: '3 hours ago', ip: '10.20.4.52' },
    { id: '4', user: 'Dr. Rajiv Sharma (Coord)', action: 'Updated Criterion 3.2 Evidence Dossier', time: '5 hours ago', ip: '10.20.2.11' },
    { id: '5', user: 'Dr. Eleanor Vance (Auditor)', action: 'Completed Random Mark Sample Hash Verification', time: '1 day ago', ip: '192.168.1.102' }
  ];

  const filteredSchools = schoolsData.filter(s => 
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    s.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER: Institutional Command Center */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E5A93C]/15 text-[#B8801C] text-xs font-extrabold border border-[#E5A93C]/30">
            <Shield className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Lovely Professional University • Institutional Super Admin</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            University Executive Control Center
          </h1>
          <p className="text-xs sm:text-sm text-[#52665C] max-w-2xl leading-relaxed">
            Centralized institutional governance for Lovely Professional University. Monitor multi-school outcome taxonomies, institutional CO-PO attainment rollups, and NBA Tier-I accreditation readiness.
          </p>
        </div>

        {/* Quick Admin Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportSar}
            disabled={isExporting}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>{isExporting ? 'Compiling SAR...' : 'Export University SAR'}</span>
          </button>
          
          <Link
            href="/users"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <Users className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Manage Users</span>
          </Link>
        </div>
      </div>

      {/* TOP 5 INSTITUTIONAL METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Academic Schools</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">4 Schools</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#0E382F] font-bold">11 Departments</span>
            <span className="text-emerald-700 font-extrabold">Active</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">Total Faculty</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">142</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">100% Onboarded</span>
            <span className="text-xs font-bold text-slate-500">1:18 Ratio</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">B.Tech Cohort</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">3,260</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-[#0E382F] font-bold">UG Engineering</span>
            <span className="text-emerald-700 font-extrabold">Enrolled</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">University Attainment</span>
            <div className="text-2xl font-black text-[#0E382F] mt-2">82.4%</div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">Target 80% Met</span>
            <span className="text-emerald-700 font-black">+2.4%</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E4ECE7] p-5 shadow-2xs flex flex-col justify-between col-span-2 lg:col-span-1">
          <div>
            <span className="text-[11px] font-bold text-[#52665C] uppercase tracking-wider">NBA Tier-I Score</span>
            <div className="text-2xl font-black text-[#E5A93C] mt-2">785 <span className="text-xs text-slate-400 font-semibold">/ 1000</span></div>
          </div>
          <div className="mt-3 pt-2 border-t border-[#EEF3F0] flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-bold">Eligible 5 Yrs</span>
            <span className="text-[#0E382F] font-extrabold">Criterion 1-10</span>
          </div>
        </div>

      </div>

      {/* TABS: SCHOOLS / AUDIT LOGS */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('schools')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'schools'
                  ? 'bg-[#0E382F] text-white shadow-xs'
                  : 'text-[#52665C] hover:bg-[#F8F9F5] hover:text-[#0E382F]'
              }`}
            >
              School Performance Breakdown
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                activeTab === 'audit'
                  ? 'bg-[#0E382F] text-white shadow-xs'
                  : 'text-[#52665C] hover:bg-[#F8F9F5] hover:text-[#0E382F]'
              }`}
            >
              Institutional Audit Trail (Live)
            </button>
          </div>

          {activeTab === 'schools' && (
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search school or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0E382F]"
              />
            </div>
          )}
        </div>

        {/* Tab 1: Schools Matrix Table */}
        {activeTab === 'schools' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                  <th className="py-3 px-4">School & Code</th>
                  <th className="py-3 px-4">Dean / Head</th>
                  <th className="py-3 px-4">Programs</th>
                  <th className="py-3 px-4">Faculty</th>
                  <th className="py-3 px-4">Students</th>
                  <th className="py-3 px-4">CO Attainment</th>
                  <th className="py-3 px-4">SAR Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3F0]">
                {filteredSchools.map((school) => (
                  <tr key={school.code} className="hover:bg-[#FAFBF9] transition">
                    <td className="py-3.5 px-4 font-bold text-[#0E382F]">
                      <div className="font-extrabold">{school.name}</div>
                      <div className="text-[10px] text-[#52665C] font-semibold">{school.code}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{school.dean}</td>
                    <td className="py-3.5 px-4 font-bold text-[#0E382F]">{school.programs} UG/PG</td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{school.facultyCount}</td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">{school.studentCount}</td>
                    <td className="py-3.5 px-4 font-black text-[#0E382F]">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {school.coAttainment}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E8F5EF] text-[#0E382F] border border-[#0E382F]/15">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        {school.sarStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/courses?dept=${school.code}`}
                        className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold text-[#0E382F] hover:bg-[#E8F5EF] rounded-lg transition"
                      >
                        Inspect
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Audit Logs */}
        {activeTab === 'audit' && (
          <div className="space-y-3">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-4 rounded-2xl bg-[#F8F9F5] border border-[#E4ECE7] flex items-center justify-between">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-[#0E382F]">{log.action}</div>
                  <div className="text-[11px] text-slate-500">Initiated by <span className="font-semibold text-slate-700">{log.user}</span> • IP: {log.ip}</div>
                </div>
                <div className="text-[11px] font-bold text-[#52665C] bg-white px-3 py-1 rounded-full border border-slate-200">
                  {log.time}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

    </div>
  );
}
