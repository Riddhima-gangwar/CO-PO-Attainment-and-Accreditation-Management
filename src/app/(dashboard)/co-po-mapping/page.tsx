'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  PieChart,
  Save,
  CheckCircle2,
  AlertCircle,
  X,
  FileText,
  Info,
  ShieldCheck,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  ArrowRight,
  Lock,
  Unlock,
  Layers,
  BookOpen,
  Download,
  Filter,
  Check,
  Award,
} from 'lucide-react';
import Link from 'next/link';

interface CourseOption {
  id: string;
  code: string;
  name: string;
  semester: number;
  credits: number;
  type: string;
  program: {
    id: string;
    code: string;
    name: string;
  };
}

interface CourseOutcomeItem {
  id: string;
  code: string;
  description: string;
  bloomLevel: string;
  targetPercentage: number;
  status: string;
}

interface OutcomeDefinition {
  id: string;
  code: string;
  title: string;
  description?: string;
  targetScore?: number;
}

interface MappingRecord {
  level: number;
  justification?: string;
}

interface ProgramCourseRow {
  id: string;
  code: string;
  name: string;
  semester: number;
  credits: number;
  type: string;
  regulationCode: string;
  coCount: number;
  mappedPoCount: number;
  mappedPsoCount: number;
  hasMappings: boolean;
  poAverages: Record<string, number | null>;
  psoAverages: Record<string, number | null>;
}

function CoPoMappingContent() {
  const searchParams = useSearchParams();
  const initialCourseId = searchParams.get('courseId');

  // User & Role State
  const [userRole, setUserRole] = useState<string>('FACULTY');
  const [userName, setUserName] = useState<string>('');

  // Active View Tab: 'course-matrix' | 'program-matrix' | 'reference'
  const [activeTab, setActiveTab] = useState<'course-matrix' | 'program-matrix' | 'reference'>('course-matrix');

  // Course Matrix State
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || '');
  const [courseOutcomes, setCourseOutcomes] = useState<CourseOutcomeItem[]>([]);
  const [programOutcomes, setProgramOutcomes] = useState<OutcomeDefinition[]>([]);
  const [programSpecificOutcomes, setProgramSpecificOutcomes] = useState<OutcomeDefinition[]>([]);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [lockInfo, setLockInfo] = useState<{ isLocked: boolean; lockedBy: string | null; lockedAt: string | null; reason: string | null } | null>(null);

  // Cell States: matrix[coId][poId] = { level: 0..3, justification: '' }
  const [copoGrid, setCopoGrid] = useState<Record<string, Record<string, MappingRecord>>>({});
  const [copsoGrid, setCopsoGrid] = useState<Record<string, Record<string, MappingRecord>>>({});

  // Loading & Action States
  const [isLoading, setIsLoading] = useState(true);
  const [isMatrixLoading, setIsMatrixLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocking, setIsLocking] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Justification Modal
  const [activeJustification, setActiveJustification] = useState<{
    co: CourseOutcomeItem;
    targetOutcome: OutcomeDefinition;
    type: 'PO' | 'PSO';
    level: number;
    text: string;
  } | null>(null);

  // Lock Confirmation Modal
  const [showLockModal, setShowLockModal] = useState<boolean>(false);
  const [lockReason, setLockReason] = useState<string>('');

  // Program Matrix State
  const [programMatrixData, setProgramMatrixData] = useState<{
    program: { id: string; code: string; name: string };
    programOutcomes: OutcomeDefinition[];
    programSpecificOutcomes: OutcomeDefinition[];
    courses: ProgramCourseRow[];
    programPoAverages: Record<string, { avg: number | null; contributingCourses: number }>;
    programPsoAverages: Record<string, { avg: number | null; contributingCourses: number }>;
    summary: { totalCourses: number; mappedCourses: number; completenessPercentage: number };
  } | null>(null);
  const [isProgramMatrixLoading, setIsProgramMatrixLoading] = useState(false);
  const [programSemesterFilter, setProgramSemesterFilter] = useState<string>('ALL');

  useEffect(() => {
    fetchSession();
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourseId) {
      loadMatrixData(selectedCourseId);
    }
  }, [selectedCourseId]);

  const activeCourse = courses.find((c) => c.id === selectedCourseId);

  useEffect(() => {
    if (activeTab === 'program-matrix' && activeCourse?.program?.id) {
      loadProgramMatrix(activeCourse.program.id, programSemesterFilter);
    }
  }, [activeTab, activeCourse?.program?.id, programSemesterFilter]);

  const fetchSession = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          setUserRole(data.user.role || 'FACULTY');
          setUserName(data.user.fullName || '');
        }
      }
    } catch {
      // fallback default
    }
  };

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/courses');
      const data = await res.json();
      if (res.ok && data.courses?.length > 0) {
        setCourses(data.courses);
        if (!selectedCourseId) {
          setSelectedCourseId(data.courses[0].id);
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load courses from institutional catalog');
    } finally {
      setIsLoading(false);
    }
  };

  const loadMatrixData = async (courseId: string) => {
    try {
      setIsMatrixLoading(true);
      setHasUnsavedChanges(false);
      const res = await fetch(`/api/mappings?courseId=${courseId}`);
      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to load mapping matrix');
        return;
      }

      setCourseOutcomes(data.courseOutcomes || []);
      setProgramOutcomes(data.programOutcomes || []);
      setProgramSpecificOutcomes(data.programSpecificOutcomes || []);
      setIsLocked(data.isLocked || false);
      setLockInfo(data.lockInfo || null);

      // Build CO-PO grid lookup
      const newCopo: Record<string, Record<string, MappingRecord>> = {};
      data.courseOutcomes.forEach((co: CourseOutcomeItem) => {
        newCopo[co.id] = {};
        data.programOutcomes.forEach((po: OutcomeDefinition) => {
          newCopo[co.id][po.id] = { level: 0, justification: '' };
        });
      });

      data.copoMappings.forEach((m: any) => {
        if (newCopo[m.courseOutcomeId] && newCopo[m.courseOutcomeId][m.programOutcomeId]) {
          newCopo[m.courseOutcomeId][m.programOutcomeId] = {
            level: m.correlationLevel,
            justification: m.justification || '',
          };
        }
      });
      setCopoGrid(newCopo);

      // Build CO-PSO grid lookup
      const newCopso: Record<string, Record<string, MappingRecord>> = {};
      data.courseOutcomes.forEach((co: CourseOutcomeItem) => {
        newCopso[co.id] = {};
        data.programSpecificOutcomes.forEach((pso: OutcomeDefinition) => {
          newCopso[co.id][pso.id] = { level: 0, justification: '' };
        });
      });

      data.copsoMappings.forEach((m: any) => {
        if (newCopso[m.courseOutcomeId] && newCopso[m.courseOutcomeId][m.programSpecificOutcomeId]) {
          newCopso[m.courseOutcomeId][m.programSpecificOutcomeId] = {
            level: m.correlationLevel,
            justification: m.justification || '',
          };
        }
      });
      setCopsoGrid(newCopso);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error loading mapping matrix');
    } finally {
      setIsMatrixLoading(false);
    }
  };

  const loadProgramMatrix = async (programId: string, semester: string) => {
    try {
      setIsProgramMatrixLoading(true);
      const url = `/api/mappings/program?programId=${programId}${semester !== 'ALL' ? `&semester=${semester}` : ''}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setProgramMatrixData(data);
      } else {
        setErrorMsg(data.error || 'Failed to load Program Articulation Matrix');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error loading Program Articulation Matrix');
    } finally {
      setIsProgramMatrixLoading(false);
    }
  };

  const isReadOnlyRole = userRole === 'AUDITOR' || userRole === 'ACCREDITATION_COORDINATOR';
  const canEditMatrix = !isReadOnlyRole && !isLocked;
  const canLockMatrix = userRole === 'SUPER_ADMIN' || userRole === 'HOD';

  // Cycle level 0 -> 1 -> 2 -> 3 -> 0
  const cycleCopoLevel = (coId: string, poId: string) => {
    if (!canEditMatrix) return;
    setCopoGrid((prev) => {
      const currentLevel = prev[coId]?.[poId]?.level || 0;
      const nextLevel = (currentLevel + 1) % 4;
      setHasUnsavedChanges(true);
      return {
        ...prev,
        [coId]: {
          ...prev[coId],
          [poId]: {
            ...prev[coId][poId],
            level: nextLevel,
          },
        },
      };
    });
  };

  const cycleCopsoLevel = (coId: string, psoId: string) => {
    if (!canEditMatrix) return;
    setCopsoGrid((prev) => {
      const currentLevel = prev[coId]?.[psoId]?.level || 0;
      const nextLevel = (currentLevel + 1) % 4;
      setHasUnsavedChanges(true);
      return {
        ...prev,
        [coId]: {
          ...prev[coId],
          [psoId]: {
            ...prev[coId][psoId],
            level: nextLevel,
          },
        },
      };
    });
  };

  // Direct set level
  const setDirectLevel = (type: 'PO' | 'PSO', coId: string, outcomeId: string, level: number) => {
    if (!canEditMatrix) return;
    setHasUnsavedChanges(true);
    if (type === 'PO') {
      setCopoGrid((prev) => ({
        ...prev,
        [coId]: {
          ...prev[coId],
          [outcomeId]: {
            ...prev[coId]?.[outcomeId],
            level,
          },
        },
      }));
    } else {
      setCopsoGrid((prev) => ({
        ...prev,
        [coId]: {
          ...prev[coId],
          [outcomeId]: {
            ...prev[coId]?.[outcomeId],
            level,
          },
        },
      }));
    }
  };

  // Save full matrix
  const handleSaveMatrix = async () => {
    if (!canEditMatrix) return;
    try {
      setIsSaving(true);

      const copoPayload: any[] = [];
      Object.keys(copoGrid).forEach((coId) => {
        Object.keys(copoGrid[coId]).forEach((poId) => {
          const item = copoGrid[coId][poId];
          copoPayload.push({
            courseOutcomeId: coId,
            programOutcomeId: poId,
            correlationLevel: item.level,
            justification: item.justification,
          });
        });
      });

      const copsoPayload: any[] = [];
      Object.keys(copsoGrid).forEach((coId) => {
        Object.keys(copsoGrid[coId]).forEach((psoId) => {
          const item = copsoGrid[coId][psoId];
          copsoPayload.push({
            courseOutcomeId: coId,
            programSpecificOutcomeId: psoId,
            correlationLevel: item.level,
            justification: item.justification,
          });
        });
      });

      const res = await fetch('/api/mappings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: selectedCourseId,
          copo: copoPayload,
          copso: copsoPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to save mappings');
        return;
      }

      setSuccessMsg('CO-PO and CO-PSO Articulation Matrix saved successfully!');
      setHasUnsavedChanges(false);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error while saving matrix');
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Lock / Unlock
  const handleToggleLock = async (action: 'LOCK' | 'UNLOCK') => {
    if (!canLockMatrix) return;
    try {
      setIsLocking(true);
      const res = await fetch('/api/mappings/lock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: selectedCourseId,
          action,
          reason: lockReason || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Failed to ${action.toLowerCase()} matrix`);
        return;
      }

      setIsLocked(data.isLocked);
      setShowLockModal(false);
      setLockReason('');
      setSuccessMsg(data.message);
      loadMatrixData(selectedCourseId);
      setTimeout(() => setSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error during matrix lock update');
    } finally {
      setIsLocking(false);
    }
  };

  // Calculate Averages dynamically for bottom row
  const poAverages = useMemo(() => {
    const avgs: Record<string, { avg: string; count: number; sum: number }> = {};
    programOutcomes.forEach((po) => {
      let sum = 0;
      let count = 0;
      courseOutcomes.forEach((co) => {
        const lvl = copoGrid[co.id]?.[po.id]?.level || 0;
        if (lvl > 0) {
          sum += lvl;
          count += 1;
        }
      });
      avgs[po.id] = {
        avg: count > 0 ? (sum / count).toFixed(2) : '-',
        count,
        sum,
      };
    });
    return avgs;
  }, [programOutcomes, courseOutcomes, copoGrid]);

  const psoAverages = useMemo(() => {
    const avgs: Record<string, { avg: string; count: number; sum: number }> = {};
    programSpecificOutcomes.forEach((pso) => {
      let sum = 0;
      let count = 0;
      courseOutcomes.forEach((co) => {
        const lvl = copsoGrid[co.id]?.[pso.id]?.level || 0;
        if (lvl > 0) {
          sum += lvl;
          count += 1;
        }
      });
      avgs[pso.id] = {
        avg: count > 0 ? (sum / count).toFixed(2) : '-',
        count,
        sum,
      };
    });
    return avgs;
  }, [programSpecificOutcomes, courseOutcomes, copsoGrid]);

  // Accreditation Quality Auditing
  const auditInsights = useMemo(() => {
    const unmappedCOs: string[] = [];
    let highCorrelationWithoutJustification = 0;
    let totalMappedCells = 0;
    const totalCells = courseOutcomes.length * (programOutcomes.length + programSpecificOutcomes.length);

    courseOutcomes.forEach((co) => {
      let coTotalMappings = 0;
      programOutcomes.forEach((po) => {
        const cell = copoGrid[co.id]?.[po.id];
        if (cell && cell.level > 0) {
          coTotalMappings += 1;
          totalMappedCells += 1;
          if (cell.level === 3 && (!cell.justification || cell.justification.trim().length === 0)) {
            highCorrelationWithoutJustification += 1;
          }
        }
      });
      programSpecificOutcomes.forEach((pso) => {
        const cell = copsoGrid[co.id]?.[pso.id];
        if (cell && cell.level > 0) {
          coTotalMappings += 1;
          totalMappedCells += 1;
          if (cell.level === 3 && (!cell.justification || cell.justification.trim().length === 0)) {
            highCorrelationWithoutJustification += 1;
          }
        }
      });

      if (coTotalMappings === 0) {
        unmappedCOs.push(co.code);
      }
    });

    const density = totalCells > 0 ? Math.round((totalMappedCells / totalCells) * 100) : 0;

    return {
      unmappedCOs,
      highCorrelationWithoutJustification,
      totalMappedCells,
      totalCells,
      density,
    };
  }, [courseOutcomes, programOutcomes, programSpecificOutcomes, copoGrid, copsoGrid]);

  // Export Program Articulation Matrix to CSV
  const exportProgramMatrixCSV = () => {
    if (!programMatrixData) return;
    const { program, programOutcomes: pos, programSpecificOutcomes: psos, courses: crs, programPoAverages: ppo, programPsoAverages: ppso } = programMatrixData;

    const headers = ['Course Code', 'Course Title', 'Semester', 'Credits', ...pos.map((p) => p.code), ...psos.map((p) => p.code)];
    const rows = crs.map((c) => [
      c.code,
      `"${c.name.replace(/"/g, '""')}"`,
      c.semester,
      c.credits,
      ...pos.map((p) => (c.poAverages[p.id] !== null ? c.poAverages[p.id] : '-')),
      ...psos.map((p) => (c.psoAverages[p.id] !== null ? c.psoAverages[p.id] : '-')),
    ]);

    const summaryRow = [
      'AVERAGE',
      'Program Level Correlation Average',
      '—',
      '—',
      ...pos.map((p) => (ppo[p.id]?.avg !== null ? ppo[p.id].avg : '-')),
      ...psos.map((p) => (ppso[p.id]?.avg !== null ? ppso[p.id].avg : '-')),
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(',')), summaryRow.join(',')].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Program_Articulation_Matrix_${program.code}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // FutureSelector Color Palette helper for heatmap cells
  const getCellBadgeClass = (level: number) => {
    switch (level) {
      case 3:
        return 'bg-[#233876] text-white font-black shadow-xs hover:bg-[#1A2B5C] border border-[#233876] relative';
      case 2:
        return 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-300 hover:bg-emerald-200';
      case 1:
        return 'bg-[#F1F5F9] text-[#233876] font-semibold border border-[#233876]/20 hover:bg-[#d8ece2]';
      default:
        return 'bg-[#F8FAFC] text-slate-400 hover:bg-slate-100 border border-slate-200/60';
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="bg-[#F1F5F9] border border-[#233876]/20 text-[#233876] px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-xs animate-in fade-in">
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
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center justify-between text-sm shadow-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-red-700 hover:text-red-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Read-Only Notice for Auditor & Accreditation Coordinator */}
      {isReadOnlyRole && (
        <div className="bg-purple-50/80 border border-purple-200/80 text-purple-900 px-4 py-2.5 rounded-xl flex items-center gap-2 text-xs font-medium">
          <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
          <span>
            <strong>Read-Only Inspection Mode:</strong> You are signed in as an {userRole.replace('_', ' ')}. Matrix correlation editing and formal locks are restricted to course faculty and HOD.
          </span>
        </div>
      )}

      {/* Header with FutureSelector Theme */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F1F5F9] border border-[#233876]/20 flex items-center justify-center text-[#233876] shadow-xs">
            <PieChart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-[#233876] tracking-tight">
                Outcome Correlation Engine
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                NBA Criterion 3
              </span>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              Lovely Professional University &bull; CO-PO &amp; CO-PSO Articulation Matrices
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isLocked && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-50 text-amber-900 border border-amber-300">
              <Lock className="w-3.5 h-3.5 text-amber-700" />
              Matrix Formally Locked
            </span>
          )}

          {hasUnsavedChanges && !isLocked && (
            <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-[#F15A24]/20 text-[#C04113] border border-[#F15A24]/40 animate-pulse">
              ● Unsaved Changes
            </span>
          )}

          {/* Save Button (For Faculty & HOD) */}
          {canEditMatrix && (
            <button
              onClick={handleSaveMatrix}
              disabled={isSaving || !selectedCourseId || courseOutcomes.length === 0}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-[#F15A24]" />
              {isSaving ? 'Saving Matrix...' : 'Save Articulation Matrix'}
            </button>
          )}

          {/* Lock / Unlock Authority Button (For HOD & Super Admin) */}
          {canLockMatrix && (
            <>
              {isLocked ? (
                <button
                  onClick={() => handleToggleLock('UNLOCK')}
                  disabled={isLocking}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
                  title="Unlock this matrix for curriculum revision"
                >
                  <Unlock className="w-3.5 h-3.5 text-slate-600" />
                  {isLocking ? 'Unlocking...' : 'Unlock for Revision'}
                </button>
              ) : (
                <button
                  onClick={() => setShowLockModal(true)}
                  disabled={isLocking || courseOutcomes.length === 0}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/25 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
                  title="Formally approve and lock this course matrix for NBA accreditation"
                >
                  <Lock className="w-3.5 h-3.5 text-[#233876]" />
                  Approve &amp; Lock Matrix
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Navigation Tabs: FutureSelector Pill Switcher */}
      <div className="flex border-b border-slate-200 gap-2">
        <button
          onClick={() => setActiveTab('course-matrix')}
          className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'course-matrix'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <PieChart className="w-4 h-4" />
          Course Articulation Matrix (Table 3.1.1)
        </button>

        <button
          onClick={() => setActiveTab('program-matrix')}
          className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'program-matrix'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Layers className="w-4 h-4" />
          Program Articulation Matrix (Table 3.1.2)
        </button>

        <button
          onClick={() => setActiveTab('reference')}
          className={`pb-3 px-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all cursor-pointer ${
            activeTab === 'reference'
              ? 'border-[#233876] text-[#233876]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          PO &amp; PSO Competency Guide
        </button>
      </div>

      {/* TAB 1: COURSE ARTICULATION MATRIX (TABLE 3.1.1) */}
      {activeTab === 'course-matrix' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Course Selector & Context Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            <div className="flex items-center gap-3 w-full md:w-auto">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                Course:
              </span>
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full md:w-96 px-3.5 py-2 text-sm font-semibold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} - {c.name} (Sem {c.semester})
                  </option>
                ))}
              </select>
            </div>

            {activeCourse && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-[#F1F5F9] text-[#233876] font-bold border border-[#233876]/15">
                  Program: {activeCourse.program.code}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                  Credits: {activeCourse.credits.toFixed(1)}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                  Semester {activeCourse.semester}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-[#233876]/10 text-[#233876] font-bold">
                  {courseOutcomes.length} COs
                </span>
                {isLocked ? (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-bold border border-amber-300">
                    🔒 Locked
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold">
                    ✏️ Editable
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Audit Insights Metrics Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Density */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
              <div className="p-2.5 bg-[#F1F5F9] text-[#233876] rounded-xl border border-[#233876]/15">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">Matrix Coverage</span>
                <span className="text-lg font-black text-[#233876]">
                  {auditInsights.density}% <span className="text-xs font-semibold text-slate-500">({auditInsights.totalMappedCells}/{auditInsights.totalCells} cells)</span>
                </span>
              </div>
            </div>

            {/* Unmapped COs */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl border ${
                  auditInsights.unmappedCOs.length === 0
                    ? 'bg-[#F1F5F9] text-[#233876] border-[#233876]/15'
                    : 'bg-red-50 text-red-600 border-red-200'
                }`}
              >
                {auditInsights.unmappedCOs.length === 0 ? (
                  <ShieldCheck className="w-5 h-5" />
                ) : (
                  <AlertTriangle className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">Unmapped Outcomes</span>
                <span
                  className={`text-sm font-black ${
                    auditInsights.unmappedCOs.length === 0 ? 'text-[#233876]' : 'text-red-700'
                  }`}
                >
                  {auditInsights.unmappedCOs.length === 0
                    ? 'All COs Mapped to POs'
                    : `Missing: ${auditInsights.unmappedCOs.join(', ')}`}
                </span>
              </div>
            </div>

            {/* Level 3 Justifications */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center gap-3">
              <div
                className={`p-2.5 rounded-xl border ${
                  auditInsights.highCorrelationWithoutJustification === 0
                    ? 'bg-[#F1F5F9] text-[#233876] border-[#233876]/15'
                    : 'bg-[#F15A24]/15 text-[#C04113] border-[#F15A24]/30'
                }`}
              >
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 block uppercase tracking-wider">NBA Level 3 Justifications</span>
                <span
                  className={`text-sm font-black ${
                    auditInsights.highCorrelationWithoutJustification === 0
                      ? 'text-[#233876]'
                      : 'text-amber-800'
                  }`}
                >
                  {auditInsights.highCorrelationWithoutJustification === 0
                    ? 'All Substantial Links Justified'
                    : `${auditInsights.highCorrelationWithoutJustification} Need Statements`}
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Legend Bar */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-4 flex-wrap">
              <span className="font-bold text-[#233876]">Correlation Scale:</span>
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-md flex items-center justify-center font-bold text-slate-400 bg-[#F8FAFC] border border-slate-200">
                  —
                </span>
                <span className="text-slate-600 font-medium">0: None</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-md flex items-center justify-center font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  1
                </span>
                <span className="text-slate-600 font-medium">1: Low / Slight</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-md flex items-center justify-center font-bold bg-emerald-100 text-emerald-950 border border-emerald-300">
                  2
                </span>
                <span className="text-slate-600 font-medium">2: Medium / Moderate</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-6 h-6 rounded-md flex items-center justify-center font-black bg-[#233876] text-white relative">
                  3
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-[#F15A24] rounded-full" />
                </span>
                <span className="text-slate-600 font-medium">3: High / Substantial (NBA Justification Required)</span>
              </div>
            </div>

            <div className="text-slate-500 text-xs font-semibold font-medium">
              💡 Click cell to cycle <strong>0 → 1 → 2 → 3</strong>. Click <Info className="w-3 h-3 inline mx-0.5 text-slate-400" /> to attach NBA justification statement.
            </div>
          </div>

          {/* Articulation Matrix Table */}
          {isMatrixLoading ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Loading articulation matrix from database...</p>
            </div>
          ) : courseOutcomes.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
              <PieChart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Course Outcomes Defined</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
                You must define Course Outcomes (COs) for this subject before building the NBA Articulation Matrix.
              </p>
              <Link
                href={`/course-outcomes?courseId=${selectedCourseId}`}
                className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] text-white rounded-xl text-sm font-bold hover:bg-[#1A2B5C] transition-all"
              >
                Create Course Outcomes First
                <ArrowRight className="w-4 h-4 text-[#F15A24]" />
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse">
                  <thead>
                    <tr className="bg-[#233876] text-white text-xs font-bold">
                      <th className="px-4 py-3.5 text-left w-28 sticky left-0 bg-[#233876] z-10 border-r border-[#233876]/30">
                        Course Outcome
                      </th>
                      <th className="px-3 py-3.5 w-24 text-left border-r border-[#233876]/30">
                        Bloom&apos;s
                      </th>
                      {programOutcomes.map((po) => (
                        <th
                          key={po.id}
                          className="px-2 py-3.5 w-12 hover:bg-[#1A2B5C] cursor-pointer transition-colors border-r border-[#233876]/30"
                          title={`${po.code}: ${po.title}`}
                        >
                          <span className="block font-mono font-bold text-slate-100">{po.code}</span>
                        </th>
                      ))}
                      {programSpecificOutcomes.map((pso) => (
                        <th
                          key={pso.id}
                          className="px-2 py-3.5 w-12 bg-[#121E42] hover:bg-[#121E42] cursor-pointer transition-colors border-r border-[#233876]/30"
                          title={`${pso.code}: ${pso.title}`}
                        >
                          <span className="block font-mono font-bold text-[#F15A24]">{pso.code}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {courseOutcomes.map((co) => (
                      <tr key={co.id} className="hover:bg-[#F1F5F9]/20 transition-colors">
                        {/* CO Code and Tooltip */}
                        <td className="px-4 py-3 text-left font-mono font-bold text-[#233876] sticky left-0 bg-white z-10 border-r border-slate-100">
                          <div className="group relative">
                            <span className="cursor-help underline decoration-dotted decoration-slate-300">
                              {co.code}
                            </span>
                            <div className="hidden group-hover:block absolute left-full top-0 ml-2 w-72 p-3 bg-[#233876] text-white text-xs font-semibold rounded-xl shadow-xl z-30 font-sans font-normal leading-relaxed">
                              <span className="font-bold text-[#F15A24] block mb-1">{co.code} Outcome:</span>
                              {co.description}
                            </div>
                          </div>
                        </td>

                        {/* Bloom's Level */}
                        <td className="px-3 py-3 text-left text-xs font-semibold font-bold text-slate-600 whitespace-nowrap border-r border-slate-100">
                          {co.bloomLevel.replace('L', 'Level ').replace('_', ': ')}
                        </td>

                        {/* PO1 to PO12 Interactive Cells */}
                        {programOutcomes.map((po) => {
                          const cell = copoGrid[co.id]?.[po.id] || { level: 0, justification: '' };
                          const hasJust = Boolean(cell.justification && cell.justification.trim().length > 0);
                          const isHighWithoutJust = cell.level === 3 && !hasJust;

                          return (
                            <td key={po.id} className="p-1 border border-slate-100/80">
                              <div className="relative group flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => cycleCopoLevel(co.id, po.id)}
                                  disabled={!canEditMatrix}
                                  className={`w-9 h-9 rounded-xl text-xs transition-all flex items-center justify-center select-none ${
                                    canEditMatrix ? 'cursor-pointer' : 'cursor-default'
                                  } ${getCellBadgeClass(cell.level)}`}
                                  title={`${co.code} → ${po.code}: Level ${cell.level}`}
                                >
                                  {cell.level > 0 ? cell.level : '—'}
                                  {cell.level === 3 && (
                                    <span
                                      className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                                        hasJust ? 'bg-[#F15A24]' : 'bg-red-400 animate-pulse'
                                      }`}
                                      title={hasJust ? 'Justification attached' : 'Justification missing!'}
                                    />
                                  )}
                                </button>

                                {/* Justification trigger button */}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveJustification({
                                      co,
                                      targetOutcome: po,
                                      type: 'PO',
                                      level: cell.level,
                                      text: cell.justification || '',
                                    })
                                  }
                                  className={`absolute -top-1 -right-1 p-0.5 rounded-full ${
                                    hasJust
                                      ? 'bg-[#233876] text-white opacity-100'
                                      : 'bg-slate-200 text-slate-600 opacity-0 group-hover:opacity-100'
                                  } transition-opacity shadow-xs cursor-pointer`}
                                  title={hasJust ? `Justification: ${cell.justification}` : 'Add Justification'}
                                >
                                  <Info className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </td>
                          );
                        })}

                        {/* PSO1, PSO2 Cells */}
                        {programSpecificOutcomes.map((pso) => {
                          const cell = copsoGrid[co.id]?.[pso.id] || { level: 0, justification: '' };
                          const hasJust = Boolean(cell.justification && cell.justification.trim().length > 0);

                          return (
                            <td key={pso.id} className="p-1 border border-slate-100/80 bg-[#F1F5F9]/10">
                              <div className="relative group flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => cycleCopsoLevel(co.id, pso.id)}
                                  disabled={!canEditMatrix}
                                  className={`w-9 h-9 rounded-xl text-xs transition-all flex items-center justify-center select-none ${
                                    canEditMatrix ? 'cursor-pointer' : 'cursor-default'
                                  } ${getCellBadgeClass(cell.level)}`}
                                  title={`${co.code} → ${pso.code}: Level ${cell.level}`}
                                >
                                  {cell.level > 0 ? cell.level : '—'}
                                  {cell.level === 3 && (
                                    <span
                                      className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                                        hasJust ? 'bg-[#F15A24]' : 'bg-red-400 animate-pulse'
                                      }`}
                                    />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveJustification({
                                      co,
                                      targetOutcome: pso,
                                      type: 'PSO',
                                      level: cell.level,
                                      text: cell.justification || '',
                                    })
                                  }
                                  className={`absolute -top-1 -right-1 p-0.5 rounded-full ${
                                    hasJust
                                      ? 'bg-[#233876] text-[#F15A24] opacity-100'
                                      : 'bg-slate-200 text-slate-600 opacity-0 group-hover:opacity-100'
                                  } transition-opacity shadow-xs cursor-pointer`}
                                  title={hasJust ? `Justification: ${cell.justification}` : 'Add Justification'}
                                >
                                  <Info className="w-2.5 h-2.5" />
                                </button>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* BOTTOM SUMMARY ROW: NBA Articulation Matrix Average */}
                    <tr className="bg-[#F8FAFC] font-bold text-slate-900 border-t-2 border-[#233876]/20">
                      <td className="px-4 py-3.5 text-left sticky left-0 bg-[#F8FAFC] z-10 text-xs font-black uppercase tracking-wider text-[#233876] border-r border-slate-200">
                        Course Articulation Avg
                      </td>
                      <td className="px-3 py-3.5 text-left text-xs font-semibold text-slate-500 font-semibold border-r border-slate-200">
                        (Σ L / Count)
                      </td>

                      {programOutcomes.map((po) => {
                        const avgData = poAverages[po.id];
                        const numVal = parseFloat(avgData?.avg || '0');
                        return (
                          <td key={po.id} className="px-1 py-3 text-center border-r border-slate-200">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded-lg text-xs font-mono font-black ${
                                avgData.avg === '-'
                                  ? 'text-slate-400'
                                  : numVal >= 2.5
                                  ? 'text-[#233876] bg-[#F1F5F9] border border-[#233876]/20'
                                  : numVal >= 1.5
                                  ? 'text-emerald-900 bg-emerald-100'
                                  : 'text-amber-900 bg-amber-100'
                              }`}
                            >
                              {avgData.avg}
                            </span>
                          </td>
                        );
                      })}

                      {programSpecificOutcomes.map((pso) => {
                        const avgData = psoAverages[pso.id];
                        const numVal = parseFloat(avgData?.avg || '0');
                        return (
                          <td key={pso.id} className="px-1 py-3 text-center bg-[#F1F5F9]/20 border-r border-slate-200">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded-lg text-xs font-mono font-black ${
                                avgData.avg === '-'
                                  ? 'text-slate-400'
                                  : numVal >= 2.5
                                  ? 'text-[#233876] bg-[#F1F5F9] border border-[#233876]/30'
                                  : 'text-[#233876] bg-slate-100'
                              }`}
                            >
                              {avgData.avg}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PROGRAM ARTICULATION MATRIX (TABLE 3.1.2) */}
      {activeTab === 'program-matrix' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Program Overview & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-[#233876]">
                Program Articulation Matrix (NBA Criterion 3 &bull; Table 3.1.2)
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Comprehensive rollup of course contribution averages across all courses in{' '}
                <strong className="text-[#233876]">{activeCourse?.program?.name || 'Program'}</strong>.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {/* Semester Filter */}
              <div className="flex items-center gap-2">
                <Filter className="w-3.5 h-3.5 text-slate-400" />
                <select
                  value={programSemesterFilter}
                  onChange={(e) => setProgramSemesterFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-xl bg-[#F8FAFC] text-[#233876] focus:outline-none"
                >
                  <option value="ALL">All Semesters (1 - 8)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s.toString()}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>

              {/* CSV Export Button */}
              <button
                onClick={exportProgramMatrixCSV}
                disabled={!programMatrixData || programMatrixData.courses.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/20 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                Export Table 3.1.2 (CSV)
              </button>
            </div>
          </div>

          {/* Program Matrix Table */}
          {isProgramMatrixLoading ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
              <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-500">Calculating program-level articulation rollup...</p>
            </div>
          ) : !programMatrixData || programMatrixData.courses.length === 0 ? (
            <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
              <Layers className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-800">No Program Courses Found</h3>
              <p className="text-sm text-slate-500 mt-1 font-medium">
                No active courses available under this program or semester selection.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse">
                  <thead>
                    <tr className="bg-[#233876] text-white text-xs font-bold">
                      <th className="px-3 py-3.5 text-left w-20 sticky left-0 bg-[#233876] z-10 border-r border-[#233876]/30">
                        Code
                      </th>
                      <th className="px-4 py-3.5 text-left w-64 border-r border-[#233876]/30">
                        Course Name
                      </th>
                      <th className="px-2 py-3.5 w-12 border-r border-[#233876]/30">
                        Sem
                      </th>
                      <th className="px-2 py-3.5 w-12 border-r border-[#233876]/30">
                        Cr
                      </th>
                      {programMatrixData.programOutcomes.map((po) => (
                        <th
                          key={po.id}
                          className="px-2 py-3.5 w-12 hover:bg-[#1A2B5C] border-r border-[#233876]/30"
                          title={`${po.code}: ${po.title}`}
                        >
                          <span className="block font-mono font-bold text-slate-100">{po.code}</span>
                        </th>
                      ))}
                      {programMatrixData.programSpecificOutcomes.map((pso) => (
                        <th
                          key={pso.id}
                          className="px-2 py-3.5 w-12 bg-[#121E42] hover:bg-[#121E42] border-r border-[#233876]/30"
                          title={`${pso.code}: ${pso.title}`}
                        >
                          <span className="block font-mono font-bold text-[#F15A24]">{pso.code}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {programMatrixData.courses.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F1F5F9]/20 transition-colors">
                        <td className="px-3 py-3 text-left font-mono font-black text-[#233876] sticky left-0 bg-white z-10 border-r border-slate-100">
                          <button
                            onClick={() => {
                              setSelectedCourseId(c.id);
                              setActiveTab('course-matrix');
                            }}
                            className="text-[#233876] hover:underline cursor-pointer"
                            title="Click to view course articulation matrix"
                          >
                            {c.code}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-left font-semibold text-slate-800 border-r border-slate-100 truncate max-w-xs">
                          {c.name}
                        </td>
                        <td className="px-2 py-3 font-semibold text-slate-600 border-r border-slate-100">
                          {c.semester}
                        </td>
                        <td className="px-2 py-3 font-semibold text-slate-600 border-r border-slate-100">
                          {c.credits.toFixed(1)}
                        </td>

                        {/* PO Averages for Course */}
                        {programMatrixData.programOutcomes.map((po) => {
                          const val = c.poAverages[po.id];
                          return (
                            <td key={po.id} className="p-1 border border-slate-100/80">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-xs font-mono font-bold ${
                                  val === null
                                    ? 'text-slate-300'
                                    : val >= 2.5
                                    ? 'text-[#233876] bg-[#F1F5F9] font-black'
                                    : val >= 1.5
                                    ? 'text-emerald-900 bg-emerald-50'
                                    : 'text-amber-900 bg-amber-50'
                                }`}
                              >
                                {val !== null ? val.toFixed(2) : '—'}
                              </span>
                            </td>
                          );
                        })}

                        {/* PSO Averages for Course */}
                        {programMatrixData.programSpecificOutcomes.map((pso) => {
                          const val = c.psoAverages[pso.id];
                          return (
                            <td key={pso.id} className="p-1 border border-slate-100/80 bg-[#F1F5F9]/10">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-xs font-mono font-bold ${
                                  val === null
                                    ? 'text-slate-300'
                                    : val >= 2.5
                                    ? 'text-[#233876] bg-[#F1F5F9] font-black'
                                    : 'text-[#233876] bg-slate-100'
                                }`}
                              >
                                {val !== null ? val.toFixed(2) : '—'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* PROGRAM TOTAL AVERAGE ROW */}
                    <tr className="bg-[#F8FAFC] font-bold text-slate-900 border-t-2 border-[#233876]/20">
                      <td
                        colSpan={4}
                        className="px-4 py-3.5 text-left sticky left-0 bg-[#F8FAFC] z-10 text-xs font-black uppercase tracking-wider text-[#233876] border-r border-slate-200"
                      >
                        Program Level Articulation Average (Table 3.1.2)
                      </td>

                      {programMatrixData.programOutcomes.map((po) => {
                        const ppo = programMatrixData.programPoAverages[po.id];
                        return (
                          <td key={po.id} className="px-1 py-3 text-center border-r border-slate-200">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded-lg text-xs font-mono font-black ${
                                ppo?.avg === null
                                  ? 'text-slate-400'
                                  : ppo.avg >= 2.5
                                  ? 'text-[#233876] bg-[#F1F5F9] border border-[#233876]/20'
                                  : 'text-emerald-900 bg-emerald-100'
                              }`}
                            >
                              {ppo?.avg !== null ? ppo.avg.toFixed(2) : '—'}
                            </span>
                          </td>
                        );
                      })}

                      {programMatrixData.programSpecificOutcomes.map((pso) => {
                        const ppso = programMatrixData.programPsoAverages[pso.id];
                        return (
                          <td key={pso.id} className="px-1 py-3 text-center bg-[#F1F5F9]/20 border-r border-slate-200">
                            <span
                              className={`inline-block px-1.5 py-0.5 rounded-lg text-xs font-mono font-black ${
                                ppso?.avg === null
                                  ? 'text-slate-400'
                                  : ppso.avg >= 2.5
                                  ? 'text-[#233876] bg-[#F1F5F9] border border-[#233876]/30'
                                  : 'text-[#233876] bg-slate-100'
                              }`}
                            >
                              {ppso?.avg !== null ? ppso.avg.toFixed(2) : '—'}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PO & PSO COMPETENCY GUIDE */}
      {activeTab === 'reference' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-black text-[#233876]">
                National Board of Accreditation (NBA) Graduate Attributes &amp; Outcomes
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Official Program Outcomes (PO1 &ndash; PO12) and Program Specific Outcomes (PSOs) applicable for Lovely Professional University.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/program-outcomes"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F1F5F9] hover:bg-[#d8ece2] text-[#233876] border border-[#233876]/20 font-bold text-xs rounded-xl shadow-xs transition-all"
              >
                PO Target Settings
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/program-specific-outcomes"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-xs rounded-xl shadow-xs transition-all"
              >
                Manage PSOs
                <ArrowRight className="w-3.5 h-3.5 text-[#F15A24]" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {programOutcomes.map((po) => (
              <div
                key={po.id}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-[#233876]/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono font-black text-sm px-2.5 py-0.5 rounded-lg bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                      {po.code}
                    </span>
                    <span className="text-xs font-semibold font-bold text-slate-400">
                      Target: {po.targetScore ? po.targetScore.toFixed(1) : '2.0'} / 3.0
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-[#233876] mb-1.5">{po.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">{po.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* PSOs Section */}
          <div className="mt-8">
            <h3 className="text-base font-black text-[#233876] mb-3">
              Program Specific Outcomes (PSOs)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {programSpecificOutcomes.map((pso) => (
                <div
                  key={pso.id}
                  className="bg-white p-4 rounded-2xl border border-[#233876]/20 shadow-xs bg-linear-to-br from-white to-[#F1F5F9]/30"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono font-black text-sm px-2.5 py-0.5 rounded-lg bg-[#233876] text-[#F15A24]">
                      {pso.code}
                    </span>
                    <span className="text-xs font-semibold font-bold text-slate-500">
                      Target: {pso.targetScore ? pso.targetScore.toFixed(1) : '2.0'} / 3.0
                    </span>
                  </div>
                  <h4 className="font-bold text-sm text-[#233876] mb-1">{pso.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">{pso.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Justification Modal */}
      {activeJustification && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#233876] text-base">
                    NBA Audit Justification: {activeJustification.co.code} &rarr; {activeJustification.targetOutcome.code}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500">
                    Correlation Strength: Level {activeJustification.level} {activeJustification.level === 3 ? '(Substantial)' : activeJustification.level === 2 ? '(Moderate)' : activeJustification.level === 1 ? '(Slight)' : '(None)'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveJustification(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 mt-4">
              {/* Context Summary */}
              <div className="bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/80 text-xs space-y-2">
                <div>
                  <span className="font-bold text-[#233876]">{activeJustification.co.code} Statement:</span>
                  <p className="text-slate-600 mt-0.5 italic">{activeJustification.co.description}</p>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="font-bold text-[#233876]">
                    {activeJustification.targetOutcome.code} &ndash; {activeJustification.targetOutcome.title}:
                  </span>
                  <p className="text-slate-600 mt-0.5">{activeJustification.targetOutcome.description}</p>
                </div>
              </div>

              {/* Justification Textarea */}
              <div>
                <label className="block text-xs font-bold text-[#233876] mb-1">
                  Accreditation Rationale / Justification Statement:
                </label>
                <textarea
                  rows={4}
                  value={activeJustification.text}
                  onChange={(e) =>
                    setActiveJustification({
                      ...activeJustification,
                      text: e.target.value,
                    })
                  }
                  placeholder="Explain why this CO maps to this outcome with this strength (e.g., Direct hands-on problem solving using dynamic programming algorithms)..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 resize-none font-medium"
                />
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setActiveJustification(null)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const coId = activeJustification.co.id;
                    const targetId = activeJustification.targetOutcome.id;
                    const text = activeJustification.text;

                    if (activeJustification.type === 'PO') {
                      setCopoGrid((prev) => ({
                        ...prev,
                        [coId]: {
                          ...prev[coId],
                          [targetId]: {
                            ...prev[coId][targetId],
                            justification: text,
                          },
                        },
                      }));
                    } else {
                      setCopsoGrid((prev) => ({
                        ...prev,
                        [coId]: {
                          ...prev[coId],
                          [targetId]: {
                            ...prev[coId][targetId],
                            justification: text,
                          },
                        },
                      }));
                    }

                    setHasUnsavedChanges(true);
                    setActiveJustification(null);
                  }}
                  className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  Save Justification
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Lock Confirmation Modal for HOD & Super Admin */}
      {showLockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center justify-center">
                <Lock className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="font-black text-[#233876] text-base">
                  Formally Approve &amp; Lock Matrix
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  {activeCourse?.code} &ndash; {activeCourse?.name}
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              <p>
                Locking this course articulation matrix signifies formal academic approval by the Department/Academic Authority. Once locked:
              </p>
              <ul className="list-disc pl-4 space-y-1 font-medium text-slate-700">
                <li>Faculty cannot modify correlation levels or justification text.</li>
                <li>All Course Outcomes are marked as controlled records.</li>
                <li>This matrix is locked for the active semester attainment calculation.</li>
                <li>An official audit event is logged with your institutional credentials.</li>
              </ul>

              <div className="mt-3">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Approval Notes / Rationale (Optional):
                </label>
                <input
                  type="text"
                  value={lockReason}
                  onChange={(e) => setLockReason(e.target.value)}
                  placeholder="e.g. Approved in Department Academic Committee (DAC) Meeting #4"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-6 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowLockModal(false)}
                className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleToggleLock('LOCK')}
                disabled={isLocking}
                className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
              >
                {isLocking ? 'Locking...' : 'Confirm Formal Lock'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CoPoMappingPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-bold text-[#64748B]">Loading Outcome Articulation Matrix...</p>
        </div>
      }
    >
      <CoPoMappingContent />
    </Suspense>
  );
}
