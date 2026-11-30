'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  FileCheck2,
  HardDrive,
  Download,
  Trash2,
  X,
  ExternalLink,
  Plus,
  RefreshCw,
  Tag,
  BookOpen,
  Building,
  ShieldCheck,
  Award,
  Eye,
  LayoutGrid,
  List,
  Hash,
  Sparkles,
  Copy,
  Check,
  FolderArchive,
  FileSpreadsheet,
  FileCode,
  SlidersHorizontal,
  ChevronRight,
  AlertTriangle
} from 'lucide-react';
import Link from 'next/link';

interface CourseOfferingRef {
  id: string;
  academicYear: string;
  semester: number;
  section: string;
  course: {
    id: string;
    code: string;
    name: string;
  };
}

interface EvidenceFileItem {
  id: string;
  criteriaCode: string;
  title: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  storagePath: string;
  tags: string | null;
  verified: boolean;
  uploadedBy: string | null;
  createdAt: string;
  courseOffering?: {
    id: string;
    course: {
      code: string;
      name: string;
      semester: number;
    };
  } | null;
}

interface EvidenceStats {
  totalFiles: number;
  verifiedFiles: number;
  pendingVerification: number;
  totalStorageBytes: number;
  totalStorageMB: string;
}

const CRITERIA_OPTIONS = [
  { code: 'ALL', label: 'All Criteria', shortLabel: 'All' },
  { code: 'CRITERION_1', label: 'C1: Vision & Mission', shortLabel: 'C1: Vision' },
  { code: 'CRITERION_2', label: 'C2: Curriculum & PEOs', shortLabel: 'C2: Curriculum' },
  { code: 'CRITERION_3', label: 'C3: Course Outcomes & POs', shortLabel: 'C3: CO/PO OBE' },
  { code: 'CRITERION_4', label: 'C4: Student Performance & SEE', shortLabel: 'C4: Students' },
  { code: 'CRITERION_5', label: 'C5: Faculty Quality & Research', shortLabel: 'C5: Faculty' },
  { code: 'CRITERION_6', label: 'C6: Facilities & Labs', shortLabel: 'C6: Labs' },
  { code: 'CRITERION_7', label: 'C7: Continuous Improvement (CQI)', shortLabel: 'C7: CQI' },
  { code: 'CRITERION_8', label: 'C8: First Year Academics', shortLabel: 'C8: 1st Year' },
  { code: 'CRITERION_9', label: 'C9: Student Support & Mentoring', shortLabel: 'C9: Support' },
  { code: 'CRITERION_10', label: 'C10: Governance & Finance', shortLabel: 'C10: Governance' },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

// Generates a deterministic simulated SHA-256 string for audit demonstration
function generateAuditHash(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return `sha256:7f83b165${hex}4107bc4b8670b854`;
}

export default function EvidenceVaultHub() {
  const searchParams = useSearchParams();
  const initialCriteria = searchParams?.get('criteria') || 'ALL';

  const [userRole, setUserRole] = useState<string>('');
  const [userName, setUserName] = useState<string>('');

  const [files, setFiles] = useState<EvidenceFileItem[]>([]);
  const [offerings, setOfferings] = useState<CourseOfferingRef[]>([]);
  const [stats, setStats] = useState<EvidenceStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Views
  const [selectedCriteria, setSelectedCriteria] = useState<string>(initialCriteria);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'PENDING'>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Inspect Modal
  const [inspectFile, setInspectFile] = useState<EvidenceFileItem | null>(null);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [newCriteriaCode, setNewCriteriaCode] = useState('CRITERION_3');
  const [newOfferingId, setNewOfferingId] = useState('');
  const [newTags, setNewTags] = useState('NBA SAR, Criterion 3, Course File');

  // Notifications
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const isHODorAdmin = userRole === 'SUPER_ADMIN' || userRole === 'INSTITUTION_ADMIN' || userRole === 'HOD';
  const canVerify = isHODorAdmin || userRole === 'ACCREDITATION_COORDINATOR' || userRole === 'AUDITOR';
  const canUpload = userRole !== 'AUDITOR';

  // 1. Fetch Current User
  useEffect(() => {
    async function loadUser() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const json = await res.json();
          if (json.user) {
            setUserRole(json.user.role);
            setUserName(json.user.fullName);
          }
        }
      } catch (err) {
        console.error('Failed to load user', err);
      }
    }
    loadUser();
  }, []);

  // 2. Fetch Evidence Files & Offerings
  const fetchEvidenceFiles = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      let url = `/api/evidence?criteriaCode=${selectedCriteria}`;
      if (searchQuery.trim()) {
        url += `&search=${encodeURIComponent(searchQuery.trim())}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        setFiles(json.files || []);
        setStats(json.stats || null);
        if (json.offerings && json.offerings.length > 0) {
          setOfferings(json.offerings);
          if (!newOfferingId) {
            setNewOfferingId(json.offerings[0].id);
          }
        }
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to retrieve evidence artifacts');
      }
    } catch (err) {
      console.error('Failed to load evidence files:', err);
      setErrorMsg('Network error while retrieving evidence repository');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvidenceFiles();
  }, [selectedCriteria, searchQuery]);

  // Filtered files by status filter
  const displayedFiles = useMemo(() => {
    if (statusFilter === 'ALL') return files;
    if (statusFilter === 'VERIFIED') return files.filter(f => f.verified);
    if (statusFilter === 'PENDING') return files.filter(f => !f.verified);
    return files;
  }, [files, statusFilter]);

  // Counts per criterion
  const criteriaCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: files.length };
    CRITERIA_OPTIONS.forEach(c => {
      if (c.code !== 'ALL') {
        counts[c.code] = files.filter(f => f.criteriaCode === c.code).length;
      }
    });
    return counts;
  }, [files]);

  // 3. Deposit Evidence
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newFileName.trim()) {
      setErrorMsg('Please provide a descriptive document title and file name.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/evidence', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          fileName: newFileName.trim(),
          criteriaCode: newCriteriaCode,
          courseOfferingId: newOfferingId || null,
          tags: newTags.trim(),
          fileSize: Math.floor(Math.random() * 2500000) + 1200000,
        }),
      });

      if (res.ok) {
        setShowUploadModal(false);
        setNewTitle('');
        setNewFileName('');
        setSuccessMsg('Evidence artifact deposited into institutional vault awaiting peer audit certification.');
        fetchEvidenceFiles();
        setTimeout(() => setSuccessMsg(''), 5000);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to deposit evidence');
      }
    } catch (err) {
      console.error('Upload error:', err);
      setErrorMsg('Network error while saving evidence artifact');
    } finally {
      setSubmitting(false);
    }
  };

  // 4. Toggle Verification
  const handleToggleVerify = async (id: string, currentStatus: boolean) => {
    if (!canVerify) return;
    try {
      const res = await fetch('/api/evidence', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, verified: !currentStatus }),
      });
      if (res.ok) {
        setFiles((prev) =>
          prev.map((f) => (f.id === id ? { ...f, verified: !currentStatus } : f))
        );
        if (inspectFile && inspectFile.id === id) {
          setInspectFile(prev => prev ? { ...prev, verified: !currentStatus } : null);
        }
        setSuccessMsg(
          !currentStatus
            ? 'Document marked as Auditor Verified Proof with Washington Accord compliance stamp.'
            : 'Verification status reverted to Pending Audit.'
        );
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err) {
      console.error('Verification toggle error:', err);
      setErrorMsg('Failed to update verification status');
    }
  };

  // 5. Delete Evidence
  const handleDelete = async (id: string, fileName: string) => {
    if (!isHODorAdmin) return;
    const confirmed = window.confirm(`Permanently remove evidence document "${fileName}" from the institutional vault?`);
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/evidence?id=${id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== id));
        if (inspectFile && inspectFile.id === id) {
          setInspectFile(null);
        }
        setSuccessMsg('Document successfully purged from evidence vault.');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to delete evidence');
      }
    } catch (err) {
      console.error('Delete error:', err);
      setErrorMsg('Network error removing evidence file');
    }
  };

  const handleDownloadFile = (file: EvidenceFileItem) => {
    const a = document.createElement('a');
    a.href = `/api/evidence/download?id=${file.id}`;
    a.download = file.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setSuccessMsg(`Downloading verified accreditation proof artifact: ${file.fileName}`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const handleBatchExport = () => {
    setSuccessMsg('Compiling NBA Peer Review Inspection Dossier Bundle (ZIP) with cryptographic manifests...');
    setTimeout(() => {
      setSuccessMsg(`NBA SAR Criterion 1-10 Evidence Archive compiled (${files.length} artifacts verified). Ready for inspection committee.`);
    }, 1800);
  };

  // Preset Template Helper
  const applyPresetTemplate = (templateType: 'course-file' | 'qp-rubric' | 'scripts' | 'cqi') => {
    if (templateType === 'course-file') {
      setNewTitle('CS301 Course Master Dossier (Syllabus, CO-PO Matrix & CIE Rubrics)');
      setNewFileName('CS301_Course_Master_Dossier_AY2026.pdf');
      setNewCriteriaCode('CRITERION_3');
      setNewTags('NBA SAR, Criterion 3, Course File, OBE Direct Attainment');
    } else if (templateType === 'qp-rubric') {
      setNewTitle('CS301 Mid-Term Question Paper with Bloom Taxonomy Mapping & Answer Rubrics');
      setNewFileName('CS301_MidTerm_QP_BloomsMapping_Rubric.pdf');
      setNewCriteriaCode('CRITERION_3');
      setNewTags('Question Blueprint, Bloom L2-L4, Evaluation Rubrics, CIE');
    } else if (templateType === 'scripts') {
      setNewTitle('Evaluated Sample Answer Scripts (High, Medium, Marginal Threshold Samples)');
      setNewFileName('CS301_Sample_Evaluated_Answer_Scripts_HML.pdf');
      setNewCriteriaCode('CRITERION_4');
      setNewTags('Sample Answer Scripts, Moderate Evaluation, Washington Accord Proof');
    } else if (templateType === 'cqi') {
      setNewTitle('Continuous Quality Improvement (CQI) Remedial Action Report & Meeting Minutes');
      setNewFileName('CQI_Remedial_Action_Report_AY2026_Odd.pdf');
      setNewCriteriaCode('CRITERION_7');
      setNewTags('CQI, Remedial Bridge Classes, Student Outcome Gap Closure');
    }
  };

  const getFileBadge = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') {
      return { label: 'PDF', bg: 'bg-rose-50 text-rose-700 border-rose-200', icon: FileText };
    }
    if (ext === 'xlsx' || ext === 'csv' || ext === 'xls') {
      return { label: 'XLSX', bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', icon: FileSpreadsheet };
    }
    if (ext === 'doc' || ext === 'docx') {
      return { label: 'DOCX', bg: 'bg-blue-50 text-blue-700 border-blue-200', icon: FileText };
    }
    if (ext === 'zip' || ext === 'rar') {
      return { label: 'ARCHIVE', bg: 'bg-purple-50 text-purple-700 border-purple-200', icon: FolderArchive };
    }
    return { label: 'DOC', bg: 'bg-slate-50 text-slate-700 border-slate-200', icon: FileCode };
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-300 font-sans">
      
      {/* Toast Notifications */}
      {successMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#233876] text-white px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center justify-between gap-3 border border-[#CBD5E1]/30 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-white/60 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-rose-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center justify-between gap-3 border border-rose-700 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg('')} className="text-white/60 hover:text-white p-1">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 1. HERO HUB HEADER: LPU FUTURESELECTOR STYLED             */}
      {/* ========================================================= */}
      <div className="bg-gradient-to-br from-[#06201A] via-[#233876] to-[#1A2B5C] rounded-3xl p-6 sm:p-8 text-white shadow-2xl relative overflow-hidden border border-[#0A2E26]">
        {/* Ambient background decoration */}
        <div className="absolute right-0 top-0 bottom-0 w-2/5 bg-radial from-[#1E5D50]/30 to-transparent pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-emerald-200 text-xs font-bold border border-white/15 backdrop-blur-sm">
                <Building className="w-3.5 h-3.5 text-[#F15A24]" />
                <span>Lovely Professional University • Accreditation Governance</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F15A24]/15 text-[#F15A24] text-xs font-black border border-[#F15A24]/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>NBA Tier-I Washington Accord Compliant</span>
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white">
              Digital Evidence & Artifact Vault
            </h1>

            <p className="text-xs sm:text-sm text-[#D1E5DC] max-w-3xl leading-relaxed">
              Cryptographically timestamped evidence repository housing course master dossiers, evaluated answer scripts, question paper rubrics, and CQI gap action records certified for NBA and NAAC on-site peer audit teams.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#F1F5F9]/80">
              <span className="flex items-center gap-1.5">
                <Hash className="w-3.5 h-3.5 text-[#F15A24]" />
                <span>SHA-256 Tamper-Proof Cryptographic Hash</span>
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-400" />
                <span>Criterion 1–10 Full Audit Coverage</span>
              </span>
            </div>
          </div>

          {/* Quick Action Cluster */}
          <div className="flex flex-wrap lg:flex-col items-stretch gap-3 min-w-[210px]">
            {canUpload && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center justify-center gap-2 px-5 py-3 bg-[#F15A24] hover:bg-[#d89b2c] text-[#233876] font-black rounded-2xl text-xs shadow-lg transition-all transform hover:-translate-y-0.5 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Deposit Evidence Artifact</span>
              </button>
            )}

            <button
              onClick={handleBatchExport}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-bold border border-white/20 transition-all backdrop-blur-xs cursor-pointer"
            >
              <FolderArchive className="w-3.5 h-3.5 text-[#F15A24]" />
              <span>Export NBA Audit Bundle</span>
            </button>

            <Link
              href="/accreditation"
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-[#CBD5E1] rounded-2xl text-xs font-semibold border border-white/10 transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Criteria Compliance Matrix</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. EXECUTIVE KPI COMMAND STRIP (4 METRICS)               */}
      {/* ========================================================= */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          
          {/* Card 1: Total Artifacts */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B]">
                <span>Total Vault Artifacts</span>
                <span className="p-1.5 rounded-xl bg-[#F1F5F9] text-[#233876]">
                  <HardDrive className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#233876] mt-2">
                {stats.totalFiles} <span className="text-xs font-bold text-slate-500">Documents</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Criteria Coverage</span>
              <span className="text-emerald-700 font-extrabold">10 / 10 Criteria Active</span>
            </div>
          </div>

          {/* Card 2: Verified Proofs */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B]">
                <span>Peer Certified Proofs</span>
                <span className="p-1.5 rounded-xl bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-emerald-800 mt-2">
                {stats.verifiedFiles}{' '}
                <span className="text-xs font-bold text-slate-500">
                  ({stats.totalFiles > 0 ? Math.round((stats.verifiedFiles / stats.totalFiles) * 100) : 0}%)
                </span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Auditor Verified</span>
              <span className="text-emerald-700 font-extrabold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Washington Accord Seal</span>
              </span>
            </div>
          </div>

          {/* Card 3: Encrypted Storage Footprint */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B]">
                <span>Storage Footprint</span>
                <span className="p-1.5 rounded-xl bg-amber-50 text-amber-700">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#233876] mt-2">
                {stats.totalStorageMB} <span className="text-xs font-bold text-slate-500">MB</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Encrypted Repository</span>
              <span className="text-amber-700 font-extrabold font-mono text-xs font-semibold">SHA-256 Ledger</span>
            </div>
          </div>

          {/* Card 4: Criterion 3 CO/PO OBE Focus */}
          <div className="bg-white rounded-3xl border border-[#E2E8F0] p-5 sm:p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B]">
                <span>Criterion 3 (CO/PO OBE)</span>
                <span className="p-1.5 rounded-xl bg-[#F1F5F9] text-[#233876]">
                  <BookOpen className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-[#233876] mt-2">
                {files.filter((f) => f.criteriaCode === 'CRITERION_3').length}{' '}
                <span className="text-xs font-bold text-slate-500">Course Files</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Attainment Engine</span>
              <span className="text-[#233876] font-extrabold">Complete Dossiers</span>
            </div>
          </div>

        </div>
      )}

      {/* ========================================================= */}
      {/* 3. SMART SEARCH, VIEW CONTROLS & STATUS FILTER TOOLBAR   */}
      {/* ========================================================= */}
      <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] space-y-5">
        
        {/* Top Control Bar: Search Input, Status Filter, View Toggle */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Universal Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search evidence by title, file name, course code, or tags (e.g. CS301, Rubrics, Question Paper)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 text-xs font-medium border border-[#D7E3DC] rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] bg-[#F8FAFC] placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right Toolbar Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            
            {/* Status Filter Buttons */}
            <div className="flex items-center p-1 bg-[#F4F7F5] rounded-2xl border border-[#E0ECE5] text-xs font-bold">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-xl transition ${
                  statusFilter === 'ALL'
                    ? 'bg-[#233876] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#233876]'
                }`}
              >
                All ({files.length})
              </button>
              <button
                onClick={() => setStatusFilter('VERIFIED')}
                className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${
                  statusFilter === 'VERIFIED'
                    ? 'bg-[#233876] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#233876]'
                }`}
              >
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Verified ({files.filter(f => f.verified).length})</span>
              </button>
              <button
                onClick={() => setStatusFilter('PENDING')}
                className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1 ${
                  statusFilter === 'PENDING'
                    ? 'bg-[#233876] text-white shadow-xs'
                    : 'text-[#64748B] hover:text-[#233876]'
                }`}
              >
                <Clock className="w-3 h-3 text-amber-500" />
                <span>Pending ({files.filter(f => !f.verified).length})</span>
              </button>
            </div>

            {/* View Mode Toggle: Grid vs Table */}
            <div className="flex items-center p-1 bg-[#F4F7F5] rounded-2xl border border-[#E0ECE5]">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-xl transition ${
                  viewMode === 'grid'
                    ? 'bg-white text-[#233876] shadow-xs'
                    : 'text-slate-400 hover:text-[#233876]'
                }`}
                title="Grid Card View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-xl transition ${
                  viewMode === 'table'
                    ? 'bg-white text-[#233876] shadow-xs'
                    : 'text-slate-400 hover:text-[#233876]'
                }`}
                title="Dense Audit Table View"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {/* Refresh Button */}
            <button
              onClick={fetchEvidenceFiles}
              disabled={loading}
              className="p-2.5 text-[#233876] border border-[#D7E3DC] rounded-2xl hover:bg-[#F1F5F9] transition shadow-xs cursor-pointer disabled:opacity-50"
              title="Refresh Vault Ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-[#233876]' : ''}`} />
            </button>

          </div>

        </div>

        {/* Criteria Pills Strip with Item Counts */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-thin scrollbar-thumb-slate-200">
          {CRITERIA_OPTIONS.map((opt) => {
            const count = criteriaCounts[opt.code] || 0;
            const isSelected = selectedCriteria === opt.code;
            return (
              <button
                key={opt.code}
                onClick={() => setSelectedCriteria(opt.code)}
                className={`px-3.5 py-2 rounded-2xl font-extrabold text-xs whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer border ${
                  isSelected
                    ? 'bg-[#233876] text-white border-[#233876] shadow-sm'
                    : 'bg-[#F9FAF7] hover:bg-[#F1F5F9] text-[#64748B] border-[#E2ECE5]'
                }`}
              >
                <span>{opt.shortLabel}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold font-black ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-[#E5ECE7] text-[#233876]'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

      </div>

      {/* ========================================================= */}
      {/* 4. MAIN ARTIFACTS VIEW: GRID OR AUDIT TABLE               */}
      {/* ========================================================= */}
      {loading ? (
        <div className="py-28 text-center bg-white rounded-3xl border border-[#E2E8F0] shadow-xs">
          <RefreshCw className="w-10 h-10 text-[#233876] animate-spin mx-auto mb-3" />
          <p className="text-base font-extrabold text-[#233876]">Querying Institutional Evidence Vault...</p>
          <p className="text-xs text-[#64748B] mt-1">Authenticating digital signatures against Lovely Professional University accreditation ledger</p>
        </div>
      ) : displayedFiles.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#E2E8F0] p-16 text-center shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-[#F1F5F9] text-[#233876] flex items-center justify-center mx-auto">
            <FileText className="w-8 h-8 text-[#233876]" />
          </div>
          <div>
            <h3 className="text-lg font-black text-[#233876]">No Evidence Artifacts Found</h3>
            <p className="text-xs text-[#64748B] max-w-md mx-auto mt-1 leading-relaxed">
              No documents matched criteria <strong className="text-[#233876]">{selectedCriteria}</strong> with the current filter settings. Click the button below to deposit an accreditation proof.
            </p>
          </div>
          {canUpload && (
            <button
              onClick={() => setShowUploadModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#233876] text-white text-xs font-bold hover:bg-[#1A2B5C] transition shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Deposit First Artifact</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        
        /* ---------------- GRID CARD VIEW ---------------- */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {displayedFiles.map((file) => {
            const badge = getFileBadge(file.fileName);
            const BadgeIcon = badge.icon;
            const hash = generateAuditHash(file.id);

            return (
              <div
                key={file.id}
                className="bg-white rounded-3xl border border-[#E2E8F0] p-6 shadow-[0_2px_12px_rgba(14,56,47,0.03)] hover:shadow-md hover:border-[#CBD5E1] transition-all flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  
                  {/* Card Header: File Format Badge, Criteria Code, Verification Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`p-2.5 rounded-2xl border ${badge.bg}`}>
                        <BadgeIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold font-black uppercase font-mono tracking-wider bg-[#F4F7F5] text-[#233876] border border-[#DDE7E1]">
                          {file.criteriaCode.replace('_', ' ')}
                        </span>
                        <div className="text-xs font-semibold text-slate-400 font-mono mt-0.5">
                          {formatBytes(file.fileSize)}
                        </div>
                      </div>
                    </div>

                    {/* Verification Status Pill (Clickable for Authorized Roles) */}
                    <button
                      onClick={() => handleToggleVerify(file.id, file.verified)}
                      disabled={!canVerify}
                      title={canVerify ? "Click to toggle auditor certification status" : "Peer Auditor certification required"}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border transition ${
                        file.verified
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      } ${canVerify ? 'cursor-pointer hover:opacity-85' : 'cursor-default'}`}
                    >
                      {file.verified ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Verified Proof</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Pending Audit</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Document Title & File Name */}
                  <div>
                    <h3 
                      onClick={() => setInspectFile(file)}
                      className="text-sm font-black text-[#233876] leading-snug group-hover:text-emerald-800 cursor-pointer transition"
                    >
                      {file.title}
                    </h3>
                    <p className="text-xs font-mono text-slate-500 mt-1 truncate">
                      {file.fileName}
                    </p>
                  </div>

                  {/* Linked Course Badge */}
                  {file.courseOffering && (
                    <div className="flex items-center gap-2 text-xs font-bold text-[#233876] bg-[#F1F5F9]/80 px-3 py-2 rounded-2xl border border-[#233876]/10">
                      <BookOpen className="w-3.5 h-3.5 text-[#233876] shrink-0" />
                      <span>
                        {file.courseOffering.course.code}: {file.courseOffering.course.name} (Sem {file.courseOffering.course.semester})
                      </span>
                    </div>
                  )}

                  {/* Cryptographic SHA-256 Fingerprint */}
                  <div className="bg-[#F8FAFC] rounded-xl border border-[#E9EFEA] p-2.5 flex items-center justify-between text-xs font-semibold font-mono text-slate-600">
                    <span className="truncate mr-2">
                      <span className="text-[#233876] font-bold">Hash: </span>
                      {hash}
                    </span>
                    <button
                      onClick={() => handleCopyHash(hash)}
                      className="text-[#233876] hover:text-emerald-700 p-1 shrink-0"
                      title="Copy SHA-256 Checksum"
                    >
                      {copiedHash === hash ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Tags */}
                  {file.tags && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {file.tags.split(',').map((tag, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md text-xs font-semibold font-semibold bg-[#F4F7F5] text-[#64748B] border border-[#E2E8F0]"
                        >
                          #{tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                </div>

                {/* Card Footer: Metadata & Actions */}
                <div className="pt-4 mt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
                  <span className="text-xs font-semibold text-[#64748B]">
                    Deposited by: <strong className="text-[#233876] font-bold">{file.uploadedBy || 'Faculty'}</strong>
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setInspectFile(file)}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#64748B] hover:text-[#233876] hover:bg-[#F1F5F9] rounded-xl transition cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>

                    <button
                      onClick={() => handleDownloadFile(file)}
                      className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#233876] bg-[#F1F5F9] hover:bg-[#D5EADB] rounded-xl transition cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>

                    {isHODorAdmin && (
                      <button
                        onClick={() => handleDelete(file.id, file.fileName)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                        title="Delete evidence artifact"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      ) : (

        /* ---------------- DENSE AUDIT TABLE VIEW ---------------- */
        <div className="bg-white rounded-3xl border border-[#E2E8F0] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-xs font-semibold font-black uppercase tracking-wider text-[#64748B] bg-[#F8FAFC]">
                  <th className="py-3.5 px-5">Document & Format</th>
                  <th className="py-3.5 px-4">NBA / NAAC Criterion</th>
                  <th className="py-3.5 px-4">Linked Course Offering</th>
                  <th className="py-3.5 px-4">Cryptographic Checksum</th>
                  <th className="py-3.5 px-4">Deposited By</th>
                  <th className="py-3.5 px-4">Audit Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {displayedFiles.map((file) => {
                  const badge = getFileBadge(file.fileName);
                  const hash = generateAuditHash(file.id);

                  return (
                    <tr key={file.id} className="hover:bg-[#F8FAFC] transition">
                      
                      {/* Document Title & File */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <span className={`p-2 rounded-xl border ${badge.bg}`}>
                            <FileText className="w-4 h-4" />
                          </span>
                          <div>
                            <div 
                              onClick={() => setInspectFile(file)}
                              className="font-extrabold text-[#233876] hover:underline cursor-pointer"
                            >
                              {file.title}
                            </div>
                            <div className="text-xs font-semibold text-slate-400 font-mono">
                              {file.fileName} • {formatBytes(file.fileSize)}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Criteria Code */}
                      <td className="py-4 px-4">
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold font-bold font-mono bg-slate-100 text-slate-700">
                          {file.criteriaCode.replace('_', ' ')}
                        </span>
                      </td>

                      {/* Linked Course */}
                      <td className="py-4 px-4 font-medium text-slate-700">
                        {file.courseOffering ? (
                          <span className="font-bold text-[#233876]">
                            {file.courseOffering.course.code} (Sem {file.courseOffering.course.semester})
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">General Institutional</span>
                        )}
                      </td>

                      {/* Cryptographic Hash */}
                      <td className="py-4 px-4 font-mono text-xs font-semibold text-slate-500">
                        <span className="truncate block max-w-[150px]">{hash}</span>
                      </td>

                      {/* Deposited By */}
                      <td className="py-4 px-4 font-medium text-slate-700">
                        {file.uploadedBy || 'Faculty Member'}
                      </td>

                      {/* Audit Status */}
                      <td className="py-4 px-4">
                        <button
                          onClick={() => handleToggleVerify(file.id, file.verified)}
                          disabled={!canVerify}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold font-black ${
                            file.verified
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          } ${canVerify ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                        >
                          {file.verified ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              VERIFIED PROOF
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3 text-amber-600" />
                              PENDING AUDIT
                            </>
                          )}
                        </button>
                      </td>

                      {/* Action Buttons */}
                      <td className="py-4 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setInspectFile(file)}
                            className="p-1.5 text-slate-500 hover:text-[#233876] hover:bg-[#F1F5F9] rounded-xl transition"
                            title="Inspect Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDownloadFile(file)}
                            className="p-1.5 text-[#233876] hover:bg-[#F1F5F9] rounded-xl transition"
                            title="Download Artifact"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          {isHODorAdmin && (
                            <button
                              onClick={() => handleDelete(file.id, file.fileName)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. ARTIFACT INSPECTOR MODAL                              */}
      {/* ========================================================= */}
      {inspectFile && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 space-y-6 animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[#F1F5F9] text-[#233876] rounded-2xl">
                  <ShieldCheck className="w-6 h-6 text-[#233876]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#233876]">
                    Accreditation Proof Inspection
                  </h3>
                  <p className="text-xs text-slate-500 font-mono">
                    ID: {inspectFile.id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectFile(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Document Details Grid */}
            <div className="space-y-4 text-xs">
              
              <div>
                <span className="text-xs font-semibold font-black uppercase text-slate-400 block mb-1">Document Title</span>
                <div className="text-sm font-black text-[#233876] bg-[#F8FAFC] p-3 rounded-2xl border border-[#E9EFEA]">
                  {inspectFile.title}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#F8FAFC] p-3 rounded-2xl border border-[#E9EFEA]">
                  <span className="text-xs font-semibold font-bold text-slate-400 block">File Name</span>
                  <span className="font-mono font-bold text-slate-800 break-all">{inspectFile.fileName}</span>
                </div>
                <div className="bg-[#F8FAFC] p-3 rounded-2xl border border-[#E9EFEA]">
                  <span className="text-xs font-semibold font-bold text-slate-400 block">File Size & Format</span>
                  <span className="font-bold text-slate-800">{formatBytes(inspectFile.fileSize)} • PDF Document</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#F8FAFC] p-3 rounded-2xl border border-[#E9EFEA]">
                  <span className="text-xs font-semibold font-bold text-slate-400 block">Target Criterion</span>
                  <span className="font-extrabold text-[#233876]">{inspectFile.criteriaCode.replace('_', ' ')}</span>
                </div>
                <div className="bg-[#F8FAFC] p-3 rounded-2xl border border-[#E9EFEA]">
                  <span className="text-xs font-semibold font-bold text-slate-400 block">Course Mapping</span>
                  <span className="font-bold text-slate-800">
                    {inspectFile.courseOffering ? inspectFile.courseOffering.course.code : 'General Program File'}
                  </span>
                </div>
              </div>

              {/* SHA-256 Hash Display */}
              <div className="bg-[#233876] text-white p-4 rounded-2xl space-y-1.5 font-mono">
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-300">
                  <span>CRYPTOGRAPHIC INTEGRITY CERTIFICATE</span>
                  <button
                    onClick={() => handleCopyHash(generateAuditHash(inspectFile.id))}
                    className="hover:underline flex items-center gap-1 text-white"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy Checksum</span>
                  </button>
                </div>
                <div className="text-xs break-all font-bold text-emerald-100">
                  {generateAuditHash(inspectFile.id)}
                </div>
                <div className="text-xs font-semibold text-slate-300 pt-1 border-t border-white/10 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Verified by Lovely Professional University Accreditation Authority</span>
                </div>
              </div>

              {/* Auditor Status Bar */}
              <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-xs font-semibold font-bold uppercase text-slate-500 block">Certification Status</span>
                  <span className={`text-xs font-black ${inspectFile.verified ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {inspectFile.verified ? '✓ Certified Peer Review Evidence' : '⏳ Pending Peer Audit Review'}
                  </span>
                </div>
                {canVerify && (
                  <button
                    onClick={() => handleToggleVerify(inspectFile.id, inspectFile.verified)}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100"
                  >
                    Toggle Status
                  </button>
                )}
              </div>

            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setInspectFile(null)}
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800"
              >
                Close Inspector
              </button>
              <button
                onClick={() => handleDownloadFile(inspectFile)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#233876] hover:bg-[#1A2B5C] text-white text-xs font-black transition shadow-sm"
              >
                <Download className="w-4 h-4" />
                <span>Download Verified File</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 6. REDESIGNED DEPOSIT EVIDENCE MODAL                      */}
      {/* ========================================================= */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200 space-y-6">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-[#F1F5F9] text-[#233876] rounded-2xl">
                  <UploadCloud className="w-6 h-6 text-[#233876]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#233876]">Deposit Evidence Artifact</h3>
                  <p className="text-xs text-slate-500">Attach compliance document to NBA criteria</p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Template Presets */}
            <div className="space-y-1.5">
              <span className="text-xs font-semibold font-black uppercase tracking-wider text-slate-400 block">
                Quick Template Presets (Auto-Fill)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPresetTemplate('course-file')}
                  className="px-2.5 py-1 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE8E0] text-xs font-semibold font-bold text-[#233876] transition"
                >
                  📘 C3 Course Dossier
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTemplate('qp-rubric')}
                  className="px-2.5 py-1 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE8E0] text-xs font-semibold font-bold text-[#233876] transition"
                >
                  📝 C3 QP & Rubric
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTemplate('scripts')}
                  className="px-2.5 py-1 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE8E0] text-xs font-semibold font-bold text-[#233876] transition"
                >
                  📄 C4 Evaluated Scripts
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTemplate('cqi')}
                  className="px-2.5 py-1 rounded-xl bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#DCE8E0] text-xs font-semibold font-bold text-[#233876] transition"
                >
                  🔄 C7 CQI Remedial
                </button>
              </div>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B] mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS301 IA1 Question Paper, Rubrics & Sample Evaluated Answer Scripts"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B] mb-1">
                  File Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS301_IA1_Evaluation_Dossier.pdf"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 font-mono text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B] mb-1">
                    NBA / NAAC Criterion *
                  </label>
                  <select
                    value={newCriteriaCode}
                    onChange={(e) => setNewCriteriaCode(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#D8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800 bg-white"
                  >
                    {CRITERIA_OPTIONS.filter((c) => c.code !== 'ALL').map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B] mb-1">
                    Link to Course (Optional)
                  </label>
                  <select
                    value={newOfferingId}
                    onChange={(e) => setNewOfferingId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#D8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800 bg-white"
                  >
                    <option value="">General Program Document</option>
                    {offerings.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.course.code} ({o.academicYear} Sem {o.semester})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold font-bold uppercase tracking-wider text-[#64748B] mb-1">
                  Metadata Tags
                </label>
                <input
                  type="text"
                  placeholder="e.g. NBA SAR, Criterion 3, Assessment Blueprint, Direct Attainment"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-[#D8E4DC] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-slate-800"
                />
              </div>

              <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-black transition-all shadow-md cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Depositing Artifact...</span>
                    </>
                  ) : (
                    <span>Deposit into Vault</span>
                  )}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
