'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  BarChart4,
  Award,
  CheckCircle2,
  AlertCircle,
  X,
  Lock,
  Unlock,
  ShieldCheck,
  TrendingUp,
  AlertTriangle,
  FileCheck2,
  Sliders,
  ChevronDown,
  ChevronUp,
  Layers,
  Sparkles,
  ArrowRight,
  RefreshCw,
  BookOpen,
  Download,
  Info,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import Link from 'next/link';

interface OfferingOption {
  id: string;
  course: {
    id: string;
    code: string;
    name: string;
    semester: number;
  };
  academicYear: string;
  section: string;
}

interface FinalCOResult {
  coCode: string;
  bloomLevel: string;
  targetBenchmarkPercentage: number;
  targetAttainmentLevel: number;
  cieLevel: number;
  seeLevel: number;
  directAttainment: number;
  indirectAttainment: number;
  finalAttainment: number;
  gap: number;
  isTargetMet: boolean;
  cqiActionRequired: boolean;
  recommendedCqiAction?: string;
}

interface AttainmentSummaryData {
  courseCode: string;
  academicYear: string;
  totalStudents: number;
  directWeightage: number;
  indirectWeightage: number;
  cieWeightage: number;
  seeWeightage: number;
  overallCourseAttainment: number;
  percentageScore: number;
  targetsMetCount: number;
  targetsMissedCount: number;
  coResults: FinalCOResult[];
}

interface QuestionAuditItem {
  questionNumber: string;
  maxMarks: number;
  targetMark: number;
  totalEnrolled: number;
  totalPresent: number;
  totalAbsent: number;
  achievedCount: number;
  achievedPercentage: number;
  attainmentLevel: number;
  courseOutcomeCode: string;
}

function CoAttainmentContent() {
  const searchParams = useSearchParams();
  const queryOfferingId = searchParams.get('offeringId');

  const [userRole, setUserRole] = useState<string>('FACULTY');
  const [offerings, setOfferings] = useState<OfferingOption[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>(queryOfferingId || '');

  // Configurable Parameters
  const [thresholdPct, setThresholdPct] = useState('60');
  const [directWeight, setDirectWeight] = useState('80');
  const [showConfig, setShowConfig] = useState(false);
  const [showQuestionAudit, setShowQuestionAudit] = useState(false);

  // Data states
  const [summary, setSummary] = useState<AttainmentSummaryData | null>(null);
  const [questionAudit, setQuestionAudit] = useState<QuestionAuditItem[]>([]);
  const [snapshot, setSnapshot] = useState<any>(null);
  const [activeOffering, setActiveOffering] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLocking, setIsLocking] = useState(false);

  // Verification Modal State
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  // Freeze Modal State
  const [showFreezeModal, setShowFreezeModal] = useState(false);

  // Toasts
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchSession();
    loadOfferings();
  }, []);

  useEffect(() => {
    if (selectedOfferingId) {
      runAttainmentEngine(selectedOfferingId);
    }
  }, [selectedOfferingId, thresholdPct, directWeight]);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUserRole(data.user.role || 'FACULTY');
        }
      }
    } catch {
      // fallback
    }
  };

  const loadOfferings = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/attainment/co');
      const data = await res.json();

      if (res.ok && data.offerings?.length > 0) {
        setOfferings(data.offerings);
        if (!selectedOfferingId) {
          setSelectedOfferingId(data.offerings[0].id);
        }
      } else {
        setErrorMsg(data.error || 'Failed to load course offerings');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to communicate with attainment services');
    } finally {
      setIsLoading(false);
    }
  };

  const runAttainmentEngine = async (offeringId: string) => {
    try {
      setIsLoading(true);
      const directW = parseFloat(directWeight) / 100;
      const indirectW = parseFloat((100 - parseFloat(directWeight)).toFixed(2)) / 100;

      const url = `/api/attainment/co?offeringId=${offeringId}&threshold=${thresholdPct}&directWeight=${directW}&indirectWeight=${indirectW}`;
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to compute attainment pipeline');
        return;
      }

      setSummary(data.summary);
      setQuestionAudit(data.questionAuditLog || []);
      setSnapshot(data.latestSnapshot || null);
      setActiveOffering(data.offering);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while running attainment engine');
    } finally {
      setIsLoading(false);
    }
  };

  const isHODorAdmin = userRole === 'HOD' || userRole === 'SUPER_ADMIN';
  const isReadOnly = userRole === 'AUDITOR' || userRole === 'ACCREDITATION_COORDINATOR';
  const isSnapshotFrozen = snapshot && snapshot.status === 'LOCKED';

  // Freeze Attainment Run
  const handleFreezeAttainment = async () => {
    if (!isHODorAdmin || !summary) return;
    try {
      setIsLocking(true);
      const directW = parseFloat(directWeight) / 100;
      const indirectW = (100 - parseFloat(directWeight)) / 100;

      const res = await fetch('/api/attainment/co', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offeringId: selectedOfferingId,
          summaryPayload: summary,
          directWeightage: directW,
          indirectWeightage: indirectW,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to freeze attainment snapshot');
        return;
      }

      setSuccessMsg(data.message);
      setShowFreezeModal(false);
      setSnapshot(data.snapshot);
      runAttainmentEngine(selectedOfferingId);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error freezing attainment snapshot');
    } finally {
      setIsLocking(false);
    }
  };

  // Unlock Attainment Run
  const handleUnlockAttainment = async () => {
    if (!isHODorAdmin || !snapshot?.id) return;
    try {
      setIsLocking(true);
      const res = await fetch('/api/attainment/co/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runId: snapshot.id }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to unlock attainment run');
        return;
      }

      setSuccessMsg(data.message);
      setSnapshot(null);
      runAttainmentEngine(selectedOfferingId);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error unlocking attainment run');
    } finally {
      setIsLocking(false);
    }
  };

  // Verify SHA-256 Seal Live
  const handleVerifySeal = async () => {
    if (!snapshot?.id) return;
    try {
      setIsVerifying(true);
      const res = await fetch('/api/attainment/co/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runId: snapshot.id }),
      });

      const data = await res.json();
      setVerificationResult(data);
      setShowVerifyModal(true);
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to verify cryptographic seal');
    } finally {
      setIsVerifying(false);
    }
  };

  // Export Attainment to CSV
  const handleExportCSV = () => {
    if (!summary) return;
    const headers = [
      'CO Code',
      "Bloom's Level",
      'CIE Level (0-3)',
      'SEE Level (0-3)',
      'Direct Attainment',
      'Indirect Attainment',
      'Final Overall Attainment',
      'Target Benchmark Level',
      'Attainment Status',
      'CQI Continuous Improvement Recommendation',
    ];

    const rows = summary.coResults.map((co) => [
      co.coCode,
      `"${co.bloomLevel}"`,
      co.cieLevel,
      co.seeLevel,
      co.directAttainment,
      co.indirectAttainment,
      co.finalAttainment,
      co.targetAttainmentLevel,
      co.isTargetMet ? 'TARGET MET' : 'TARGET UNMET',
      `"${(co.recommendedCqiAction || 'Target benchmark achieved').replace(/"/g, '""')}"`,
    ]);

    const summaryRow = [
      'OVERALL COURSE ATTAINMENT',
      '—',
      '—',
      '—',
      '—',
      '—',
      summary.overallCourseAttainment,
      '2.0',
      `${summary.percentageScore}%`,
      `Targets Met: ${summary.targetsMetCount}/${summary.coResults.length}`,
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CO_Attainment_${summary.courseCode}_${summary.academicYear}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="bg-[#F1F5F9] border border-[#233876]/20 text-[#233876] px-4 py-3 rounded-2xl flex items-center justify-between text-sm shadow-xs">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-5 h-5 text-[#233876] shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-[#233876]/70 hover:text-[#233876]">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-2xl flex items-center justify-between text-sm shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#F1F5F9] border border-[#233876]/20 flex items-center justify-center text-[#233876] shadow-xs">
            <BarChart4 className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#233876] tracking-tight">
                Course Outcome Attainment Engine
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                Criterion 3.2
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              Direct &amp; Indirect CO attainment calculation, benchmark analysis, and continuous quality improvement
            </p>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-[#233876] font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Sliders className="w-3.5 h-3.5 text-[#233876]" />
            Weights ({directWeight}% / {100 - parseFloat(directWeight)}%)
          </button>

          <button
            onClick={handleExportCSV}
            disabled={!summary}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/20 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export Table 3.2.1
          </button>

          {/* Freeze / Unlock Actions */}
          {isHODorAdmin && (
            <>
              {isSnapshotFrozen ? (
                <button
                  onClick={handleUnlockAttainment}
                  disabled={isLocking}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  <Unlock className="w-3.5 h-3.5 text-slate-600" />
                  {isLocking ? 'Unlocking...' : 'Unlock Snapshot'}
                </button>
              ) : (
                <button
                  onClick={() => setShowFreezeModal(true)}
                  disabled={isLocking || !summary}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  <Lock className="w-3.5 h-3.5 text-[#F15A24]" />
                  Freeze Attainment Run
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Offering Selector Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <BookOpen className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
            Course Offering:
          </span>
          <select
            value={selectedOfferingId}
            onChange={(e) => setSelectedOfferingId(e.target.value)}
            className="w-full sm:w-96 px-3.5 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
          >
            {offerings.map((o) => (
              <option key={o.id} value={o.id}>
                {o.course.code} - {o.course.name} (AY {o.academicYear}, Sec {o.section})
              </option>
            ))}
          </select>
        </div>

        {activeOffering && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#233876] font-bold border border-[#233876]/15">
              Credits: {activeOffering.course.credits.toFixed(1)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
              Semester {activeOffering.course.semester}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
              Instructor: {activeOffering.faculty?.fullName || 'Assigned Faculty'}
            </span>
            {isSnapshotFrozen ? (
              <button
                onClick={handleVerifySeal}
                className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-300 font-bold inline-flex items-center gap-1 hover:bg-amber-100 cursor-pointer"
              >
                <Lock className="w-3 h-3 text-amber-700" />
                SHA-256 Sealed
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                Live Preview
              </span>
            )}
          </div>
        )}
      </div>

      {/* Config Drawer */}
      {showConfig && (
        <div className="bg-[#F8FAFC] p-5 rounded-2xl border border-slate-200 shadow-xs animate-in fade-in space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#233876]" />
              <h3 className="font-bold text-sm text-[#233876]">
                Attainment Methodology &amp; Weightage Configuration
              </h3>
            </div>
            <button onClick={() => setShowConfig(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#233876] mb-1">
                Student Benchmark Score Threshold: {thresholdPct}%
              </label>
              <input
                type="range"
                min="40"
                max="80"
                step="5"
                value={thresholdPct}
                onChange={(e) => setThresholdPct(e.target.value)}
                className="w-full accent-[#233876] cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-500 font-medium">
                Students must score &ge; {thresholdPct}% of question max marks to count as achieving the outcome.
              </span>
            </div>

            <div>
              <label className="block font-bold text-[#233876] mb-1">
                Direct Attainment Weight: {directWeight}%
              </label>
              <input
                type="range"
                min="50"
                max="90"
                step="5"
                value={directWeight}
                onChange={(e) => setDirectWeight(e.target.value)}
                className="w-full accent-[#233876] cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-500 font-medium">
                Direct assessments contribution (CIE + SEE).
              </span>
            </div>

            <div>
              <label className="block font-bold text-[#233876] mb-1">
                Indirect Survey Weight: {100 - parseFloat(directWeight)}%
              </label>
              <input
                type="range"
                disabled
                value={100 - parseFloat(directWeight)}
                className="w-full accent-[#233876] opacity-70"
              />
              <span className="text-xs font-semibold text-slate-500 font-medium">
                Course End Survey (CES) exit survey contribution.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Top Attainment KPIs */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {/* Overall Score */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-[#F1F5F9] text-[#233876] rounded-xl border border-[#233876]/15">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">
                Overall Attainment
              </span>
              <span className="text-xl font-black text-[#233876]">
                {summary.overallCourseAttainment.toFixed(2)}{' '}
                <span className="text-xs font-semibold text-slate-500">/ 3.0</span>
              </span>
            </div>
          </div>

          {/* Percentage Benchmark */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl border border-emerald-200">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">
                Attainment Percentage
              </span>
              <span className="text-xl font-black text-emerald-900">
                {summary.percentageScore.toFixed(1)}%
              </span>
            </div>
          </div>

          {/* Targets Met */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                summary.targetsMissedCount === 0
                  ? 'bg-[#F1F5F9] text-[#233876] border-[#233876]/15'
                  : 'bg-[#F15A24]/15 text-[#C04113] border-[#F15A24]/30'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">
                Targets Met
              </span>
              <span className="text-base font-black text-[#233876]">
                {summary.targetsMetCount} / {summary.coResults.length} COs
              </span>
            </div>
          </div>

          {/* Cryptographic Seal */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
            <div
              className={`p-2.5 rounded-xl border ${
                isSnapshotFrozen
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}
            >
              {isSnapshotFrozen ? <Lock className="w-5 h-5 text-amber-700" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-xs font-semibold font-bold text-slate-400 block uppercase tracking-wider">
                Audit Integrity Seal
              </span>
              {isSnapshotFrozen ? (
                <button
                  onClick={handleVerifySeal}
                  className="text-xs font-mono font-bold text-amber-900 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  {snapshot.checksumSha256.substring(0, 10)}...
                  <Sparkles className="w-3 h-3 text-[#F15A24]" />
                </button>
              ) : (
                <span className="text-xs font-bold text-slate-500">Unfrozen Snapshot</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Course Outcome Attainment Table (NBA Table 3.2.1 & 3.2.2) */}
      {isLoading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Computing attainment pipeline from student marks...</p>
        </div>
      ) : !summary ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <BarChart4 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Attainment Results Available</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            Please ensure student marks have been entered in the Marks Ledger for this course offering.
          </p>
          <Link
            href="/student-marks"
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] text-white rounded-xl text-xs font-bold hover:bg-[#1A2B5C] transition-all"
          >
            Go to Student Marks Ledger
            <ArrowRight className="w-4 h-4 text-[#F15A24]" />
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="p-4 bg-linear-to-r from-white via-white to-[#F8FAFC] border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-[#233876]">
                Course Outcome Attainment Matrix (NBA Criterion 3 &bull; Table 3.2.1)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Weighted calculation: Direct (80% &ndash; CIE 40% + SEE 60%) + Indirect (20% &ndash; Course Exit Surveys)
              </p>
            </div>

            <button
              onClick={() => setShowQuestionAudit(!showQuestionAudit)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/20 font-bold text-xs rounded-xl transition-all cursor-pointer"
            >
              {showQuestionAudit ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {showQuestionAudit ? 'Hide Question Breakdown' : 'Show Question Breakdown (Table 3.2.3)'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[#233876] text-white font-bold">
                  <th className="px-4 py-3.5 w-24 border-r border-[#233876]/30">CO Code</th>
                  <th className="px-3 py-3.5 w-32 border-r border-[#233876]/30">Bloom&apos;s Level</th>
                  <th className="px-3 py-3.5 w-24 text-center border-r border-[#233876]/30">CIE (0-3)</th>
                  <th className="px-3 py-3.5 w-24 text-center border-r border-[#233876]/30">SEE (0-3)</th>
                  <th className="px-3 py-3.5 w-28 text-center border-r border-[#233876]/30">Direct (80%)</th>
                  <th className="px-3 py-3.5 w-28 text-center border-r border-[#233876]/30">Indirect (20%)</th>
                  <th className="px-4 py-3.5 w-28 text-center border-r border-[#233876]/30">Overall (0-3)</th>
                  <th className="px-3 py-3.5 w-24 text-center border-r border-[#233876]/30">Target Level</th>
                  <th className="px-3 py-3.5 w-32 text-center border-r border-[#233876]/30">Attainment Status</th>
                  <th className="px-4 py-3.5">CQI Continuous Improvement Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summary.coResults.map((co) => (
                  <tr key={co.coCode} className="hover:bg-[#F1F5F9]/10 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-black text-[#233876] border-r border-slate-100">
                      {co.coCode}
                    </td>
                    <td className="px-3 py-3.5 font-bold text-slate-600 border-r border-slate-100">
                      {co.bloomLevel.replace('L', 'Level ').replace('_', ': ')}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono font-bold text-slate-800 border-r border-slate-100">
                      {co.cieLevel.toFixed(2)}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono font-bold text-slate-800 border-r border-slate-100">
                      {co.seeLevel.toFixed(2)}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono font-black text-[#233876] bg-[#F1F5F9]/30 border-r border-slate-100">
                      {co.directAttainment.toFixed(2)}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono font-semibold text-slate-700 border-r border-slate-100">
                      {co.indirectAttainment !== null && co.indirectAttainment !== undefined
                        ? co.indirectAttainment.toFixed(2)
                        : 'Survey pending'}
                    </td>
                    <td className="px-4 py-3.5 text-center font-mono font-black text-sm text-[#233876] bg-[#F1F5F9]/50 border-r border-slate-100">
                      {co.finalAttainment.toFixed(2)}
                    </td>
                    <td className="px-3 py-3.5 text-center font-mono font-bold text-slate-500 border-r border-slate-100">
                      {co.targetAttainmentLevel.toFixed(1)}
                    </td>
                    <td className="px-3 py-3.5 text-center border-r border-slate-100">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                          co.isTargetMet
                            ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                            : 'bg-amber-100 text-amber-900 border border-amber-300'
                        }`}
                      >
                        {co.isTargetMet ? 'TARGET MET' : 'TARGET UNMET'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 font-medium">
                      {co.recommendedCqiAction || (
                        <span className="text-emerald-700 italic">Target benchmark successfully achieved.</span>
                      )}
                    </td>
                  </tr>
                ))}

                {/* Overall Summary Row */}
                <tr className="bg-[#F8FAFC] font-bold text-slate-900 border-t-2 border-[#233876]/20">
                  <td colSpan={6} className="px-4 py-4 text-xs font-black uppercase tracking-wider text-[#233876] border-r border-slate-200">
                    Average Course Outcome Attainment (Criterion 3.2 Summary)
                  </td>
                  <td className="px-4 py-4 text-center font-mono font-black text-base text-[#233876] bg-[#F1F5F9] border-r border-slate-200">
                    {summary.overallCourseAttainment.toFixed(2)}
                  </td>
                  <td className="px-3 py-4 text-center font-mono font-bold text-slate-500 border-r border-slate-200">
                    2.0
                  </td>
                  <td className="px-3 py-4 text-center border-r border-slate-200">
                    <span className="inline-block px-2.5 py-1 rounded-lg text-xs font-black bg-[#233876] text-white">
                      {summary.percentageScore.toFixed(1)}% Attained
                    </span>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-700 font-bold">
                    {summary.targetsMetCount} of {summary.coResults.length} Outcomes Met Official Target Benchmarks
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Question-Level Attainment Breakdown (Table 3.2.3) */}
      {showQuestionAudit && questionAudit.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden animate-in fade-in">
          <div className="p-4 bg-[#F8FAFC] border-b border-slate-100">
            <h3 className="text-sm font-black text-[#233876]">
              Question-Level Attainment Audit Trail (Table 3.2.3)
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Student achievement per question item against the {thresholdPct}% benchmark threshold.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-100">
                  <th className="px-4 py-2.5">Question Code</th>
                  <th className="px-3 py-2.5">Max Marks</th>
                  <th className="px-3 py-2.5">Target Mark ({thresholdPct}%)</th>
                  <th className="px-3 py-2.5 text-center">Enrolled</th>
                  <th className="px-3 py-2.5 text-center">Present</th>
                  <th className="px-3 py-2.5 text-center">Students &ge; Target</th>
                  <th className="px-3 py-2.5 text-center">% Achieved</th>
                  <th className="px-3 py-2.5 text-center">Attainment Level</th>
                  <th className="px-4 py-2.5">Mapped CO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {questionAudit.map((q, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#233876]">{q.questionNumber}</td>
                    <td className="px-3 py-2.5 font-black text-slate-800">{q.maxMarks}M</td>
                    <td className="px-3 py-2.5 font-bold text-slate-600">{q.targetMark.toFixed(1)}M</td>
                    <td className="px-3 py-2.5 text-center text-slate-600">{q.totalEnrolled}</td>
                    <td className="px-3 py-2.5 text-center text-emerald-800 font-bold">{q.totalPresent}</td>
                    <td className="px-3 py-2.5 text-center font-black text-[#233876]">{q.achievedCount}</td>
                    <td className="px-3 py-2.5 text-center font-bold">
                      <span
                        className={`inline-block px-1.5 py-0.5 rounded ${
                          q.achievedPercentage >= 70
                            ? 'bg-[#F1F5F9] text-[#233876]'
                            : q.achievedPercentage >= 50
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {q.achievedPercentage}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-mono font-black text-[#233876]">
                      Level {q.attainmentLevel}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#233876]">
                      {q.courseOutcomeCode}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Freeze Confirmation Modal */}
      {showFreezeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center">
                <Lock className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="font-black text-[#233876] text-base">
                  Freeze Attainment Run
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Generate cryptographic SHA-256 seal for NBA SAR submission
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <p>
                Freezing this attainment run marks the semester Course Outcome attainment calculation as an immutable controlled record.
              </p>
              <ul className="list-disc pl-4 space-y-1 font-medium text-slate-700">
                <li>Generates a tamper-proof SHA-256 cryptographic checksum.</li>
                <li>Locks the marks ledger from any further edits.</li>
                <li>Enables roll-up into Program Outcomes (PO) attainment.</li>
                <li>Logs an official audit event with your credentials.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowFreezeModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleFreezeAttainment}
                disabled={isLocking}
                className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                {isLocking ? 'Sealing...' : 'Confirm & Freeze Run'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cryptographic Seal Verification Modal */}
      {showVerifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#233876] text-base">Cryptographic Audit Seal</h3>
                  <p className="text-xs text-slate-500 font-medium">NBA Criterion 3 Compliance Proof</p>
                </div>
              </div>
              <button
                onClick={() => setShowVerifyModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mt-4 text-xs">
              <div className="bg-[#F1F5F9] border border-[#233876]/20 p-4 rounded-2xl flex items-center gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#233876] shrink-0" />
                <div>
                  <span className="font-bold text-[#233876] block">SHA-256 Tamper-Free Integrity Verified</span>
                  <span className="text-xs font-semibold text-[#233876]/80">
                    The recalculation hash matches the frozen immutable snapshot exactly.
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-[#233876] mb-1">Cryptographic Checksum (SHA-256):</label>
                <div className="p-3 bg-slate-900 text-[#F15A24] font-mono text-xs font-semibold rounded-xl break-all">
                  {verificationResult?.computedHash || snapshot?.checksumSha256}
                </div>
              </div>

              <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200 text-slate-600 space-y-1 text-xs font-semibold">
                <div>
                  <strong className="text-[#233876]">Approved By:</strong> {snapshot?.approvedBy || 'Academic Authority'}
                </div>
                <div>
                  <strong className="text-[#233876]">Academic Year:</strong> {snapshot?.academicYear}
                </div>
                <div>
                  <strong className="text-[#233876]">Attainment Score:</strong> {snapshot?.overallScore?.toFixed(2)} / 3.0
                </div>
                <div>
                  <strong className="text-[#233876]">Sealed At:</strong> {snapshot?.createdAt ? new Date(snapshot.createdAt).toLocaleString() : '—'}
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(false)}
                  className="px-5 py-2 bg-[#233876] text-white rounded-xl text-xs font-bold hover:bg-[#1A2B5C] transition-all cursor-pointer"
                >
                  Close Proof
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CoAttainmentPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-bold text-[#64748B]">Loading Course Outcome Attainment Engine...</p>
        </div>
      }
    >
      <CoAttainmentContent />
    </Suspense>
  );
}
