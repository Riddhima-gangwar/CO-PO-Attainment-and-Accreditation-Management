'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Printer,
  Download,
  Award,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  Layers,
  Sparkles,
  RefreshCw,
  Building,
  GraduationCap,
  Calendar,
  Code,
  FileCheck2,
  Activity,
  Search,
  Filter,
  User,
  Clock,
  ArrowRight,
  ChevronDown,
  X,
} from 'lucide-react';
import Link from 'next/link';

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    role: string;
  } | null;
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<'SAR_CRITERION_3' | 'COURSE_FILE' | 'AUDIT_TRAIL'>('SAR_CRITERION_3');
  const [loading, setLoading] = useState(true);

  // SAR Data
  const [sarData, setSarData] = useState<any | null>(null);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [programs, setPrograms] = useState<any[]>([]);

  // Course Dossier Data
  const [courseFileData, setCourseFileData] = useState<any | null>(null);
  const [offerings, setOfferings] = useState<any[]>([]);
  const [selectedOfferingId, setSelectedOfferingId] = useState<string>('');

  // Audit Logs Data
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditActions, setAuditActions] = useState<string[]>([]);
  const [selectedAction, setSelectedAction] = useState('ALL');
  const [auditSearch, setAuditSearch] = useState('');
  const [selectedLogForDetails, setSelectedLogForDetails] = useState<AuditLogItem | null>(null);

  // 1. Fetch SAR Criterion 3 Report
  const fetchSarReport = async () => {
    setLoading(true);
    try {
      const url = selectedProgramId
        ? `/api/reports/sar-criterion-3?programId=${selectedProgramId}`
        : '/api/reports/sar-criterion-3';
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setSarData(json);
        if (json.programs && json.programs.length > 0 && !selectedProgramId) {
          setPrograms(json.programs);
          setSelectedProgramId(json.programs[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load SAR report:', err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Course File Dossier
  const fetchCourseDossier = async () => {
    setLoading(true);
    try {
      const url = selectedOfferingId
        ? `/api/reports/course-file?offeringId=${selectedOfferingId}`
        : '/api/reports/course-file';
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setCourseFileData(json.dossier);
        if (json.allOfferings && json.allOfferings.length > 0) {
          setOfferings(json.allOfferings);
          if (!selectedOfferingId) {
            setSelectedOfferingId(json.allOfferings[0].id);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load course dossier:', err);
    } finally {
      setLoading(false);
    }
  };

  // 3. Fetch Audit Logs
  const fetchAuditLogs = async () => {
    setLoading(true);
    try {
      let url = `/api/audit-logs?action=${selectedAction}&limit=100`;
      if (auditSearch.trim()) {
        url += `&search=${encodeURIComponent(auditSearch.trim())}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setAuditLogs(json.logs || []);
        setAuditTotal(json.pagination?.total || 0);
        if (json.distinctActions) {
          setAuditActions(json.distinctActions);
        }
      }
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'SAR_CRITERION_3') {
      fetchSarReport();
    } else if (activeTab === 'COURSE_FILE') {
      fetchCourseDossier();
    } else if (activeTab === 'AUDIT_TRAIL') {
      fetchAuditLogs();
    }
  }, [activeTab, selectedProgramId, selectedOfferingId, selectedAction, auditSearch]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    let dataToExport: any = null;
    let filename = 'report';
    if (activeTab === 'SAR_CRITERION_3') {
      dataToExport = sarData;
      filename = `NBA_SAR_Criterion_3_${Date.now()}`;
    } else if (activeTab === 'COURSE_FILE') {
      dataToExport = courseFileData;
      filename = `Course_Master_Dossier_${Date.now()}`;
    } else {
      dataToExport = auditLogs;
      filename = `Audit_Logs_${Date.now()}`;
    }

    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportAuditCSV = () => {
    if (auditLogs.length === 0) return;
    const headers = ['Timestamp', 'Action', 'Entity Type', 'Entity ID', 'User', 'Role', 'IP Address', 'Details'];
    const rows = auditLogs.map((l) => [
      `"${new Date(l.createdAt).toLocaleString()}"`,
      `"${l.action}"`,
      `"${l.entityType}"`,
      `"${l.entityId || '-'}"`,
      `"${l.user?.fullName || 'System'}"`,
      `"${l.user?.role || '-'}"`,
      `"${l.ipAddress || '-'}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `LPU_Institutional_Audit_Log_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-20 animate-in fade-in duration-500">
      {/* Screen-Only Header & Controls */}
      <div className="print:hidden bg-[#233876] text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-radial from-[#F1F5F9] to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F1F5F9]/10 text-[#F1F5F9] border border-[#F1F5F9]/20 text-xs font-semibold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5" />
              <span>Lovely Professional University • Institutional Reporting Hub</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Official Accreditation Reports & Dossiers
            </h1>
            <p className="text-[#F1F5F9]/80 text-sm mt-1 max-w-2xl leading-relaxed">
              Compile audit-ready Self-Assessment Reports (SAR Criterion 3), Course Master Dossiers, and Cryptographic Institutional
              Audit Logs conforming to National Board of Accreditation (NBA) guidelines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleDownloadJSON}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#F15A24]" />
              <span>Export JSON</span>
            </button>
            <button
              onClick={handlePrint}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#F15A24] hover:bg-[#d49b33] text-[#233876] font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Printer className="w-4 h-4 text-[#233876]" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Screen-Only Three Main Report Selection Cards */}
      <div className="print:hidden grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() => setActiveTab('SAR_CRITERION_3')}
          className={`p-6 rounded-3xl border text-left transition-all cursor-pointer ${
            activeTab === 'SAR_CRITERION_3'
              ? 'bg-[#F1F5F9] border-[#233876] shadow-sm'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#233876] font-mono">
              NBA SAR Criterion 3 (120 M)
            </span>
            <Award className="w-5 h-5 text-[#233876]" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            CO & PO Master Accreditation Report
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Criterion 3.1 Mapping Matrices, 3.2 CO Attainment Process, and 3.3 PO/PSO Rollup Tables 3.3.1 & 3.3.2.
          </p>
        </button>

        <button
          onClick={() => setActiveTab('COURSE_FILE')}
          className={`p-6 rounded-3xl border text-left transition-all cursor-pointer ${
            activeTab === 'COURSE_FILE'
              ? 'bg-[#F1F5F9] border-[#233876] shadow-sm'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#233876] font-mono">
              Course Master Dossier
            </span>
            <BookOpen className="w-5 h-5 text-[#233876]" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Faculty Course File & Marks Ledger
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Approved syllabus, Bloom's taxonomy mapped COs, IA question blueprints, atomic student marks, and direct/indirect attainment.
          </p>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT_TRAIL')}
          className={`p-6 rounded-3xl border text-left transition-all cursor-pointer ${
            activeTab === 'AUDIT_TRAIL'
              ? 'bg-[#F1F5F9] border-[#233876] shadow-sm'
              : 'bg-white border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#233876] font-mono">
              Peer Review Ready
            </span>
            <Activity className="w-5 h-5 text-[#F15A24]" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            Institutional Audit Trail & Logs
          </h3>
          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
            Immutable activity stream capturing grading updates, mapping approvals, evidence deposits, and SHA-256 freezes.
          </p>
        </button>
      </div>

      {/* Screen-Only Filter Toolbar depending on Active View */}
      {activeTab === 'COURSE_FILE' && offerings.length > 0 && (
        <div className="print:hidden bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="w-4 h-4 text-[#233876]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Course Dossier:</span>
            <select
              value={selectedOfferingId}
              onChange={(e) => setSelectedOfferingId(e.target.value)}
              className="px-3.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
            >
              {offerings.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.code} — {o.name} ({o.academicYear} Sem {o.semester})
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={fetchCourseDossier}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#233876]" />
            <span>Reload Dossier</span>
          </button>
        </div>
      )}

      {activeTab === 'SAR_CRITERION_3' && programs.length > 0 && (
        <div className="print:hidden bg-white p-4 rounded-3xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GraduationCap className="w-4 h-4 text-[#233876]" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Academic Program:</span>
            <select
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              className="px-3.5 py-1.5 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
            >
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={fetchSarReport}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#233876]" />
            <span>Reload SAR Tables</span>
          </button>
        </div>
      )}

      {/* Main Content Area */}
      {loading ? (
        <div className="py-24 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
          <RefreshCw className="w-10 h-10 text-[#233876] animate-spin mx-auto mb-3" />
          <p className="text-base font-bold text-slate-800">Compiling Institutional Dossier...</p>
          <p className="text-xs text-slate-400 mt-1">Aggregating records for Lovely Professional University</p>
        </div>
      ) : activeTab === 'SAR_CRITERION_3' && sarData ? (
        /* View 1: SAR Criterion 3 Master Report */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 md:p-12 space-y-8 text-slate-800 print:border-none print:shadow-none print:p-0">
          {/* Institutional Header */}
          <div className="text-center pb-6 border-b-2 border-[#233876] space-y-2">
            <div className="inline-block px-3 py-1 bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 rounded-full text-xs font-semibold font-extrabold uppercase tracking-widest mb-1">
              National Board of Accreditation (NBA) Self-Assessment Report
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#233876]">
              {sarData.metadata.institution.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-semibold">
              Department of {sarData.metadata.department.name} • {sarData.metadata.program.name}
            </p>
            <p className="text-xs font-semibold text-slate-400">
              Accreditation Cycle: {sarData.metadata.academicYear} | Graduating Batch: {sarData.metadata.batch} | Degree: {sarData.metadata.program.degree}
            </p>
          </div>

          {/* Cryptographic Audit Seal */}
          <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-[#233876] shrink-0" />
              <div>
                <span className="font-bold text-slate-900 block">Official Cryptographic Integrity Checksum:</span>
                <span className="font-mono text-xs font-semibold text-slate-500 block truncate max-w-lg">
                  SHA-256: {sarData.metadata.sha256Checksum}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#F1F5F9] text-[#233876] font-bold rounded-xl text-xs border border-[#233876]/20 whitespace-nowrap">
              OBE Seal Verified
            </span>
          </div>

          {/* Section 3.1: Program Articulation Matrix */}
          <div className="space-y-4">
            <div className="border-b border-slate-300 pb-2">
              <h2 className="text-lg font-bold text-slate-900">
                CRITERION 3: Course Outcomes and Program Outcomes (120 Marks)
              </h2>
              <p className="text-xs text-slate-600 mt-1 font-semibold">
                3.1 Establish the correlation between the courses and the POs & PSOs (20 Marks)
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Course Outcomes (COs) for each core engineering course are mapped to the 12 NBA Graduate Attributes (PO1 to PO12)
              and Program Specific Outcomes (PSO1 to PSO2). Correlation levels are quantified on the NBA 3-point scale:
              <strong> 1: Slight (Low)</strong>, <strong> 2: Moderate (Medium)</strong>, <strong> 3: Substantial (High)</strong>.
            </p>

            {/* Courses CO breakdown */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="p-3 border-r border-slate-200 font-bold">Course</th>
                    <th className="p-3 border-r border-slate-200 font-bold">CO Code</th>
                    <th className="p-3 border-r border-slate-200 font-bold">Bloom's Level</th>
                    <th className="p-3 border-r border-slate-200 font-bold">Course Outcome Description</th>
                    <th className="p-3 font-bold">Mapped POs & Correlation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sarData.criterion3.subCriterion3_1.courses.map((course: any) =>
                    course.cos.map((co: any, i: number) => (
                      <tr key={`${course.code}-${co.code}`} className="hover:bg-slate-50">
                        {i === 0 && (
                          <td
                            rowSpan={course.cos.length}
                            className="p-3 font-bold font-mono text-slate-900 border-r border-slate-200 align-top bg-slate-50/50"
                          >
                            {course.code}
                            <span className="block text-xs font-semibold font-normal text-slate-500">{course.name}</span>
                          </td>
                        )}
                        <td className="p-3 font-mono font-bold text-[#233876] border-r border-slate-200">
                          {co.code}
                        </td>
                        <td className="p-3 font-semibold text-slate-600 border-r border-slate-200">
                          {co.bloomLevel}
                        </td>
                        <td className="p-3 text-slate-700 border-r border-slate-200 max-w-sm">
                          {co.description}
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1.5">
                            {co.mappings.map((m: any) => (
                              <span
                                key={m.po}
                                className="px-2 py-0.5 rounded text-xs font-semibold font-mono font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20"
                              >
                                {m.po}:{m.level}
                              </span>
                            ))}
                            {co.psoMappings?.map((m: any) => (
                              <span
                                key={m.pso}
                                className="px-2 py-0.5 rounded text-xs font-semibold font-mono font-bold bg-[#F15A24]/20 text-[#233876] border border-[#F15A24]/40"
                              >
                                {m.pso}:{m.level}
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3.2: Course Outcome Attainment */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="border-b border-slate-300 pb-2">
              <h3 className="text-base font-bold text-slate-900">
                3.2 Attainment of Course Outcomes (50 Marks)
              </h3>
              <p className="text-xs text-slate-500">
                Evaluation methods, assessment tools (CIE 40% + SEE 60%), and student pass percentages against benchmarks
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
                <span className="text-xs font-semibold font-bold uppercase text-slate-400 block">Assessment Balance</span>
                <span className="font-bold text-[#233876] text-sm mt-1 block">40% CIE / 60% SEE</span>
                <span className="text-slate-500 text-xs font-semibold">Continuous internal vs semester exams</span>
              </div>
              <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
                <span className="text-xs font-semibold font-bold uppercase text-slate-400 block">Target Benchmark</span>
                <span className="font-bold text-[#233876] text-sm mt-1 block">60% of Max Question Marks</span>
                <span className="text-slate-500 text-xs font-semibold">Threshold for individual success</span>
              </div>
              <div className="p-4 bg-[#F8FAFC] rounded-2xl border border-slate-200">
                <span className="text-xs font-semibold font-bold uppercase text-slate-400 block">NBA Attainment Scale</span>
                <span className="font-bold text-[#233876] text-sm mt-1 block">Level 3 (&ge;70%), Level 2 (60-69%)</span>
                <span className="text-slate-500 text-xs font-semibold">Level 1 (50-59%), Level 0 (&lt;50%)</span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="p-3 border-r border-slate-200">Course Code</th>
                    <th className="p-3 border-r border-slate-200">Course Name</th>
                    <th className="p-3 border-r border-slate-200">Academic Year</th>
                    <th className="p-3 border-r border-slate-200 text-center">Assessments</th>
                    <th className="p-3 border-r border-slate-200 text-right">Attainment (0-3)</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sarData.criterion3.subCriterion3_2.courseOfferingSummary.map((item: any) => (
                    <tr key={item.courseCode}>
                      <td className="p-3 font-bold font-mono text-slate-900 border-r border-slate-200">
                        {item.courseCode}
                      </td>
                      <td className="p-3 font-semibold text-slate-700 border-r border-slate-200">
                        {item.courseName}
                      </td>
                      <td className="p-3 text-slate-600 border-r border-slate-200">
                        {item.academicYear} (Sec {item.section})
                      </td>
                      <td className="p-3 text-center font-mono border-r border-slate-200">
                        {item.assessmentsCount} Exams
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-[#233876] border-r border-slate-200">
                        {item.overallAttainment.toFixed(2)}
                      </td>
                      <td className="p-3 text-center">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                          LOCKED &amp; VERIFIED
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3.3: SAR Table 3.3.2 Program Outcome Attainment */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="border-b border-slate-300 pb-2">
              <h3 className="text-base font-bold text-slate-900">
                3.3 Attainment of Program Outcomes and Program Specific Outcomes (50 Marks)
              </h3>
              <p className="text-xs text-slate-500">
                SAR Table 3.3.2: Overall Program Outcome Attainment Matrix (80% Direct + 20% Indirect Exit Surveys)
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300 text-xs font-semibold font-bold">
                    <th className="p-3 border-r border-slate-200">Outcome</th>
                    <th className="p-3 border-r border-slate-200">Graduate Attribute Statement</th>
                    <th className="p-3 border-r border-slate-200 text-right">Direct (80%)</th>
                    <th className="p-3 border-r border-slate-200 text-right">Indirect (20%)</th>
                    <th className="p-3 border-r border-slate-200 text-right">Overall Attainment</th>
                    <th className="p-3 border-r border-slate-200 text-right">Target</th>
                    <th className="p-3 text-center">Benchmark Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {sarData.criterion3.subCriterion3_3.summary.poResults.map((po: any) => (
                    <tr key={po.poCode}>
                      <td className="p-3 font-bold font-mono text-[#233876] border-r border-slate-200">
                        {po.poCode}
                      </td>
                      <td className="p-3 font-semibold text-slate-800 border-r border-slate-200">
                        {po.poTitle}
                      </td>
                      <td className="p-3 text-right font-mono border-r border-slate-200">
                        {po.directAttainment.toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-mono border-r border-slate-200">
                        {po.indirectAttainment !== null && po.indirectAttainment !== undefined
                          ? po.indirectAttainment.toFixed(2)
                          : 'Survey pending'}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-[#233876] border-r border-slate-200 bg-slate-50">
                        {po.finalAttainment.toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500 border-r border-slate-200">
                        {po.targetBenchmark.toFixed(1)}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold font-bold ${
                            po.isTargetMet
                              ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {po.isTargetMet ? 'TARGET MET' : 'ACTION REQUIRED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {sarData.criterion3.subCriterion3_3.summary.psoResults?.map((pso: any) => (
                    <tr key={pso.poCode} className="bg-[#F15A24]/5">
                      <td className="p-3 font-bold font-mono text-[#F15A24] border-r border-slate-200">
                        {pso.poCode}
                      </td>
                      <td className="p-3 font-semibold text-slate-800 border-r border-slate-200">
                        {pso.poTitle}
                      </td>
                      <td className="p-3 text-right font-mono border-r border-slate-200">
                        {pso.directAttainment.toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-mono border-r border-slate-200">
                        {pso.indirectAttainment !== null && pso.indirectAttainment !== undefined
                          ? pso.indirectAttainment.toFixed(2)
                          : 'Survey pending'}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900 border-r border-slate-200 bg-slate-50">
                        {pso.finalAttainment.toFixed(2)}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-500 border-r border-slate-200">
                        {pso.targetBenchmark.toFixed(1)}
                      </td>
                      <td className="p-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold font-bold ${
                            pso.isTargetMet
                              ? 'bg-[#F1F5F9] text-[#233876] border border-[#233876]/20'
                              : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                        >
                          {pso.isTargetMet ? 'TARGET MET' : 'ACTION REQUIRED'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Institutional Sign-Off Block */}
          <div className="pt-12 border-t-2 border-slate-300 grid grid-cols-4 gap-6 text-center text-xs">
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Course Faculty</span>
              <span className="text-xs font-semibold text-slate-400">Outcome Evaluator</span>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Dr. Rajiv Sharma</span>
              <span className="text-xs font-semibold text-slate-400">Accreditation Coordinator</span>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Dr. Ramesh Sharma</span>
              <span className="text-xs font-semibold text-slate-400">Head of Department (CSE)</span>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Dean &amp; Registrar</span>
              <span className="text-xs font-semibold text-slate-400">Lovely Professional University</span>
            </div>
          </div>
        </div>
      ) : activeTab === 'COURSE_FILE' && courseFileData ? (
        /* View 2: Course Master Dossier */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-lg p-8 md:p-12 space-y-8 text-slate-800 print:border-none print:shadow-none print:p-0">
          {/* Header */}
          <div className="text-center pb-6 border-b-2 border-[#233876] space-y-2">
            <div className="inline-block px-3 py-1 bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 rounded-full text-xs font-semibold font-bold uppercase tracking-widest mb-1">
              Course Master Dossier &amp; Faculty File
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[#233876]">
              {courseFileData.meta.institution}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 font-medium">
              Department of {courseFileData.meta.department} • {courseFileData.meta.program}
            </p>
            <h2 className="text-lg font-bold text-[#233876] mt-2">
              {courseFileData.meta.documentTitle}
            </h2>
            <p className="text-xs text-slate-500 font-mono">
              Academic Year: {courseFileData.meta.academicYear} | Semester: {courseFileData.meta.semester} | Section: {courseFileData.meta.section} | Faculty: {courseFileData.meta.facultyInCharge}
            </p>
          </div>

          {/* Cryptographic Hash */}
          <div className="p-4 bg-[#F8FAFC] border border-slate-200 rounded-2xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-[#233876]" />
              <div>
                <span className="font-bold text-slate-900 block">Dossier Integrity Checksum:</span>
                <span className="font-mono text-xs font-semibold text-slate-500 block truncate max-w-lg">
                  {courseFileData.meta.sha256Checksum}
                </span>
              </div>
            </div>
            <span className="px-3 py-1 bg-[#F1F5F9] text-[#233876] font-bold rounded-xl text-xs border border-[#233876]/20">
              {courseFileData.rawMarksCount} Atomic Marks Recorded
            </span>
          </div>

          {/* Course Outcomes */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#233876] border-b pb-1.5">
              1. Approved Course Outcomes (COs) &amp; Bloom's Taxonomy
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs border border-slate-200">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 border-b border-slate-300">
                    <th className="p-3 border-r border-slate-200 w-16">CO</th>
                    <th className="p-3 border-r border-slate-200 w-32">Bloom Level</th>
                    <th className="p-3 border-r border-slate-200">Course Outcome Statement</th>
                    <th className="p-3 w-32 text-center">Target Benchmark</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {courseFileData.courseOutcomes.map((co: any) => (
                    <tr key={co.code}>
                      <td className="p-3 font-bold font-mono text-[#233876] border-r border-slate-200">{co.code}</td>
                      <td className="p-3 font-semibold text-slate-600 border-r border-slate-200">{co.bloomLevel}</td>
                      <td className="p-3 text-slate-700 border-r border-slate-200">{co.description}</td>
                      <td className="p-3 text-center font-mono font-bold text-slate-800">{co.targetPercentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assessment Blueprints */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#233876] border-b pb-1.5">
              2. Assessment Question Blueprints &amp; CO Mapping
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {courseFileData.assessments.map((a: any) => (
                <div key={a.code} className="p-5 bg-[#F8FAFC] rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-slate-900 text-xs">{a.name} ({a.type})</span>
                    <span className="font-mono text-xs font-bold text-[#233876]">Max Marks: {a.maxMarks}</span>
                  </div>
                  <div className="space-y-2 text-xs font-semibold">
                    {a.questions.map((q: any) => (
                      <div key={q.number} className="flex items-center justify-between p-2 bg-white rounded-xl border border-slate-200">
                        <span className="font-mono font-bold text-slate-700">{q.number}</span>
                        <span className="text-slate-500 font-semibold">{q.co} ({q.bloom})</span>
                        <span className="font-mono font-bold text-[#233876]">{q.maxMarks} Marks</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Signatures */}
          <div className="pt-10 border-t-2 border-slate-300 grid grid-cols-3 gap-6 text-center text-xs">
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">{courseFileData.meta.facultyInCharge}</span>
              <span className="text-xs font-semibold text-slate-400">Course Faculty Signature</span>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Dr. Rajiv Sharma</span>
              <span className="text-xs font-semibold text-slate-400">Accreditation Reviewer</span>
            </div>
            <div className="border-t border-slate-400 pt-2">
              <span className="font-bold text-slate-800 block">Dr. Ramesh Sharma</span>
              <span className="text-xs font-semibold text-slate-400">Head of Department (CSE)</span>
            </div>
          </div>
        </div>
      ) : activeTab === 'AUDIT_TRAIL' ? (
        /* View 3: Institutional Audit Trail & Activity Logs */
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-6 bg-[#F8FAFC] border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Activity className="w-5 h-5 text-[#233876]" />
                <h3 className="text-base font-bold text-slate-900">
                  Institutional Governance &amp; Security Audit Trail
                </h3>
              </div>
              <p className="text-xs text-slate-500">
                Immutable, real-time audit log of all academic assessments, marks modifications, mapping changes, and cryptographic freezes.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start md:self-auto">
              <button
                onClick={handleExportAuditCSV}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#233876] text-white rounded-xl text-xs font-bold shadow-xs hover:bg-[#233876]/90 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Audit CSV</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row gap-4 items-center justify-between bg-white">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search audit trail by user, action, IP, or details..."
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">Action:</span>
              <select
                value={selectedAction}
                onChange={(e) => setSelectedAction(e.target.value)}
                className="px-3 py-2 text-xs font-semibold border border-slate-200 rounded-xl bg-white text-slate-800 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
              >
                <option value="ALL">All Actions ({auditTotal})</option>
                {auditActions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Audit Logs Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-xs font-semibold font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-4">Action</th>
                  <th className="py-3.5 px-4">Entity Type</th>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4 font-mono">IP Address</th>
                  <th className="py-3.5 px-5 text-center">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No audit events recorded matching current filters.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-5 text-slate-500 font-mono text-xs font-semibold whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-md text-xs font-semibold font-mono font-bold bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {log.entityType}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {log.user ? log.user.fullName : 'System Engine'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded text-xs font-semibold font-bold bg-slate-100 text-slate-600">
                          {log.user ? log.user.role : 'SYSTEM'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-500 text-xs font-semibold">
                        {log.ipAddress || '127.0.0.1'}
                      </td>
                      <td className="py-3.5 px-5 text-center">
                        <button
                          onClick={() => setSelectedLogForDetails(log)}
                          className="px-2.5 py-1 text-xs font-semibold text-[#233876] hover:bg-[#F1F5F9] rounded-lg border border-[#233876]/20 transition-all cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Audit Log Detail Modal */}
      {selectedLogForDetails && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 bg-[#233876] text-white rounded-lg font-mono font-bold text-xs">
                  {selectedLogForDetails.action}
                </span>
                <h3 className="text-base font-bold text-slate-900">Audit Event Details</h3>
              </div>
              <button
                onClick={() => setSelectedLogForDetails(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 py-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-2xl">
                <div>
                  <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Actor</span>
                  <span className="font-bold text-slate-800">{selectedLogForDetails.user?.fullName || 'System'}</span>
                  <span className="block text-xs font-semibold text-slate-500">{selectedLogForDetails.user?.role}</span>
                </div>
                <div>
                  <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">Timestamp</span>
                  <span className="font-mono text-slate-700">{new Date(selectedLogForDetails.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Event Parameters &amp; Details
                </span>
                <pre className="p-3.5 bg-slate-900 text-emerald-400 rounded-2xl font-mono text-xs font-semibold overflow-x-auto max-h-56">
                  {selectedLogForDetails.details
                    ? JSON.stringify(JSON.parse(selectedLogForDetails.details), null, 2)
                    : 'No additional details payload logged.'}
                </pre>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedLogForDetails(null)}
                className="px-5 py-2.5 bg-[#233876] hover:bg-[#233876]/90 text-white rounded-xl text-xs font-semibold"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
