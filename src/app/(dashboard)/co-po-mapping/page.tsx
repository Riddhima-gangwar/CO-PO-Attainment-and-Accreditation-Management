'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Grid3X3,
  Save,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Target,
  Layers,
  TrendingUp,
  Info,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

interface CourseOption {
  id: string;
  code: string;
  title: string;
  semester: number;
  coCount: number;
}

interface CourseOutcomeItem {
  id: string;
  code: string;
  description: string;
  bloomLevel: string;
}

interface OutcomeTarget {
  id: string;
  code: string;
  title: string;
}

interface ApiMappingItem {
  courseOutcomeId: string;
  targetId: string;
  targetType: 'PO' | 'PSO';
  correlationLevel: 1 | 2 | 3;
}

function formatBloomLevel(level?: string | null): string {
  if (!level) return '—';
  const map: Record<string, string> = {
    L1_REMEMBER: 'Remember (L1)',
    L2_UNDERSTAND: 'Understand (L2)',
    L3_APPLY: 'Apply (L3)',
    L4_ANALYZE: 'Analyze (L4)',
    L5_EVALUATE: 'Evaluate (L5)',
    L6_CREATE: 'Create (L6)',
  };
  return map[level.toUpperCase()] || level;
}

function getBloomRank(level?: string | null): number {
  const map: Record<string, number> = {
    L1_REMEMBER: 1,
    L2_UNDERSTAND: 2,
    L3_APPLY: 3,
    L4_ANALYZE: 4,
    L5_EVALUATE: 5,
    L6_CREATE: 6,
  };
  return map[(level || '').toUpperCase()] || 3;
}

function suggestCorrelationFromBloom(bloomLevel: string, targetCode: string): 0 | 1 | 2 | 3 {
  const rank = getBloomRank(bloomLevel);
  const code = targetCode.toUpperCase();

  if (code === 'PO1') return rank <= 2 ? 3 : 2;
  if (code === 'PO2') return rank >= 4 ? 3 : rank >= 3 ? 2 : 1;
  if (code === 'PO3') return rank >= 5 ? 3 : rank >= 3 ? 2 : 0;
  if (code === 'PO4') return rank >= 4 ? 2 : 0;
  if (code === 'PO5') return rank >= 3 ? 2 : 1;
  if (code === 'PO6' || code === 'PO7' || code === 'PO8') return rank >= 5 ? 2 : rank >= 3 ? 1 : 0;
  if (code === 'PO9' || code === 'PO10') return rank >= 4 ? 2 : 1;
  if (code === 'PO11') return rank >= 5 ? 2 : 0;
  if (code === 'PO12') return rank >= 4 ? 2 : 1;
  if (code === 'PSO1') return rank >= 3 ? 3 : 2;
  if (code === 'PSO2') return rank >= 4 ? 3 : rank >= 2 ? 2 : 1;
  return rank >= 4 ? 2 : 1;
}

function getCellStyle(level: number): string {
  switch (level) {
    case 1:
      return 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100';
    case 2:
      return 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100';
    case 3:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100';
    default:
      return 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 hover:text-slate-600';
  }
}

function CoPoMappingContent() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get('courseId') || '';

  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId);
  const [outcomes, setOutcomes] = useState<CourseOutcomeItem[]>([]);
  const [programOutcomes, setProgramOutcomes] = useState<OutcomeTarget[]>([]);
  const [programSpecificOutcomes, setProgramSpecificOutcomes] = useState<OutcomeTarget[]>([]);

  // grid[coId][targetId] = 0 | 1 | 2 | 3
  const [matrixGrid, setMatrixGrid] = useState<Record<string, Record<string, 0 | 1 | 2 | 3>>>({});
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [userRole, setUserRole] = useState<string>('');
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadMatrix = async (courseId?: string) => {
    try {
      setIsLoading(true);
      const query = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
      const res = await fetch(`/api/co-po-mapping${query}`, { cache: 'no-store' });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || 'Failed to load articulation matrix.');
      }

      const loadedCourses: CourseOption[] = data.courses || [];
      const loadedOutcomes: CourseOutcomeItem[] = data.outcomes || [];
      const loadedPos: OutcomeTarget[] = data.programOutcomes || [];
      const loadedPsos: OutcomeTarget[] = data.programSpecificOutcomes || [];
      const loadedMappings: ApiMappingItem[] = data.mappings || [];

      setCourses(loadedCourses);
      if (data.selectedCourseId) {
        setSelectedCourseId(data.selectedCourseId);
      }
      setOutcomes(loadedOutcomes);
      setProgramOutcomes(loadedPos);
      setProgramSpecificOutcomes(loadedPsos);

      const nextGrid: Record<string, Record<string, 0 | 1 | 2 | 3>> = {};
      for (const co of loadedOutcomes) {
        nextGrid[co.id] = {};
        for (const po of loadedPos) nextGrid[co.id][po.id] = 0;
        for (const pso of loadedPsos) nextGrid[co.id][pso.id] = 0;
      }

      for (const m of loadedMappings) {
        if (nextGrid[m.courseOutcomeId] && m.targetId in nextGrid[m.courseOutcomeId]) {
          nextGrid[m.courseOutcomeId][m.targetId] = m.correlationLevel;
        }
      }

      setMatrixGrid(nextGrid);
      setHasUnsavedChanges(false);
    } catch (err: any) {
      showToast('error', err?.message || 'Error loading CO-PO matrix');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user?.role) setUserRole(d.user.role);
      })
      .catch(() => {});
    loadMatrix(initialCourseId || undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCourseChange = (nextId: string) => {
    setSelectedCourseId(nextId);
    loadMatrix(nextId);
  };

  const isHodReadOnly = userRole === 'HOD';

  const handleCycleCell = (coId: string, targetId: string) => {
    if (isHodReadOnly) return;
    setMatrixGrid((prev) => {
      const current = prev[coId]?.[targetId] ?? 0;
      const next = ((current + 1) % 4) as 0 | 1 | 2 | 3;
      return {
        ...prev,
        [coId]: {
          ...prev[coId],
          [targetId]: next,
        },
      };
    });
    setHasUnsavedChanges(true);
  };

  const handleAutoFillFromBloom = () => {
    if (outcomes.length === 0) return;
    const suggestedGrid: Record<string, Record<string, 0 | 1 | 2 | 3>> = {};
    for (const co of outcomes) {
      suggestedGrid[co.id] = {};
      for (const po of programOutcomes) {
        suggestedGrid[co.id][po.id] = suggestCorrelationFromBloom(co.bloomLevel, po.code);
      }
      for (const pso of programSpecificOutcomes) {
        suggestedGrid[co.id][pso.id] = suggestCorrelationFromBloom(co.bloomLevel, pso.code);
      }
    }
    setMatrixGrid(suggestedGrid);
    setHasUnsavedChanges(true);
    showToast('success', 'Suggested weights filled from CO Bloom levels. Review and save.');
  };

  const handleSaveMatrix = async () => {
    if (!selectedCourseId || outcomes.length === 0) return;
    setIsSaving(true);
    try {
      const mappings: Array<{
        courseOutcomeId: string;
        targetId: string;
        targetType: 'PO' | 'PSO';
        correlationLevel: 0 | 1 | 2 | 3;
      }> = [];

      for (const co of outcomes) {
        for (const po of programOutcomes) {
          mappings.push({
            courseOutcomeId: co.id,
            targetId: po.id,
            targetType: 'PO',
            correlationLevel: matrixGrid[co.id]?.[po.id] ?? 0,
          });
        }
        for (const pso of programSpecificOutcomes) {
          mappings.push({
            courseOutcomeId: co.id,
            targetId: pso.id,
            targetType: 'PSO',
            correlationLevel: matrixGrid[co.id]?.[pso.id] ?? 0,
          });
        }
      }

      const res = await fetch('/api/co-po-mapping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseId: selectedCourseId, mappings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to save matrix.');

      setHasUnsavedChanges(false);
      showToast('success', 'Articulation matrix saved to Prisma DB.');
    } catch (err: any) {
      showToast('error', err?.message || 'Error saving articulation matrix');
    } finally {
      setIsSaving(false);
    }
  };

  const allTargets = useMemo(
    () => [
      ...programOutcomes.map((p) => ({ ...p, targetType: 'PO' as const })),
      ...programSpecificOutcomes.map((p) => ({ ...p, targetType: 'PSO' as const })),
    ],
    [programOutcomes, programSpecificOutcomes]
  );

  // Live KPI & Row/Column Average computations
  const stats = useMemo(() => {
    const rowAvgs: Record<string, string> = {};
    const colAvgs: Record<string, string> = {};

    let totalNonZeroSum = 0;
    let totalNonZeroCount = 0;

    for (const co of outcomes) {
      let rowSum = 0;
      let rowCount = 0;
      for (const t of allTargets) {
        const val = matrixGrid[co.id]?.[t.id] ?? 0;
        if (val > 0) {
          rowSum += val;
          rowCount += 1;
          totalNonZeroSum += val;
          totalNonZeroCount += 1;
        }
      }
      rowAvgs[co.id] = rowCount > 0 ? (rowSum / rowCount).toFixed(2) : '—';
    }

    let coveredPoCount = 0;
    for (const po of programOutcomes) {
      let sum = 0;
      let count = 0;
      for (const co of outcomes) {
        const val = matrixGrid[co.id]?.[po.id] ?? 0;
        if (val > 0) {
          sum += val;
          count += 1;
        }
      }
      if (count > 0) coveredPoCount += 1;
      colAvgs[po.id] = count > 0 ? (sum / count).toFixed(2) : '—';
    }

    let coveredPsoCount = 0;
    for (const pso of programSpecificOutcomes) {
      let sum = 0;
      let count = 0;
      for (const co of outcomes) {
        const val = matrixGrid[co.id]?.[pso.id] ?? 0;
        if (val > 0) {
          sum += val;
          count += 1;
        }
      }
      if (count > 0) coveredPsoCount += 1;
      colAvgs[pso.id] = count > 0 ? (sum / count).toFixed(2) : '—';
    }

    const avgStrength =
      totalNonZeroCount > 0 ? (totalNonZeroSum / totalNonZeroCount).toFixed(2) : '0.00';

    return {
      rowAvgs,
      colAvgs,
      coveredPoCount,
      coveredPsoCount,
      avgStrength,
    };
  }, [outcomes, programOutcomes, programSpecificOutcomes, allTargets, matrixGrid]);

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || null;

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border animate-in fade-in slide-in-from-bottom-2 duration-150 ${
            toast.type === 'success'
              ? 'bg-[#1E293B] text-white border-slate-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 1. Command Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#233876]/10 text-[#233876] flex items-center justify-center shrink-0">
              <Grid3X3 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                CO–PO &amp; CO–PSO Articulation Matrix
              </h1>
              <div className="text-xs font-medium text-slate-500 mt-0.5">
                {activeCourse
                  ? `${activeCourse.code} — ${activeCourse.title} (Sem ${activeCourse.semester})`
                  : 'Select a department course to configure NBA articulation weights'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {userRole === 'HOD' && (
              <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-black">
                HOD Review &amp; Approval Mode
              </span>
            )}
            <select
              value={selectedCourseId}
              onChange={(e) => handleCourseChange(e.target.value)}
              disabled={isLoading || courses.length === 0}
              className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#233876]/20 min-w-[240px] cursor-pointer"
            >
              {courses.length === 0 ? (
                <option value="">No active courses</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title} (Sem {c.semester} • {c.coCount} COs)
                  </option>
                ))
              )}
            </select>

            {!isHodReadOnly && (
              <>
                <button
                  type="button"
                  onClick={handleAutoFillFromBloom}
                  disabled={isLoading || outcomes.length === 0}
                  className="px-3.5 py-2 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#F15A24] border border-orange-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-Fill from Bloom Levels</span>
                </button>

                <button
                  type="button"
                  onClick={handleSaveMatrix}
                  disabled={isLoading || isSaving || outcomes.length === 0}
                  className="px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>{isSaving ? 'Saving...' : 'Save Articulation Matrix'}</span>
                  {hasUnsavedChanges && !isSaving && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black">
                      Unsaved
                    </span>
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* 1-Line Plain-English Guide Strip */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-slate-700">
          <Info className="w-4 h-4 text-[#233876] shrink-0" />
          <span>
            Click any cell to cycle correlation strength: 1 (Low), 2 (Medium), 3 (High), or — (None). Save to update NBA SAR Criterion 3 rollups.
          </span>
        </div>
      </div>

      {/* 2. 4 Vital KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border-t-4 border-t-[#233876] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Active Course COs
            </span>
            <span className="p-2 rounded-xl bg-blue-50 text-[#233876]">
              <BookOpen className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">{outcomes.length}</div>
          <div className="text-xs font-medium text-slate-500 mt-1">Bloom-leveled outcomes</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              POs Covered
            </span>
            <span className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Target className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-emerald-700 mt-2">
            {stats.coveredPoCount}{' '}
            <span className="text-base font-bold text-slate-500">/ {programOutcomes.length || 12}</span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Program Outcomes mapped</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-[#F15A24] border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              PSOs Covered
            </span>
            <span className="p-2 rounded-xl bg-orange-50 text-[#F15A24]">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats.coveredPsoCount}{' '}
            <span className="text-base font-bold text-slate-500">
              / {programSpecificOutcomes.length || 2}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Program Specific Outcomes</div>
        </div>

        <div className="bg-white rounded-2xl border-t-4 border-t-sky-500 border-x border-b border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
              Avg Correlation Strength
            </span>
            <span className="p-2 rounded-xl bg-sky-50 text-sky-700">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="text-3xl font-black text-slate-900 mt-2">
            {stats.avgStrength} <span className="text-base font-bold text-slate-500">/ 3.00</span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1">Mean non-zero alignment</div>
        </div>
      </div>

      {/* 3. Interactive Visual Matrix Grid */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {/* Legend Bar */}
        <div className="px-6 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-slate-500 mr-1">Correlation Legend:</span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
              — None
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 border border-sky-200">
              1 Low
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
              2 Medium
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
              3 High
            </span>
          </div>

          {hasUnsavedChanges && (
            <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              Unsaved changes — click Save Articulation Matrix
            </span>
          )}
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-14 bg-slate-100 rounded-xl" />
            ))}
          </div>
        ) : outcomes.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <BookOpen className="w-9 h-9 text-slate-400 mx-auto" />
            <div className="text-sm font-black text-slate-900">
              No Course Outcomes defined for {activeCourse?.code || 'this course'}
            </div>
            <div className="text-xs font-medium text-slate-500">
              Generate CO1–CO5 on the Courses page before mapping POs and PSOs.
            </div>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#233876] hover:bg-[#1a2b5c] text-white text-xs font-bold transition mt-2"
            >
              <span>Go to Courses</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="sticky left-0 z-10 bg-slate-50 px-5 py-3.5 min-w-[230px] border-r border-slate-200">
                    Course Outcome
                  </th>
                  {programOutcomes.map((po) => (
                    <th
                      key={po.id}
                      title={`${po.code}: ${po.title}`}
                      className="px-2 py-3.5 text-center min-w-[58px] cursor-help"
                    >
                      <div className="text-slate-800 font-black">{po.code}</div>
                    </th>
                  ))}
                  {programSpecificOutcomes.map((pso) => (
                    <th
                      key={pso.id}
                      title={`${pso.code}: ${pso.title}`}
                      className="px-2 py-3.5 text-center min-w-[60px] bg-orange-50/40 cursor-help"
                    >
                      <div className="text-[#F15A24] font-black">{pso.code}</div>
                    </th>
                  ))}
                  <th className="px-4 py-3.5 text-right min-w-[84px] border-l border-slate-200">
                    Row Avg
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {outcomes.map((co) => (
                  <tr key={co.id} className="hover:bg-slate-50/50 transition">
                    <td
                      title={co.description}
                      className="sticky left-0 z-10 bg-white px-5 py-3.5 border-r border-slate-200"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#233876] text-white text-xs font-black">
                          {co.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold whitespace-nowrap">
                          {formatBloomLevel(co.bloomLevel)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-medium truncate max-w-[200px] mt-1">
                        {co.description}
                      </div>
                    </td>

                    {allTargets.map((target) => {
                      const level = matrixGrid[co.id]?.[target.id] ?? 0;
                      const isPso = target.targetType === 'PSO';
                      return (
                        <td
                          key={target.id}
                          className={`p-1.5 text-center ${isPso ? 'bg-orange-50/20' : ''}`}
                        >
                          <button
                            type="button"
                            disabled={isHodReadOnly}
                            onClick={() => handleCycleCell(co.id, target.id)}
                            title={
                              isHodReadOnly
                                ? `${co.code} → ${target.code} (${target.title}): Read-Only`
                                : `${co.code} → ${target.code} (${target.title}): Click to cycle`
                            }
                            className={`w-11 h-10 rounded-xl border text-xs font-black transition inline-flex items-center justify-center ${
                              isHodReadOnly ? 'cursor-default ' : 'cursor-pointer '
                            }${getCellStyle(level)}`}
                          >
                            {level === 0 ? '—' : level}
                          </button>
                        </td>
                      );
                    })}

                    <td className="px-4 py-3.5 text-right border-l border-slate-200">
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-slate-100 text-slate-900 text-xs font-black font-mono">
                        {stats.rowAvgs[co.id]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

              <tfoot>
                <tr className="bg-slate-50/90 border-t-2 border-slate-200">
                  <td className="sticky left-0 z-10 bg-slate-50 px-5 py-3.5 text-xs font-black text-slate-800 uppercase tracking-wider border-r border-slate-200">
                    Column Average
                  </td>
                  {allTargets.map((target) => {
                    const avg = stats.colAvgs[target.id];
                    const isPso = target.targetType === 'PSO';
                    return (
                      <td
                        key={target.id}
                        className={`px-1.5 py-3.5 text-center ${isPso ? 'bg-orange-50/40' : ''}`}
                      >
                        <span
                          className={`inline-block px-2 py-1 rounded-lg text-[11px] font-black font-mono ${
                            avg === '—'
                              ? 'text-slate-400'
                              : Number(avg) >= 2.5
                                ? 'bg-emerald-100 text-emerald-800'
                                : Number(avg) >= 1.5
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {avg}
                        </span>
                      </td>
                    );
                  })}
                  <td className="px-4 py-3.5 text-right border-l border-slate-200">
                    <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-[#233876] text-white text-xs font-black font-mono">
                      {stats.avgStrength}
                    </span>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default function CoPoMappingPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-xs font-bold text-slate-500">
          Loading CO–PO Articulation Matrix...
        </div>
      }
    >
      <CoPoMappingContent />
    </Suspense>
  );
}
