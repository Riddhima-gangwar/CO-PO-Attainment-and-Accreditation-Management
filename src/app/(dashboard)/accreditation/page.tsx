'use client';

import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Award,
  FileCheck2,
  TrendingUp,
  Download,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  FolderOpen,
  Filter,
  Building,
  Calendar,
  Layers,
  Sparkles,
  ArrowRight,
  X,
  Lock,
} from 'lucide-react';
import Link from 'next/link';

interface SubCriteria {
  code: string;
  title: string;
  maxMarks: number;
  achievedMarks: number;
}

interface Criterion {
  code: string;
  title: string;
  maxMarks: number;
  achievedMarks: number;
  status: 'COMPLIANT' | 'PARTIAL' | 'IN_PROGRESS';
  percentage: number;
  evidenceCount: number;
  subCriteria?: SubCriteria[];
}

interface AccreditationData {
  cycle: {
    id: string;
    framework: string;
    academicYear: string;
    status: string;
    targetScore: number;
    achievedScore: number;
    readinessPercentage: number;
    totalEvidenceFiles: number;
    program: {
      id: string;
      code: string;
      name: string;
      department: string;
      institution: string;
    } | null;
  };
  criteria: Criterion[];
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'COMPLIANT' || status === 'Met') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#233876]" />
        Compliant
      </span>
    );
  }
  if (status === 'PARTIAL' || status === 'Partial') {
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
        <Clock className="w-3.5 h-3.5 text-amber-600" />
        Partial (Needs Proof)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
      <AlertTriangle className="w-3.5 h-3.5 text-slate-500" />
      In Progress
    </span>
  );
}

export default function AccreditationPage() {
  const [userRole, setUserRole] = useState<string>('');
  const [data, setData] = useState<AccreditationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [expandedCriteria, setExpandedCriteria] = useState<Record<string, boolean>>({
    CRITERION_3: true, // Keep Criterion 3 (CO/PO OBE) expanded by default
  });

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isHODorAdmin = userRole === 'SUPER_ADMIN' || userRole === 'INSTITUTION_ADMIN' || userRole === 'HOD';
  const isCoordinator = userRole === 'ACCREDITATION_COORDINATOR' || userRole === 'PROGRAM_COORDINATOR';
  const canManageCycle = isHODorAdmin || isCoordinator;

  // 1. Load User Session
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const json = await res.json();
          if (json.user) {
            setUserRole(json.user.role);
          }
        }
      } catch (err) {
        console.error('Failed to load user session', err);
      }
    }
    loadUser();
  }, []);

  // 2. Load Accreditation Data
  const loadAccreditationData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/accreditation?framework=NBA_TIER_1');
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to retrieve accreditation ledger');
      }
    } catch (err) {
      console.error('Failed to load accreditation data:', err);
      setErrorMsg('Network error while retrieving accreditation cycle');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccreditationData();
  }, []);

  const toggleExpand = (code: string) => {
    setExpandedCriteria((prev) => ({
      ...prev,
      [code]: !prev[code],
    }));
  };

  // 3. Cycle Status Progression
  const handleCycleStatusChange = async (newStatus: string) => {
    if (!data?.cycle?.id || !canManageCycle) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch('/api/accreditation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cycleId: data.cycle.id,
          status: newStatus,
        }),
      });

      if (res.ok) {
        setSuccessMsg(`Accreditation cycle transitioned to ${newStatus}.`);
        loadAccreditationData();
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to update cycle status');
      }
    } catch (err) {
      console.error('Status change error:', err);
      setErrorMsg('Network error updating cycle status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // 4. Export SAR Summary CSV
  const handleExportCSV = () => {
    if (!data) return;

    const headers = [
      'Criterion Code',
      'Criterion Title',
      'Max Marks Weightage',
      'Achieved Projected Marks',
      'Readiness Completion %',
      'Attached Evidence Count',
      'Compliance Status',
    ];

    const rows = data.criteria.map((c) => [
      c.code,
      `"${c.title}"`,
      c.maxMarks,
      c.achievedMarks,
      `${c.percentage}%`,
      c.evidenceCount,
      c.status,
    ]);

    const summaryRow = [
      '"TOTAL NBA TIER-I SCORE"',
      '"Overall Projected Institutional Score"',
      1000,
      data.cycle.achievedScore,
      `${data.cycle.readinessPercentage}%`,
      data.cycle.totalEvidenceFiles,
      data.cycle.status,
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `NBA_Tier_I_SAR_Criteria_Master_${data.cycle.program?.code || 'BTECH-CSE'}_${data.cycle.academicYear}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="p-4 bg-[#F1F5F9] border border-[#233876]/20 rounded-2xl text-[#233876] text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#233876] shrink-0" />
            <p className="font-medium">{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-[#233876]/70 hover:text-[#233876]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-900 text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <X className="w-5 h-5 text-red-600 shrink-0" />
            <p className="font-medium">{errorMsg}</p>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-[#233876] text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-radial from-[#F1F5F9] to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5F9]/10 text-[#F1F5F9] border border-[#F1F5F9]/20 text-xs font-semibold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5" />
              <span>Lovely Professional University • Accreditation Governance</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              NBA Accreditation Hub & Criteria Tracker
            </h1>
            <p className="text-[#F1F5F9]/80 text-sm mt-1 max-w-2xl leading-relaxed">
              Real-time Self-Assessment Report (SAR) compliance ledger for NBA Tier-I Undergraduate Engineering (1000 Marks Framework).
              Tracking Criteria 1 through 10 readiness and digital evidence proofs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/accreditation/evidence"
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all"
            >
              <FolderOpen className="w-4 h-4 text-[#F15A24]" />
              <span>Evidence Vault</span>
            </Link>

            <button
              onClick={handleExportCSV}
              disabled={!data}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#F15A24] hover:bg-[#d49b33] text-[#233876] font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#233876]" />
              <span>Export SAR Criteria CSV</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
          <RefreshCw className="w-10 h-10 text-[#233876] animate-spin mx-auto mb-3" />
          <p className="text-base font-bold text-slate-800">Loading Institutional Accreditation Ledger...</p>
          <p className="text-xs text-slate-400 mt-1">Aggregating NBA Criteria 1–10 metrics for Lovely Professional University</p>
        </div>
      ) : data ? (
        <>
          {/* Readiness Scorecards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Marks */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Total Projected Marks
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#233876] font-mono">
                  {data.cycle.achievedScore}
                </span>
                <span className="text-xs text-slate-400 font-semibold font-mono">/ 1000</span>
              </div>
              <div className="mt-2 text-xs font-semibold text-[#233876] flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>+{data.cycle.achievedScore - data.cycle.targetScore} marks above Tier-I threshold (750)</span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#233876]" />
            </div>

            {/* Overall Readiness Percentage */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  SAR Readiness Index
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <ShieldCheck className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#233876] font-mono">
                  {data.cycle.readinessPercentage}%
                </span>
                <span className="text-xs text-slate-400 font-semibold">Accreditation Ready</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
                <div
                  className="bg-[#233876] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${data.cycle.readinessPercentage}%` }}
                />
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#233876]" />
            </div>

            {/* Criterion 3 Outcome Score */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Criterion 3 (CO/PO OBE)
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <Sparkles className="w-4 h-4 text-[#F15A24]" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 font-mono">108</span>
                <span className="text-xs text-slate-400 font-semibold font-mono">/ 120 (90%)</span>
              </div>
              <div className="mt-2 text-xs font-semibold text-[#233876]">
                <span>Direct & Indirect Attainment Verified</span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#F15A24]" />
            </div>

            {/* Verified Evidence Documents */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Evidence Vault Proofs
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <FileCheck2 className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#233876] font-mono">
                  {data.cycle.totalEvidenceFiles}
                </span>
                <span className="text-xs text-slate-400 font-semibold">Digital Proofs Attached</span>
              </div>
              <div className="mt-2 text-xs font-medium text-slate-500">
                <Link
                  href="/accreditation/evidence"
                  className="text-[#233876] font-bold hover:underline flex items-center gap-1"
                >
                  View digital vault <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#233876]" />
            </div>
          </div>

          {/* Cycle Governance Toolbar */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cycle Framework:
              </span>
              <span className="px-3 py-1 bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 rounded-xl text-xs font-bold">
                NBA Tier-I Undergraduate Engineering
              </span>

              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-2">
                Academic Year:
              </span>
              <span className="px-3 py-1 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold">
                {data.cycle.academicYear}
              </span>

              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 ml-2">
                Current Status:
              </span>
              <span className="px-3 py-1 bg-[#F15A24]/20 text-[#233876] border border-[#F15A24]/40 rounded-xl text-xs font-bold">
                {data.cycle.status}
              </span>
            </div>

            {canManageCycle && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Lifecycle Action:</span>
                <select
                  value={data.cycle.status}
                  onChange={(e) => handleCycleStatusChange(e.target.value)}
                  disabled={updatingStatus}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                >
                  <option value="PREPARING">PREPARING</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="SUBMITTED">SUBMITTED</option>
                  <option value="ACCREDITED">ACCREDITED</option>
                </select>
              </div>
            )}
          </div>

          {/* Criteria Master Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  NBA Tier-I Undergraduate Engineering: Criteria 1 to 10 Breakdown
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Click on any criterion to inspect sub-criteria mark allocations, rubrics, and attached digital evidence proofs
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1.5 bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 rounded-xl self-start sm:self-auto">
                Program: {data.cycle.program?.code || 'BTECH-CSE'} • {data.cycle.program?.name}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-xs font-semibold font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                    <th className="py-3.5 px-4 w-12 text-center">#</th>
                    <th className="py-3.5 px-4">Criterion Title</th>
                    <th className="py-3.5 px-4 text-center">Weightage</th>
                    <th className="py-3.5 px-4 text-center">Score</th>
                    <th className="py-3.5 px-4">Completion</th>
                    <th className="py-3.5 px-4 text-center">Evidence Proofs</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.criteria.map((c, idx) => {
                    const isExpanded = expandedCriteria[c.code];
                    const isOBECriterion = c.code === 'CRITERION_3';

                    return (
                      <React.Fragment key={c.code}>
                        <tr
                          onClick={() => toggleExpand(c.code)}
                          className={`hover:bg-slate-50/80 cursor-pointer transition-colors ${
                            isOBECriterion ? 'bg-[#F1F5F9]/30' : ''
                          }`}
                        >
                          <td className="py-4 px-4 text-center text-slate-400">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4 text-[#233876] mx-auto" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-slate-400 mx-auto" />
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono font-bold text-[#233876] uppercase text-xs">
                                C{idx + 1}
                              </span>
                              <span className="font-bold text-slate-900">{c.title}</span>
                              {isOBECriterion && (
                                <span className="px-2 py-0.5 rounded-md text-xs font-semibold font-bold bg-[#233876] text-white">
                                  Outcome360 Engine
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center font-mono font-bold text-slate-700">
                            {c.maxMarks} Marks
                          </td>
                          <td className="py-4 px-4 text-center font-mono font-bold text-[#233876]">
                            {c.achievedMarks}
                          </td>
                          <td className="py-4 px-4 w-44">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className={`h-1.5 rounded-full ${
                                    c.percentage >= 80
                                      ? 'bg-[#233876]'
                                      : c.percentage >= 60
                                      ? 'bg-blue-600'
                                      : 'bg-amber-500'
                                  }`}
                                  style={{ width: `${c.percentage}%` }}
                                />
                              </div>
                              <span className="font-mono text-xs font-semibold text-slate-600 font-semibold">
                                {c.percentage}%
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <Link
                              href={`/accreditation/evidence?criteria=${c.code}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-100 hover:bg-[#F1F5F9] hover:text-[#233876] text-slate-700 font-bold text-xs font-semibold transition-colors"
                            >
                              <FileCheck2 className="w-3.5 h-3.5 text-slate-500" />
                              <span>{c.evidenceCount} Files</span>
                            </Link>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <StatusBadge status={c.status} />
                          </td>
                        </tr>

                        {/* Sub-criteria expansion */}
                        {isExpanded && c.subCriteria && c.subCriteria.length > 0 && (
                          <tr className="bg-slate-50/60">
                            <td colSpan={7} className="p-0">
                              <div className="px-12 py-4 border-y border-slate-200/60 space-y-3">
                                <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">
                                  Sub-criteria Breakdown & Mark Allocation
                                </span>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {c.subCriteria.map((sub) => (
                                    <div
                                      key={sub.code}
                                      className="flex items-center justify-between p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs"
                                    >
                                      <div className="flex items-center gap-2.5 pr-2">
                                        <span className="font-mono font-bold text-[#233876] text-xs font-semibold">
                                          {sub.code}
                                        </span>
                                        <span className="text-slate-800 text-xs font-semibold">{sub.title}</span>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-mono text-xs font-bold text-[#233876]">
                                          {sub.achievedMarks}
                                        </span>
                                        <span className="font-mono text-xs text-slate-400">/ {sub.maxMarks}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
