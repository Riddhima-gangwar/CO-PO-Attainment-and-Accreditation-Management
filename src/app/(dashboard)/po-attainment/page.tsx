'use client';

import React, { useState, useEffect } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet,
  Layers,
  Sparkles,
  ArrowRight,
  RefreshCw,
  BookOpen,
  X,
  Sliders,
  ChevronDown,
  ChevronUp,
  Download,
  Info,
  Calendar,
  Building,
} from 'lucide-react';
import Link from 'next/link';

interface ProgramOption {
  id: string;
  code: string;
  name: string;
  department: {
    id: string;
    code: string;
    name: string;
    institutionId?: string;
  };
}

interface FinalPoAttainmentResult {
  poCode: string;
  poTitle: string;
  poDescription: string;
  directAttainment: number;
  indirectAttainment: number;
  finalAttainment: number;
  targetBenchmark: number;
  gap: number;
  isTargetMet: boolean;
  contributingCoursesCount: number;
  recommendedCqiAction?: string;
}

interface CoursePoRollupSummary {
  courseCode: string;
  courseName: string;
  semester: number;
  credits: number;
  poContributions: Record<string, number | null>;
  psoContributions: Record<string, number | null>;
}

interface ProgramPoAttainmentSummary {
  programCode: string;
  programName: string;
  academicYear: string;
  batch: string;
  directWeightage: number;
  indirectWeightage: number;
  overallPoAttainment: number;
  overallPsoAttainment: number;
  targetsMetCount: number;
  targetsMissedCount: number;
  courseRollups: CoursePoRollupSummary[];
  poResults: FinalPoAttainmentResult[];
  psoResults: FinalPoAttainmentResult[];
}

function StatusBadge({ isMet }: { isMet: boolean }) {
  if (isMet) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#233876]" />
        Target Met
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
      <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
      Gap Identified
    </span>
  );
}

function AttainmentScoreBadge({ score }: { score: number | null }) {
  if (score === null || score === undefined || score === 0) {
    return <span className="text-slate-300 font-mono text-xs">-</span>;
  }
  let bgClass = 'bg-[#F1F5F9] text-[#233876] border-[#233876]/20 font-bold';
  if (score >= 2.5) {
    bgClass = 'bg-[#F1F5F9] text-[#233876] border-[#233876]/30 font-bold';
  } else if (score < 2.0) {
    bgClass = 'bg-amber-50 text-amber-800 border-amber-200 font-semibold';
  }
  return (
    <span className={`inline-block px-2 py-0.5 rounded text-xs font-mono border ${bgClass}`}>
      {score.toFixed(2)}
    </span>
  );
}

export default function PoAttainmentPage() {
  const [userRole, setUserRole] = useState<string>('');
  const [userName, setUserName] = useState<string>('');

  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [academicYear, setAcademicYear] = useState<string>('2024-2025');
  const [batch, setBatch] = useState<string>('2022-2026');

  // Weightage controls
  const [directWeight, setDirectWeight] = useState<number>(0.8);
  const [indirectWeight, setIndirectWeight] = useState<number>(0.2);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  // Data states
  const [summary, setSummary] = useState<ProgramPoAttainmentSummary | null>(null);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [snapshot, setSnapshot] = useState<any | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [freezing, setFreezing] = useState<boolean>(false);
  const [unlocking, setUnlocking] = useState<boolean>(false);
  const [verifying, setVerifying] = useState<boolean>(false);

  // Modals & Notifications
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'po_summary' | 'course_matrix' | 'spectrum' | 'cqi_plan'>('po_summary');
  const [selectedPoForCqi, setSelectedPoForCqi] = useState<FinalPoAttainmentResult | null>(null);
  const [showFreezeModal, setShowFreezeModal] = useState<boolean>(false);
  const [showUnlockModal, setShowUnlockModal] = useState<boolean>(false);
  const [showVerifyModal, setShowVerifyModal] = useState<boolean>(false);
  const [verificationResult, setVerificationResult] = useState<any | null>(null);

  const isHODorAdmin = userRole === 'SUPER_ADMIN' || userRole === 'INSTITUTION_ADMIN' || userRole === 'HOD';
  const isCoordinator = userRole === 'ACCREDITATION_COORDINATOR' || userRole === 'PROGRAM_COORDINATOR';
  const canFreeze = isHODorAdmin || isCoordinator;

  // 1. Load User Session
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            setUserRole(data.user.role);
            setUserName(data.user.fullName);
          }
        }
      } catch (err) {
        console.error('Failed to load user session', err);
      }
    }
    loadUser();
  }, []);

  // 2. Initial Load: Fetch Programs
  useEffect(() => {
    async function loadPrograms() {
      try {
        const res = await fetch('/api/programs');
        if (res.ok) {
          const data = await res.json();
          const progs = data.programs || [];
          setPrograms(progs);
          if (progs.length > 0) {
            setSelectedProgramId(progs[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load programs:', err);
      }
    }
    loadPrograms();
  }, []);

  // 3. Load PO Attainment Data
  const fetchPoAttainment = async () => {
    if (!selectedProgramId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const url = `/api/attainment/po?programId=${selectedProgramId}&academicYear=${academicYear}&batch=${batch}&directWeight=${directWeight}&indirectWeight=${indirectWeight}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setSummary(data.summary);
        setIsLocked(data.isLocked);
        setSnapshot(data.snapshot);
      } else {
        const errData = await res.json();
        setErrorMsg(errData.error || 'Failed to fetch PO attainment');
      }
    } catch (err) {
      console.error('Failed to fetch PO attainment:', err);
      setErrorMsg('Network error fetching PO attainment calculation');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPoAttainment();
  }, [selectedProgramId, academicYear, batch, directWeight, indirectWeight]);

  // 4. Freeze & Lock Program Snapshot
  const handleFreezeSnapshot = async () => {
    if (!summary || !selectedProgramId || !canFreeze) return;

    setFreezing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/attainment/po', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: selectedProgramId,
          academicYear,
          batch,
          directWeightage: directWeight,
          indirectWeightage: indirectWeight,
          summaryPayload: summary,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setIsLocked(true);
        setSnapshot(data.snapshot);
        setShowFreezeModal(false);
        setSuccessMsg(
          `SAR Attainment Run successfully locked! SHA-256 Seal: ${data.snapshot.checksumSha256.slice(0, 16)}...`
        );
        fetchPoAttainment();
        setTimeout(() => setSuccessMsg(''), 6000);
      } else {
        setErrorMsg(data.error || 'Failed to lock attainment snapshot.');
      }
    } catch (err) {
      console.error('Error locking attainment:', err);
      setErrorMsg('Network error while locking attainment.');
    } finally {
      setFreezing(false);
    }
  };

  // 5. Unlock Program Snapshot
  const handleUnlockSnapshot = async () => {
    if (!snapshot?.id || !isHODorAdmin) return;

    setUnlocking(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/attainment/po/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runId: snapshot.id,
          reason: 'Academic authority requested curriculum or marks recalculation',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setIsLocked(false);
        setSnapshot(null);
        setShowUnlockModal(false);
        setSuccessMsg('SAR Snapshot unlocked for revisions.');
        fetchPoAttainment();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        setErrorMsg(data.error || 'Failed to unlock attainment snapshot.');
      }
    } catch (err) {
      console.error('Error unlocking attainment:', err);
      setErrorMsg('Network error while unlocking attainment.');
    } finally {
      setUnlocking(false);
    }
  };

  // 6. Verify Cryptographic Seal
  const handleVerifySeal = async () => {
    if (!snapshot?.id) return;
    setVerifying(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/attainment/po/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runId: snapshot.id }),
      });

      const data = await res.json();
      setVerificationResult(data);
      setShowVerifyModal(true);
    } catch (err) {
      console.error('Verify seal error:', err);
      setErrorMsg('Failed to verify cryptographic seal');
    } finally {
      setVerifying(false);
    }
  };

  // 7. Export CSV for SAR Tables
  const handleExportCSV = () => {
    if (!summary) return;

    if (activeTab === 'course_matrix') {
      // Export Table 3.3.1 Course-PO Matrix
      const poCodes = summary.poResults.map((p) => p.poCode);
      const psoCodes = summary.psoResults.map((p) => p.poCode);
      const headers = ['Course Code', 'Course Title', 'Semester', 'Credits', ...poCodes, ...psoCodes];

      const rows = summary.courseRollups.map((cr) => {
        const poScores = poCodes.map((c) => (cr.poContributions[c] !== null ? cr.poContributions[c]?.toFixed(2) : '-'));
        const psoScores = psoCodes.map((c) => (cr.psoContributions[c] !== null ? cr.psoContributions[c]?.toFixed(2) : '-'));
        return [`"${cr.courseCode}"`, `"${cr.courseName}"`, `S${cr.semester}`, cr.credits, ...poScores, ...psoScores];
      });

      const directRow = [
        '"DIRECT PO ATTAINMENT MEAN"',
        '"—"',
        '"—"',
        '"—"',
        ...summary.poResults.map((p) => p.directAttainment.toFixed(2)),
        ...summary.psoResults.map((p) => p.directAttainment.toFixed(2)),
      ];

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((r) => r.join(',')), directRow.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `NBA_SAR_Table_3.3.1_Course_PO_Matrix_${summary.programCode}_${summary.academicYear}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      // Export Table 3.3.2 PO Attainment Summary
      const headers = [
        'PO/PSO Code',
        'Outcome Title',
        'Mapped Courses Count',
        `Direct Attainment (${(summary.directWeightage * 100).toFixed(0)}%)`,
        `Indirect Attainment (${(summary.indirectWeightage * 100).toFixed(0)}%)`,
        'Overall Attainment Score',
        'Target Benchmark Level',
        'Gap (Benchmark - Attainment)',
        'Accreditation Compliance Status',
        'NBA Criterion 3.3.3 CQI Continuous Quality Improvement Action',
      ];

      const rows = [...summary.poResults, ...summary.psoResults].map((outcome) => [
        outcome.poCode,
        `"${outcome.poTitle}"`,
        outcome.contributingCoursesCount,
        outcome.directAttainment.toFixed(2),
        outcome.indirectAttainment !== null && outcome.indirectAttainment !== undefined
          ? outcome.indirectAttainment.toFixed(2)
          : 'Survey pending',
        outcome.finalAttainment.toFixed(2),
        outcome.targetBenchmark.toFixed(1),
        outcome.gap <= 0 ? `+${Math.abs(outcome.gap).toFixed(2)}` : `-${outcome.gap.toFixed(2)}`,
        outcome.isTargetMet ? 'TARGET MET' : 'ACTION REQUIRED',
        `"${(outcome.recommendedCqiAction || 'Benchmark satisfied').replace(/"/g, '""')}"`,
      ]);

      const summaryRow = [
        '"OVERALL PROGRAM ATTAINMENT"',
        `"PO Mean: ${summary.overallPoAttainment.toFixed(2)} | PSO Mean: ${summary.overallPsoAttainment.toFixed(2)}"`,
        summary.courseRollups.length,
        '—',
        '—',
        summary.overallPoAttainment.toFixed(2),
        '2.0',
        `${((summary.overallPoAttainment / 3.0) * 100).toFixed(1)}% Attainment Index`,
        `Targets Met: ${summary.targetsMetCount}/${summary.poResults.length + summary.psoResults.length}`,
        `"Academic Year ${summary.academicYear} Batch ${summary.batch}"`,
      ];

      const csvContent =
        'data:text/csv;charset=utf-8,' +
        [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join('\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `NBA_SAR_Table_3.3.2_PO_Attainment_${summary.programCode}_${summary.academicYear}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const selectedProgram = programs.find((p) => p.id === selectedProgramId);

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
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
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
              <span>Lovely Professional University • NBA Criterion 3.3 Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Program Outcomes (PO & PSO) Attainment Rollup
            </h1>
            <p className="text-[#F1F5F9]/80 text-sm mt-1 max-w-2xl leading-relaxed">
              Automated multi-course articulation rollup aggregating Course Outcomes (COs) to Program Outcomes (PO1–PO12)
              and Program Specific Outcomes (PSOs) conforming to National Board of Accreditation (NBA) SAR Criteria 3.3.1 & 3.3.2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all cursor-pointer"
            >
              <Sliders className="w-4 h-4 text-[#F15A24]" />
              <span>Weightage Rules</span>
              {showConfig ? <ChevronUp className="w-3.5 h-3.5 text-white/70" /> : <ChevronDown className="w-3.5 h-3.5 text-white/70" />}
            </button>

            <button
              onClick={handleExportCSV}
              disabled={!summary}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#F15A24]" />
              <span>Export SAR CSV</span>
            </button>

            {isLocked ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleVerifySeal}
                  disabled={verifying}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[#F1F5F9] text-[#233876] rounded-xl text-xs font-bold shadow-md hover:bg-white transition-all cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#233876]" />
                  <span>Verify SHA-256 Seal</span>
                </button>
                {isHODorAdmin && (
                  <button
                    onClick={() => setShowUnlockModal(true)}
                    className="p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs border border-white/20 transition-all cursor-pointer"
                    title="Unlock snapshot for revision"
                  >
                    <Unlock className="w-4 h-4 text-amber-300" />
                  </button>
                )}
              </div>
            ) : canFreeze ? (
              <button
                onClick={() => setShowFreezeModal(true)}
                disabled={freezing || loading || !summary}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#F15A24] hover:bg-[#d49b33] text-[#233876] font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
              >
                <Lock className="w-4 h-4 text-[#233876]" />
                <span>Freeze & Lock SAR Run</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Weightage Config Drawer */}
      {showConfig && (
        <div className="p-6 bg-white border border-slate-200 rounded-3xl shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-top-2 duration-200">
          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Direct Attainment Weightage (Course Matrix Rollup):</span>
              <span className="font-mono text-[#233876] font-bold text-sm">{(directWeight * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="0.9"
              step="0.05"
              value={directWeight}
              onChange={(e) => {
                const dw = parseFloat(e.target.value);
                setDirectWeight(dw);
                setIndirectWeight(parseFloat((1 - dw).toFixed(2)));
              }}
              className="w-full accent-[#233876] cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-400 block mt-1">
              NBA guideline specifies 80% Direct Attainment computed from course outcome assessments
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1.5">
              <span>Indirect Attainment Weightage (Exit & Alumni Surveys):</span>
              <span className="font-mono text-[#F15A24] font-bold text-sm">{(indirectWeight * 100).toFixed(0)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.5"
              step="0.05"
              value={indirectWeight}
              onChange={(e) => {
                const iw = parseFloat(e.target.value);
                setIndirectWeight(iw);
                setDirectWeight(parseFloat((1 - iw).toFixed(2)));
              }}
              className="w-full accent-[#F15A24] cursor-pointer"
            />
            <span className="text-xs font-semibold text-slate-400 block mt-1">
              Derived from graduating student exit surveys, employer appraisals, and alumni surveys (20%)
            </span>
          </div>
        </div>
      )}

      {/* Filter and Cohort Selector */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Program Select */}
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#233876]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              Program:
            </span>
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800 shadow-xs"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* Academic Year */}
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#233876]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              AY:
            </span>
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800 shadow-xs"
            >
              <option value="2024-2025">2024-2025</option>
              <option value="2023-2024">2023-2024</option>
            </select>
          </div>

          {/* Graduating Cohort */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
              Cohort Batch:
            </span>
            <select
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              className="px-3.5 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800 shadow-xs"
            >
              <option value="2022-2026">2022-2026 (Current Batch)</option>
              <option value="2021-2025">2021-2025 (Graduating)</option>
              <option value="2020-2024">2020-2024</option>
            </select>
          </div>
        </div>

        <button
          onClick={fetchPoAttainment}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 hover:text-[#233876] border border-slate-200 rounded-xl hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#233876]' : ''}`} />
          Recalculate Matrix
        </button>
      </div>

      {loading ? (
        <div className="py-24 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
          <RefreshCw className="w-10 h-10 text-[#233876] animate-spin mx-auto mb-3" />
          <p className="text-base font-bold text-slate-800">Aggregating Curriculum Outcomes Across Courses...</p>
          <p className="text-xs text-slate-400 mt-1">Executing NBA Criterion 3.3 matrix rollup algorithm for {selectedProgram?.name}</p>
        </div>
      ) : summary ? (
        <>
          {/* Top 4 KPI Scorecards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Overall PO Score */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Overall PO Attainment
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <Award className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#233876] font-mono">
                  {summary.overallPoAttainment.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400 font-semibold font-mono">/ 3.00</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#233876]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{((summary.overallPoAttainment / 3.0) * 100).toFixed(1)}% Attainment Index</span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#233876]" />
            </div>

            {/* Overall PSO Score */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Overall PSO Attainment
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <Sparkles className="w-4 h-4 text-[#F15A24]" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900 font-mono">
                  {summary.overallPsoAttainment.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400 font-semibold font-mono">/ 3.00</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#233876]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{((summary.overallPsoAttainment / 3.0) * 100).toFixed(1)}% Domain Specific</span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#F15A24]" />
            </div>

            {/* Targets Met */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  NBA Benchmark Targets
                </span>
                <span className="p-2 bg-[#F1F5F9] text-[#233876] rounded-xl">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-[#233876] font-mono">
                  {summary.targetsMetCount}
                </span>
                <span className="text-xs text-slate-400 font-semibold">
                  / {summary.poResults.length + summary.psoResults.length} Met
                </span>
              </div>
              <div className="mt-2 text-xs font-medium">
                {summary.targetsMissedCount > 0 ? (
                  <span className="text-amber-700 font-semibold">
                    {summary.targetsMissedCount} outcomes requiring CQI actions
                  </span>
                ) : (
                  <span className="text-[#233876] font-semibold">100% Accreditation benchmarks satisfied</span>
                )}
              </div>
              <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-[#233876]" />
            </div>

            {/* Cryptographic Vault Status */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Accreditation Seal
                </span>
                <span className={`p-2 rounded-xl ${isLocked ? 'bg-[#F1F5F9] text-[#233876]' : 'bg-slate-100 text-slate-500'}`}>
                  {isLocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-xl font-extrabold ${isLocked ? 'text-[#233876]' : 'text-slate-600'}`}>
                  {isLocked ? 'SHA-256 LOCKED' : 'LIVE PREVIEW'}
                </span>
              </div>
              <div className="mt-2 text-xs text-slate-500 truncate">
                {snapshot ? (
                  <span className="font-mono text-xs font-semibold text-[#233876] font-semibold">
                    Hash: {snapshot.checksumSha256.slice(0, 14)}...
                  </span>
                ) : (
                  <span>Ready for institutional freeze</span>
                )}
              </div>
              <div className={`absolute bottom-0 left-0 right-0 h-1.5 ${isLocked ? 'bg-[#233876]' : 'bg-slate-300'}`} />
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
            <button
              onClick={() => setActiveTab('po_summary')}
              className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'po_summary'
                  ? 'border-[#233876] text-[#233876]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Award className="w-4 h-4" />
              SAR Table 3.3.2: Program Outcomes Summary
            </button>
            <button
              onClick={() => setActiveTab('course_matrix')}
              className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'course_matrix'
                  ? 'border-[#233876] text-[#233876]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              SAR Table 3.3.1: Course-PO Articulation Matrix
            </button>
            <button
              onClick={() => setActiveTab('spectrum')}
              className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'spectrum'
                  ? 'border-[#233876] text-[#233876]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Visual Analytics & Radar Spectrum
            </button>
            <button
              onClick={() => setActiveTab('cqi_plan')}
              className={`pb-3.5 text-xs font-bold uppercase tracking-wider flex items-center gap-2 border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'cqi_plan'
                  ? 'border-[#233876] text-[#233876]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#F15A24]" />
              Criterion 3.3.3 CQI Continuous Quality Plan
            </button>
          </div>

          {/* Tab 1: SAR Table 3.3.2 Program Outcome Attainments */}
          {activeTab === 'po_summary' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-6 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    NBA SAR Table 3.3.2: Attainment of Program Outcomes (PO1–PO12 & PSO1–PSO2)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Direct Course Rollup ({(summary.directWeightage * 100).toFixed(0)}%) + Indirect Graduate Survey Attainment ({(summary.indirectWeightage * 100).toFixed(0)}%)
                  </p>
                </div>
                <div className="text-xs font-semibold px-3 py-1.5 bg-[#F1F5F9] text-[#233876] rounded-xl border border-[#233876]/20">
                  Target Benchmark: 2.00 / 3.00
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-xs font-semibold font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      <th className="py-3.5 px-5">Outcome</th>
                      <th className="py-3.5 px-4">Statement & Competency</th>
                      <th className="py-3.5 px-4 text-center">Courses Mapped</th>
                      <th className="py-3.5 px-4 text-right">Direct ({(summary.directWeightage * 100).toFixed(0)}%)</th>
                      <th className="py-3.5 px-4 text-right">Indirect ({(summary.indirectWeightage * 100).toFixed(0)}%)</th>
                      <th className="py-3.5 px-4 text-right">Overall Attainment</th>
                      <th className="py-3.5 px-4 text-right">Target</th>
                      <th className="py-3.5 px-4 text-right">Gap</th>
                      <th className="py-3.5 px-4 text-center">Status</th>
                      <th className="py-3.5 px-5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {/* PO1 to PO12 */}
                    {summary.poResults.map((po) => (
                      <tr key={po.poCode} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-5 font-bold font-mono text-[#233876]">{po.poCode}</td>
                        <td className="py-3.5 px-4 max-w-sm">
                          <p className="font-bold text-slate-900">{po.poTitle}</p>
                          <p className="text-xs font-semibold text-slate-400 line-clamp-1 mt-0.5" title={po.poDescription}>
                            {po.poDescription}
                          </p>
                          {/* Mini Progress Bar */}
                          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                            <div
                              className="h-full bg-[#233876] rounded-full"
                              style={{ width: `${Math.min(100, (po.finalAttainment / 3.0) * 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-medium text-slate-600">
                          {po.contributingCoursesCount}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-700">
                          {po.directAttainment.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-700">
                          {po.indirectAttainment !== null && po.indirectAttainment !== undefined
                            ? po.indirectAttainment.toFixed(2)
                            : 'Survey pending'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 bg-slate-50/50">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs ${
                              po.finalAttainment >= po.targetBenchmark
                                ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {po.finalAttainment.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                          {po.targetBenchmark.toFixed(1)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-bold ${
                            po.gap <= 0 ? 'text-[#233876]' : 'text-amber-700'
                          }`}
                        >
                          {po.gap <= 0 ? `+${Math.abs(po.gap).toFixed(2)}` : `-${po.gap.toFixed(2)}`}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge isMet={po.isTargetMet} />
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button
                            onClick={() => setSelectedPoForCqi(po)}
                            className="px-3 py-1 text-xs font-semibold text-[#233876] hover:bg-[#F1F5F9] rounded-lg border border-[#233876]/20 transition-all cursor-pointer"
                          >
                            CQI Plan
                          </button>
                        </td>
                      </tr>
                    ))}

                    {/* Section Divider for PSOs */}
                    <tr className="bg-[#233876]/5">
                      <td colSpan={10} className="py-2.5 px-5 text-xs font-bold uppercase tracking-wider text-[#233876]">
                        Program Specific Outcomes (PSOs)
                      </td>
                    </tr>

                    {/* PSO1 & PSO2 */}
                    {summary.psoResults.map((pso) => (
                      <tr key={pso.poCode} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-5 font-bold font-mono text-[#F15A24]">{pso.poCode}</td>
                        <td className="py-3.5 px-4 max-w-sm">
                          <p className="font-bold text-slate-900">{pso.poTitle}</p>
                          <p className="text-xs font-semibold text-slate-400 line-clamp-1 mt-0.5" title={pso.poDescription}>
                            {pso.poDescription}
                          </p>
                          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
                            <div
                              className="h-full bg-[#F15A24] rounded-full"
                              style={{ width: `${Math.min(100, (pso.finalAttainment / 3.0) * 100)}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-medium text-slate-600">
                          {pso.contributingCoursesCount}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-700">
                          {pso.directAttainment.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-700">
                          {pso.indirectAttainment !== null && pso.indirectAttainment !== undefined
                            ? pso.indirectAttainment.toFixed(2)
                            : 'Survey pending'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 bg-slate-50/50">
                          <span
                            className={`px-2.5 py-1 rounded-lg text-xs ${
                              pso.finalAttainment >= pso.targetBenchmark
                                ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                            }`}
                          >
                            {pso.finalAttainment.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono text-slate-500">
                          {pso.targetBenchmark.toFixed(1)}
                        </td>
                        <td
                          className={`py-3.5 px-4 text-right font-mono font-bold ${
                            pso.gap <= 0 ? 'text-[#233876]' : 'text-amber-700'
                          }`}
                        >
                          {pso.gap <= 0 ? `+${Math.abs(pso.gap).toFixed(2)}` : `-${pso.gap.toFixed(2)}`}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <StatusBadge isMet={pso.isTargetMet} />
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          <button
                            onClick={() => setSelectedPoForCqi(pso)}
                            className="px-3 py-1 text-xs font-semibold text-[#233876] hover:bg-[#F1F5F9] rounded-lg border border-[#233876]/20 transition-all cursor-pointer"
                          >
                            CQI Plan
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 2: SAR Table 3.3.1 Course-PO Attainment Matrix */}
          {activeTab === 'course_matrix' && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
              <div className="p-6 bg-[#F8FAFC] border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    NBA SAR Table 3.3.1: Course-PO Articulation Matrix (Curriculum Rollup)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Direct PO contribution scores calculated via weighted average: &Sigma;(CO Attainment &times; Mapping Level) / &Sigma;(Mapping Level)
                  </p>
                </div>
                <button
                  onClick={handleExportCSV}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-[#233876] text-white rounded-xl text-xs font-semibold shadow-xs hover:bg-[#233876]/90 transition-all cursor-pointer self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Table 3.3.1 CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-xs font-semibold font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200">
                      <th className="py-3.5 px-4 text-left sticky left-0 bg-slate-50 z-10">Course</th>
                      <th className="py-3.5 px-2">Sem</th>
                      <th className="py-3.5 px-2">Cr</th>
                      {summary.poResults.map((po) => (
                        <th key={po.poCode} className="py-3.5 px-2 font-mono">
                          {po.poCode}
                        </th>
                      ))}
                      {summary.psoResults.map((pso) => (
                        <th key={pso.poCode} className="py-3.5 px-2 font-mono text-[#233876] bg-[#F1F5F9]/60">
                          {pso.poCode}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {summary.courseRollups.map((cr) => (
                      <tr key={cr.courseCode} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-left font-bold font-mono text-slate-900 sticky left-0 bg-white shadow-xs">
                          {cr.courseCode}
                          <span className="block text-xs font-semibold font-normal text-slate-400 truncate max-w-[160px]">
                            {cr.courseName}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-slate-500 font-mono">S{cr.semester}</td>
                        <td className="py-3 px-2 text-slate-500 font-mono">{cr.credits}</td>

                        {/* PO1 - PO12 */}
                        {summary.poResults.map((po) => (
                          <td key={po.poCode} className="py-3 px-2">
                            <AttainmentScoreBadge score={cr.poContributions[po.poCode]} />
                          </td>
                        ))}

                        {/* PSO1 - PSO2 */}
                        {summary.psoResults.map((pso) => (
                          <td key={pso.poCode} className="py-3 px-2 bg-[#F1F5F9]/20">
                            <AttainmentScoreBadge score={cr.psoContributions[pso.poCode]} />
                          </td>
                        ))}
                      </tr>
                    ))}

                    {/* Direct PO Average Row */}
                    <tr className="bg-[#233876] font-bold text-white">
                      <td className="py-3.5 px-4 text-left font-bold sticky left-0 bg-[#233876] z-10">
                        DIRECT PO ATTAINMENT
                      </td>
                      <td className="py-3.5 px-2" colSpan={2}>
                        MEAN
                      </td>
                      {summary.poResults.map((po) => (
                        <td key={po.poCode} className="py-3.5 px-2 font-mono font-bold text-[#F15A24]">
                          {po.directAttainment.toFixed(2)}
                        </td>
                      ))}
                      {summary.psoResults.map((pso) => (
                        <td key={pso.poCode} className="py-3.5 px-2 font-mono font-bold text-white bg-[#233876]/80">
                          {pso.directAttainment.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Tab 3: Visual Analytics & Spectrum */}
          {activeTab === 'spectrum' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Program Outcome Attainment Spectrum (0.0 – 3.0 Scale)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Visual comparison of achieved attainment across PO1–PO12 and PSO1–PSO2 vs NBA target benchmark (2.00)
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-[#233876]">
                      <span className="w-3 h-3 rounded-full bg-[#233876]" />
                      Achieved Attainment
                    </span>
                    <span className="flex items-center gap-1.5 text-[#F15A24]">
                      <span className="w-3 h-1 bg-[#F15A24]" />
                      Target Benchmark (2.0)
                    </span>
                  </div>
                </div>

                {/* Horizontal Spectrum Bars */}
                <div className="space-y-3 pt-2">
                  {[...summary.poResults, ...summary.psoResults].map((outcome) => {
                    const pct = Math.min(100, (outcome.finalAttainment / 3.0) * 100);
                    const benchmarkPct = (2.0 / 3.0) * 100;
                    const isPSO = outcome.poCode.startsWith('PSO');

                    return (
                      <div key={outcome.poCode} className="flex items-center gap-3">
                        <div className="w-16 shrink-0 font-mono text-xs font-bold text-slate-700">
                          <span className={isPSO ? 'text-[#F15A24]' : 'text-[#233876]'}>{outcome.poCode}</span>
                        </div>
                        <div className="flex-1 relative bg-slate-100 h-6 rounded-lg overflow-hidden flex items-center">
                          {/* Benchmark Target Indicator Line */}
                          <div
                            className="absolute top-0 bottom-0 w-0.5 bg-[#F15A24] z-10"
                            style={{ left: `${benchmarkPct}%` }}
                            title="NBA Target Benchmark (2.0 / 3.0)"
                          />
                          {/* Attainment Fill */}
                          <div
                            className={`h-full rounded-lg transition-all duration-500 ${
                              outcome.isTargetMet ? 'bg-[#233876]' : 'bg-amber-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                          <span className="absolute right-3 text-xs font-semibold font-mono font-bold text-slate-600">
                            {outcome.finalAttainment.toFixed(2)} / 3.00
                          </span>
                        </div>
                        <div className="w-24 shrink-0 text-right">
                          <StatusBadge isMet={outcome.isTargetMet} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: CQI Continuous Quality Plan */}
          {activeTab === 'cqi_plan' && (
            <div className="space-y-4">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-5 h-5 text-[#F15A24]" />
                  <h3 className="text-base font-bold text-slate-900">
                    Accreditation Continuous Quality Improvement (CQI) Matrix
                  </h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Mandatory NBA Criterion 3.3.3: Action taken in points where attainment level is less than the target benchmark.
                  Outcomes with positive margins are tracked to raise future institutional thresholds.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[...summary.poResults, ...summary.psoResults].map((outcome) => (
                  <div
                    key={outcome.poCode}
                    className={`p-6 rounded-3xl border transition-all ${
                      outcome.isTargetMet
                        ? 'bg-white border-slate-200'
                        : 'bg-amber-50/40 border-amber-300 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold font-mono ${
                            outcome.poCode.startsWith('PSO')
                              ? 'bg-[#F1F5F9] text-[#233876]'
                              : 'bg-[#233876] text-white'
                          }`}
                        >
                          {outcome.poCode}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900">{outcome.poTitle}</h4>
                      </div>
                      <StatusBadge isMet={outcome.isTargetMet} />
                    </div>

                    <div className="grid grid-cols-3 gap-2 my-4 p-3 bg-slate-50 rounded-2xl text-center text-xs">
                      <div>
                        <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Target</span>
                        <span className="font-mono font-semibold text-slate-700">
                          {outcome.targetBenchmark.toFixed(1)}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Achieved</span>
                        <span
                          className={`font-mono font-bold ${
                            outcome.isTargetMet ? 'text-[#233876]' : 'text-amber-700'
                          }`}
                        >
                          {outcome.finalAttainment.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Gap</span>
                        <span
                          className={`font-mono font-bold ${
                            outcome.gap <= 0 ? 'text-[#233876]' : 'text-amber-700'
                          }`}
                        >
                          {outcome.gap <= 0 ? `+${Math.abs(outcome.gap).toFixed(2)}` : `-${outcome.gap.toFixed(2)}`}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-500 block mb-1">
                        CQI Action / Pedagogical Intervention:
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200">
                        {outcome.recommendedCqiAction}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : null}

      {/* CQI Action Modal */}
      {selectedPoForCqi && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-[#233876] text-white rounded-lg font-mono font-bold text-xs">
                  {selectedPoForCqi.poCode}
                </span>
                <h3 className="text-base font-bold text-slate-900">{selectedPoForCqi.poTitle}</h3>
              </div>
              <button
                onClick={() => setSelectedPoForCqi(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 py-5 text-xs">
              <div>
                <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Outcome Description
                </span>
                <p className="text-slate-600 bg-slate-50 p-3.5 rounded-xl leading-relaxed">
                  {selectedPoForCqi.poDescription}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 p-3 bg-slate-50 rounded-2xl text-center">
                <div>
                  <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Target</span>
                  <span className="text-sm font-mono font-semibold text-slate-700">
                    {selectedPoForCqi.targetBenchmark.toFixed(1)}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Attainment</span>
                  <span className="text-sm font-mono font-bold text-[#233876]">
                    {selectedPoForCqi.finalAttainment.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-400 block uppercase font-bold">Status</span>
                  <StatusBadge isMet={selectedPoForCqi.isTargetMet} />
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  NBA CQI Action Plan & Remedial Measure
                </span>
                <p className="text-slate-800 bg-[#F1F5F9]/60 border border-[#233876]/20 p-4 rounded-xl leading-relaxed font-medium">
                  {selectedPoForCqi.recommendedCqiAction}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedPoForCqi(null)}
                className="px-5 py-2.5 bg-[#233876] hover:bg-[#233876]/90 text-white rounded-xl text-xs font-semibold"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Freeze Snapshot Modal */}
      {showFreezeModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-[#233876] mb-4">
              <div className="p-3 bg-[#F1F5F9] rounded-2xl">
                <Lock className="w-6 h-6 text-[#233876]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Freeze & Lock SAR Attainment Run</h3>
                <p className="text-xs text-slate-500">Cryptographic Seal Generation</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Freezing this institutional PO Attainment snapshot will compute an immutable <strong>SHA-256 cryptographic checksum</strong> over the entire curriculum rollup payload. This record will serve as official accreditation evidence for NBA SAR Criterion 3.3.
            </p>

            <div className="p-3 bg-slate-50 rounded-2xl text-xs text-slate-600 space-y-1.5 mb-6">
              <div className="flex justify-between">
                <span>Program:</span>
                <span className="font-bold font-mono text-slate-800">{selectedProgram?.code}</span>
              </div>
              <div className="flex justify-between">
                <span>Academic Year:</span>
                <span className="font-bold text-slate-800">{academicYear}</span>
              </div>
              <div className="flex justify-between">
                <span>Cohort Batch:</span>
                <span className="font-bold text-slate-800">{batch}</span>
              </div>
              <div className="flex justify-between">
                <span>Overall PO Score:</span>
                <span className="font-bold font-mono text-[#233876]">{summary?.overallPoAttainment.toFixed(2)} / 3.00</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowFreezeModal(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleFreezeSnapshot}
                disabled={freezing}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#233876]/90 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {freezing ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Freezing Snapshot...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5 text-[#F15A24]" />
                    Confirm & Freeze Snapshot
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Unlock Snapshot Modal */}
      {showUnlockModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-amber-700 mb-4">
              <div className="p-3 bg-amber-50 rounded-2xl">
                <Unlock className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Unlock SAR Attainment Snapshot</h3>
                <p className="text-xs text-slate-500">Authorized Academic Override</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              Unlocking will revert the snapshot to <strong>DRAFT</strong> mode, allowing the department to recalculate matrix rollups after adjusting marks or course mappings. An audit event will be permanently recorded.
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowUnlockModal(false)}
                className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleUnlockSnapshot}
                disabled={unlocking}
                className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
              >
                {unlocking ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Unlocking Snapshot...
                  </>
                ) : (
                  'Confirm Unlock'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verification Modal */}
      {showVerifyModal && verificationResult && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-[#233876]" />
                <h3 className="text-base font-bold text-slate-900">Cryptographic Seal Verification</h3>
              </div>
              <button
                onClick={() => setShowVerifyModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 py-5 text-xs">
              <div className={`p-4 rounded-2xl flex items-center gap-3 ${verificationResult.verified ? 'bg-[#F1F5F9] text-[#233876]' : 'bg-red-50 text-red-900'}`}>
                {verificationResult.verified ? (
                  <CheckCircle2 className="w-6 h-6 text-[#233876] shrink-0" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-red-600 shrink-0" />
                )}
                <div>
                  <h4 className="font-bold text-sm">
                    {verificationResult.verified ? 'Cryptographic Integrity Verified' : 'Checksum Mismatch (Tamper Detected)'}
                  </h4>
                  <p className="text-xs opacity-80 mt-0.5">
                    {verificationResult.verified
                      ? 'The stored results payload matches the computed SHA-256 seal perfectly.'
                      : 'The stored results payload does not match the original hash!'}
                  </p>
                </div>
              </div>

              <div className="space-y-2 font-mono text-xs font-semibold bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block font-sans text-xs font-semibold uppercase font-bold">Algorithm</span>
                  <span className="font-semibold text-slate-800">{verificationResult.algorithm}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-sans text-xs font-semibold uppercase font-bold">Stored Checksum</span>
                  <span className="font-semibold text-slate-800 break-all">{verificationResult.storedChecksum}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-sans text-xs font-semibold uppercase font-bold">Calculated Checksum</span>
                  <span className="font-semibold text-[#233876] break-all">{verificationResult.calculatedChecksum}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <div>
                    <span className="text-slate-400 block font-sans text-xs font-semibold uppercase font-bold">Approved By</span>
                    <span className="font-sans font-semibold text-slate-800">{verificationResult.approvedBy || 'System Admin'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-sans text-xs font-semibold uppercase font-bold">Audited By</span>
                    <span className="font-sans font-semibold text-slate-800">{verificationResult.verifiedBy} ({verificationResult.verifiedByRole})</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setShowVerifyModal(false)}
                className="px-5 py-2.5 bg-[#233876] hover:bg-[#233876]/90 text-white rounded-xl text-xs font-semibold"
              >
                Close Verification Audit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
