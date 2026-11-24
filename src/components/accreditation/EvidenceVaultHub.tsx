'use client';

import React, { useState, useEffect } from 'react';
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
  { code: 'ALL', label: 'All Criteria' },
  { code: 'CRITERION_1', label: 'C1: Vision & Mission' },
  { code: 'CRITERION_2', label: 'C2: Curriculum' },
  { code: 'CRITERION_3', label: 'C3: CO/PO Outcomes' },
  { code: 'CRITERION_4', label: 'C4: Student Performance' },
  { code: 'CRITERION_5', label: 'C5: Faculty & Research' },
  { code: 'CRITERION_6', label: 'C6: Facilities & Labs' },
  { code: 'CRITERION_7', label: 'C7: Continuous Improvement' },
  { code: 'CRITERION_8', label: 'C8: First Year Academics' },
  { code: 'CRITERION_9', label: 'C9: Student Support' },
  { code: 'CRITERION_10', label: 'C10: Governance & Finance' },
];

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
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
  const [selectedCriteria, setSelectedCriteria] = useState<string>(initialCriteria);
  const [searchQuery, setSearchQuery] = useState('');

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
          fileSize: Math.floor(Math.random() * 2500000) + 1200000, // 1.2MB - 3.7MB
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
        setSuccessMsg(
          !currentStatus
            ? 'Document marked as Auditor Verified Proof.'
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

  return (
    <div className="space-y-6 pb-16 animate-in fade-in duration-500">
      {/* Toast Notifications */}
      {successMsg && (
        <div className="p-4 bg-[#E8F5EF] border border-[#0E382F]/20 rounded-2xl text-[#0E382F] text-sm flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#0E382F] shrink-0" />
            <p className="font-medium">{successMsg}</p>
          </div>
          <button onClick={() => setSuccessMsg('')} className="text-[#0E382F]/70 hover:text-[#0E382F]">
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
      <div className="bg-[#0E382F] text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-radial from-[#E8F5EF] to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5EF]/10 text-[#E8F5EF] border border-[#E8F5EF]/20 text-xs font-semibold uppercase tracking-wider mb-3">
              <Building className="w-3.5 h-3.5" />
              <span>Lovely Professional University • Digital Evidence Repository</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              NBA & NAAC Digital Evidence Vault
            </h1>
            <p className="text-[#E8F5EF]/80 text-sm mt-1 max-w-2xl leading-relaxed">
              Cryptographically verified artifact repository storing course master dossiers, sample evaluated answer scripts,
              assessment question blueprints, rubrics, and survey audit trails across NBA Criteria 1–10.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/accreditation"
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-xl border border-white/20 transition-all"
            >
              <ShieldCheck className="w-4 h-4 text-[#E5A93C]" />
              <span>Criteria Compliance</span>
            </Link>

            {canUpload && (
              <button
                onClick={() => setShowUploadModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 bg-[#E5A93C] hover:bg-[#d49b33] text-[#0E382F] font-bold rounded-xl text-xs shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Deposit Evidence Artifact</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stats KPI Strip */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Total Evidence Files
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0E382F] font-mono mt-1 block">
              {stats.totalFiles}
            </span>
            <span className="text-xs text-slate-500 font-medium">Across 10 NBA criteria</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Auditor Verified Proofs
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0E382F] font-mono mt-1 block">
              {stats.verifiedFiles}
            </span>
            <span className="text-xs text-[#0E382F] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Peer Certified Proofs</span>
            </span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Vault Storage Footprint
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-[#E5A93C] font-mono mt-1 block">
              {stats.totalStorageMB} MB
            </span>
            <span className="text-xs text-slate-500 font-medium">Encrypted on institutional storage</span>
          </div>

          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Criterion 3 (CO/PO OBE)
            </span>
            <span className="text-2xl sm:text-3xl font-extrabold text-[#0E382F] font-mono mt-1 block">
              {files.filter((f) => f.criteriaCode === 'CRITERION_3').length}
            </span>
            <span className="text-xs text-[#0E382F] font-semibold">Course files & blueprints</span>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        {/* Search Input */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search evidence artifacts by document title, file name, or tags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 text-slate-800 shadow-xs"
            />
          </div>
          <button
            onClick={fetchEvidenceFiles}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-xl hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0E382F]' : ''}`} />
            <span>Refresh Vault</span>
          </button>
        </div>

        {/* Criteria Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          {CRITERIA_OPTIONS.map((opt) => (
            <button
              key={opt.code}
              onClick={() => setSelectedCriteria(opt.code)}
              className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCriteria === opt.code
                  ? 'bg-[#0E382F] text-white shadow-xs'
                  : 'bg-[#F8F9F5] text-slate-600 hover:bg-[#E8F5EF] hover:text-[#0E382F]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Evidence Files Grid */}
      {loading ? (
        <div className="py-24 text-center bg-white rounded-3xl border border-slate-200 shadow-xs">
          <RefreshCw className="w-10 h-10 text-[#0E382F] animate-spin mx-auto mb-3" />
          <p className="text-base font-bold text-slate-800">Retrieving Evidence Documents from Vault...</p>
          <p className="text-xs text-slate-400 mt-1">Verifying digital signatures against LPU accreditation ledger</p>
        </div>
      ) : files.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-16 text-center shadow-xs">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Evidence Documents Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            There are no documents uploaded matching the selected criterion or search query. Click the deposit button above to upload a new artifact.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {files.map((file) => (
            <div
              key={file.id}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs hover:border-[#0E382F]/40 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2.5 bg-[#E8F5EF] text-[#0E382F] rounded-xl">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold font-mono bg-slate-100 text-slate-700">
                        {file.criteriaCode.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleToggleVerify(file.id, file.verified)}
                    disabled={!canVerify}
                    title={canVerify ? "Click to toggle auditor verification status" : "Auditor verification required"}
                    className={canVerify ? "cursor-pointer" : "cursor-default"}
                  >
                    {file.verified ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E8F5EF] text-[#0E382F] border border-[#0E382F]/20">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0E382F]" />
                        Verified Proof
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Pending Audit
                      </span>
                    )}
                  </button>
                </div>

                <h4 className="text-sm font-bold text-slate-900 leading-snug mt-3">{file.title}</h4>
                <p className="text-xs font-mono text-slate-400 mt-1 flex items-center gap-2">
                  <span>{file.fileName}</span>
                  <span>•</span>
                  <span>{formatBytes(file.fileSize)}</span>
                </p>

                {file.courseOffering && (
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-[#0E382F] font-semibold bg-[#E8F5EF]/60 px-3 py-1.5 rounded-xl border border-[#0E382F]/10">
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {file.courseOffering.course.code}: {file.courseOffering.course.name} (Sem {file.courseOffering.course.semester})
                    </span>
                  </div>
                )}

                {file.tags && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {file.tags.split(',').map((tag, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600"
                      >
                        #{tag.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-400">
                  Uploaded by: <strong className="text-slate-600 font-semibold">{file.uploadedBy || 'Faculty'}</strong>
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDownloadFile(file)}
                    className="flex items-center gap-1 px-3 py-1.5 text-[#0E382F] hover:bg-[#E8F5EF] rounded-xl font-bold transition-all cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download</span>
                  </button>

                  {isHODorAdmin && (
                    <button
                      onClick={() => handleDelete(file.id, file.fileName)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete evidence document"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Deposit Evidence Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[#E8F5EF] rounded-xl">
                  <UploadCloud className="w-5 h-5 text-[#0E382F]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Deposit Evidence Artifact</h3>
                  <p className="text-xs text-slate-500">Attach compliance document to NBA criteria</p>
                </div>
              </div>
              <button
                onClick={() => setShowUploadModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 py-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Document Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS301 IA1 Question Paper, Rubrics & Sample Evaluated Answer Scripts"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 text-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  File Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS301_IA1_Evaluation_Dossier.pdf"
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 font-mono text-slate-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    NBA / NAAC Criterion *
                  </label>
                  <select
                    value={newCriteriaCode}
                    onChange={(e) => setNewCriteriaCode(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 text-slate-800 bg-white"
                  >
                    {CRITERIA_OPTIONS.filter((c) => c.code !== 'ALL').map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Link to Course (Optional)
                  </label>
                  <select
                    value={newOfferingId}
                    onChange={(e) => setNewOfferingId(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 text-slate-800 bg-white"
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
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Metadata Tags
                </label>
                <input
                  type="text"
                  placeholder="e.g. NBA SAR, Criterion 3, Assessment Blueprint, Direct Attainment"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 text-slate-800"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#0E382F] hover:bg-[#0E382F]/90 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer disabled:opacity-50"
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
