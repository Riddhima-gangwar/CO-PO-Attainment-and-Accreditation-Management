'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  BarChart4,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  Clock,
  FileText,
  GraduationCap,
  Layers,
  Award,
  TrendingUp,
  Percent,
  UserCheck,
  Target,
  ShieldCheck,
  AlertTriangle,
  Search,
  RefreshCw,
} from 'lucide-react';

interface LiveOffering {
  id: string;
  courseCode: string;
  courseTitle: string;
  section: string;
  facultyName: string;
}

interface LiveStudent {
  studentId: string;
  rollNumber: string;
  fullName: string;
  marks: Record<string, { marksObtained: number | null; isAbsent: boolean }>;
}

interface LiveAssessment {
  id: string;
  code?: string;
  type: string;
  maxMarks: number;
  questions: Array<{ id: string }>;
}

interface LiveSummary {
  enrolledCount: number;
  gradedStudentsCount: number;
  classAveragePercent: number;
  passCount: number;
  atRiskCount: number;
}

interface CoResult {
  coCode: string;
  bloomLevel: string;
  targetBenchmarkPercentage: number;
  targetAttainmentLevel: number;
  cieLevel: number;
  seeLevel: number;
  directAttainment: number;
  indirectAttainment: number | null;
  finalAttainment: number;
  gap: number;
  isTargetMet: boolean;
}

export default function FacultyDashboardPage() {
  const [liveFacultyName, setLiveFacultyName] = useState<string>('');
  const [liveFacultyDept, setLiveFacultyDept] = useState<string>('');
  const [liveOfferings, setLiveOfferings] = useState<LiveOffering[]>([]);
  const [liveSelectedOfferingId, setLiveSelectedOfferingId] = useState<string>('');
  const [liveStudents, setLiveStudents] = useState<LiveStudent[]>([]);
  const [liveAssessments, setLiveAssessments] = useState<LiveAssessment[]>([]);
  const [liveSummary, setLiveSummary] = useState<LiveSummary | null>(null);
  const [coResults, setCoResults] = useState<CoResult[]>([]);
  const [overallCoScore, setOverallCoScore] = useState<number | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadLiveSection = async (offeringId?: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const qs = offeringId ? `?offeringId=${encodeURIComponent(offeringId)}` : '';
      const res = await fetch(`/api/student-marks${qs}`, { cache: 'no-store' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setLoadError(err.error || 'Failed to load section data.');
        return;
      }
      const data = await res.json();
      setLiveOfferings(data.offerings || []);
      const activeId = data.selectedOfferingId || offeringId || '';
      if (activeId) setLiveSelectedOfferingId(activeId);
      setLiveStudents(data.students || []);
      setLiveAssessments(data.assessments || []);
      setLiveSummary(data.summary || null);

      if (activeId) {
        const coRes = await fetch(`/api/attainment/co?offeringId=${encodeURIComponent(activeId)}`, {
          cache: 'no-store',
        });
        if (coRes.ok) {
          const coData = await coRes.json();
          setCoResults(coData.summary?.coResults || []);
          setOverallCoScore(
            typeof coData.summary?.overallCourseAttainment === 'number'
              ? coData.summary.overallCourseAttainment
              : null
          );
        } else {
          setCoResults([]);
          setOverallCoScore(null);
        }
      }
    } catch {
      setLoadError('Network error while loading faculty dashboard.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.fullName) setLiveFacultyName(d.user.fullName);
        if (d?.user?.department?.name) setLiveFacultyDept(d.user.department.name);
      })
      .catch(() => {});
    loadLiveSection();
  }, []);

  const activeOffering = useMemo(
    () => liveOfferings.find((o) => o.id === liveSelectedOfferingId) || liveOfferings[0] || null,
    [liveOfferings, liveSelectedOfferingId]
  );

  // Real per-student totals & grade distribution
  const { studentRows, gradeDistribution } = useMemo(() => {
    const buckets = [
      { label: 'O / A+ (>=85%)', count: 0, color: 'bg-emerald-500' },
      { label: 'A (75–84%)', count: 0, color: 'bg-blue-500' },
      { label: 'B+ (65–74%)', count: 0, color: 'bg-indigo-500' },
      { label: 'B (55–64%)', count: 0, color: 'bg-amber-500' },
      { label: 'Below 55%', count: 0, color: 'bg-rose-500' },
    ];

    const rows = liveStudents.map((st) => {
      let scored = 0;
      let studentMax = 0;
      let hasAny = false;
      liveAssessments.forEach((a) => {
        const hasAssessmentMarks = a.questions.some((q) => st.marks[q.id] !== undefined);
        if (!hasAssessmentMarks) return;
        a.questions.forEach((q) => {
          const m = st.marks[q.id];
          if (m && !m.isAbsent && typeof m.marksObtained === 'number') {
            scored += m.marksObtained;
            hasAny = true;
          }
        });
        studentMax += a.maxMarks || 0;
      });
      const pct = studentMax > 0 && hasAny ? Number(((scored / studentMax) * 100).toFixed(1)) : null;
      if (pct !== null) {
        if (pct >= 85) buckets[0].count += 1;
        else if (pct >= 75) buckets[1].count += 1;
        else if (pct >= 65) buckets[2].count += 1;
        else if (pct >= 55) buckets[3].count += 1;
        else buckets[4].count += 1;
      }
      return {
        studentId: st.studentId,
        rollNumber: st.rollNumber,
        fullName: st.fullName,
        scored,
        totalMax: studentMax,
        pct,
      };
    });

    return { studentRows: rows, gradeDistribution: buckets };
  }, [liveStudents, liveAssessments]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentRows;
    return studentRows.filter(
      (s) => s.fullName.toLowerCase().includes(q) || s.rollNumber.toLowerCase().includes(q)
    );
  }, [studentRows, studentSearch]);

  if (isLoading) {
    return (
      <div className="p-8 max-w-7xl mx-auto space-y-6">
        <div className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-rose-800">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-sm font-bold">{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => loadLiveSection(liveSelectedOfferingId || undefined)}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Faculty Header Card */}
      <div className="bg-gradient-to-r from-[#EA580C] to-orange-600 rounded-2xl p-6 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold uppercase tracking-wider">
            <UserCheck className="w-3.5 h-3.5" /> Faculty Academic Cockpit
          </div>
          <h1 className="text-2xl font-black tracking-tight">
            {liveFacultyName || 'Course Faculty'}
          </h1>
          <p className="text-xs text-orange-100 font-medium">
            {liveFacultyDept || 'Department of Computer Science & Engineering'} •{' '}
            {activeOffering ? `${activeOffering.courseCode} (Sec ${activeOffering.section})` : 'No active section'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {liveOfferings.length > 0 && (
            <select
              value={liveSelectedOfferingId}
              onChange={(e) => loadLiveSection(e.target.value)}
              className="bg-white/15 border border-white/25 text-white text-xs font-bold rounded-xl px-3 py-2 focus:outline-none"
            >
              {liveOfferings.map((o) => (
                <option key={o.id} value={o.id} className="text-slate-900">
                  {o.courseCode} • Sec {o.section}
                </option>
              ))}
            </select>
          )}
          <Link
            href="/student-marks"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#EA580C] text-xs font-black hover:bg-orange-50 transition"
          >
            <span>Enter Marks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {liveOfferings.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">No data yet</div>
          <p className="text-xs text-slate-500">No course offerings are assigned to your account.</p>
        </div>
      ) : (
        <>
          {/* 4 Live KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#EA580C]" /> Enrolled Students
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                {liveSummary ? liveSummary.enrolledCount : liveStudents.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {liveSummary ? `${liveSummary.gradedStudentsCount} graded` : 'Live enrollment'}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 text-blue-600" /> Class Average
              </div>
              <div className="text-2xl font-black text-slate-900 mt-1.5">
                {liveSummary ? `${liveSummary.classAveragePercent}%` : 'No data yet'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {liveAssessments.length} assessments
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-600" /> Overall CO Score
              </div>
              <div className="text-2xl font-black text-emerald-700 mt-1.5">
                {overallCoScore !== null ? `${overallCoScore} / 3.0` : 'No data yet'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Indirect: Survey pending</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" /> At-Risk (&lt;60%)
              </div>
              <div className="text-2xl font-black text-rose-600 mt-1.5">
                {liveSummary ? liveSummary.atRiskCount : 0}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Students below 60%</div>
            </div>
          </div>

          {/* CO Attainment Table + Grade Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <BarChart4 className="w-4 h-4 text-[#EA580C]" />
                  CO Attainment ({activeOffering?.courseCode} • Sec {activeOffering?.section})
                </h2>
                <Link href="/co-attainment" className="text-xs font-bold text-[#EA580C] hover:underline">
                  Full Matrix →
                </Link>
              </div>

              {coResults.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">No data yet</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead>
                      <tr className="border-b border-slate-100 text-[10px] font-black uppercase text-slate-400">
                        <th className="py-2">CO</th>
                        <th className="py-2">Bloom</th>
                        <th className="py-2">Direct</th>
                        <th className="py-2">Indirect</th>
                        <th className="py-2">Final</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {coResults.map((c) => (
                        <tr key={c.coCode}>
                          <td className="py-2.5 font-black text-slate-900">{c.coCode}</td>
                          <td className="py-2.5 text-slate-500">{c.bloomLevel}</td>
                          <td className="py-2.5 font-bold text-slate-800">{c.directAttainment}</td>
                          <td className="py-2.5 text-slate-400">
                            {c.indirectAttainment !== null ? c.indirectAttainment : 'Survey pending'}
                          </td>
                          <td className="py-2.5 font-black text-slate-900">{c.finalAttainment}</td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                c.isTargetMet
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {c.isTargetMet ? 'Target Met' : 'Below Target'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-blue-600" /> Real Grade Distribution
              </h2>
              <div className="space-y-3">
                {gradeDistribution.map((g) => {
                  const pct = liveStudents.length > 0 ? Math.round((g.count / liveStudents.length) * 100) : 0;
                  return (
                    <div key={g.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-bold text-slate-700">{g.label}</span>
                        <span className="font-black text-slate-900">{g.count} students</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className={`h-full rounded-full ${g.color}`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live Student Marks Lookup */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-sm font-black text-slate-900">
                Allotted Section Student Marks ({filteredStudents.length})
              </h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Search roll no or name..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No matching students found.</div>
            ) : (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full text-xs text-left">
                  <thead className="sticky top-0 bg-white">
                    <tr className="border-b border-slate-100 text-[10px] font-black uppercase text-slate-400">
                      <th className="py-2">Roll No</th>
                      <th className="py-2">Student Name</th>
                      <th className="py-2">Total Scored</th>
                      <th className="py-2">Percentage</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredStudents.map((s) => (
                      <tr key={s.studentId}>
                        <td className="py-2 font-bold text-slate-700">{s.rollNumber}</td>
                        <td className="py-2 font-semibold text-slate-900">{s.fullName}</td>
                        <td className="py-2 text-slate-700">
                          {s.scored} / {s.totalMax}
                        </td>
                        <td className="py-2 font-black text-slate-900">
                          {s.pct !== null ? `${s.pct}%` : 'No data yet'}
                        </td>
                        <td className="py-2">
                          {s.pct === null ? (
                            <span className="text-slate-400">Pending</span>
                          ) : s.pct >= 60 ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                              On Track
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 text-[10px] font-bold">
                              At Risk
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
