'use client';

import React, { useState, useEffect } from 'react';
import {
  Target,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  X,
  Edit2,
  Save,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface ProgramOption {
  id: string;
  code: string;
  name: string;
}

interface PSOItem {
  id: string;
  programId: string;
  code: string;
  title: string;
  description: string;
  targetScore: number;
  status: string;
}

export default function ProgramSpecificOutcomesPage() {
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [psos, setPsos] = useState<PSOItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPsosLoading, setIsPsosLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editDesc, setEditDesc] = useState<string>('');
  const [editScore, setEditScore] = useState<number>(2.0);
  const [isSaving, setIsSaving] = useState(false);

  // New PSO Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTargetScore, setNewTargetScore] = useState(2.0);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    loadPrograms();
  }, []);

  useEffect(() => {
    if (selectedProgramId) {
      loadPSOs(selectedProgramId);
    }
  }, [selectedProgramId]);

  const loadPrograms = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/programs');
      const data = await res.json();
      if (res.ok && data.programs?.length > 0) {
        setPrograms(data.programs);
        setSelectedProgramId(data.programs[0].id);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to load academic programs');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPSOs = async (progId: string) => {
    try {
      setIsPsosLoading(true);
      const res = await fetch(`/api/pso?programId=${progId}`);
      const data = await res.json();
      if (res.ok) {
        setPsos(data.programSpecificOutcomes || []);
      } else {
        setErrorMsg(data.error || 'Failed to load PSOs');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to fetch program specific outcomes');
    } finally {
      setIsPsosLoading(false);
    }
  };

  const handleUpdatePSO = async (id: string) => {
    try {
      setIsSaving(true);
      const res = await fetch('/api/pso', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          title: editTitle || undefined,
          description: editDesc || undefined,
          targetScore: editScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to update PSO');
        return;
      }

      setSuccessMsg('Program Specific Outcome updated successfully!');
      setEditingId(null);
      loadPSOs(selectedProgramId);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error saving PSO');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreatePSO = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newTitle || !newDescription) {
      setErrorMsg('Please fill in all required fields');
      return;
    }

    try {
      setIsCreating(true);
      const res = await fetch('/api/pso', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: selectedProgramId,
          code: newCode,
          title: newTitle,
          description: newDescription,
          targetScore: newTargetScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to create PSO');
        return;
      }

      setSuccessMsg(`Program Specific Outcome ${newCode.toUpperCase()} created successfully!`);
      setShowAddModal(false);
      setNewCode('');
      setNewTitle('');
      setNewDescription('');
      setNewTargetScore(2.0);
      loadPSOs(selectedProgramId);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error creating PSO');
    } finally {
      setIsCreating(false);
    }
  };

  const activeProg = programs.find((p) => p.id === selectedProgramId);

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
            <Target className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[#233876] tracking-tight">
              Program Specific Outcomes (PSOs)
            </h1>
            <p className="text-sm text-slate-500 font-medium">
              Lovely Professional University &bull; Specialized Engineering Competencies &amp; Attainment Benchmarks
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            const nextIndex = psos.length + 1;
            setNewCode(`PSO${nextIndex}`);
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] hover:bg-[#1A2B5C] text-white font-bold text-sm rounded-xl shadow-xs transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#F15A24]" />
          Add Program Outcome (PSO)
        </button>
      </div>

      {/* Program Selector */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <GraduationCap className="w-5 h-5 text-slate-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
            Selected Program:
          </span>
          <select
            value={selectedProgramId}
            onChange={(e) => setSelectedProgramId(e.target.value)}
            className="w-full sm:w-80 px-3.5 py-2 text-sm font-semibold border border-slate-200 rounded-xl bg-[#F8FAFC] focus:outline-none focus:ring-2 focus:ring-[#233876]/20 text-[#233876] cursor-pointer"
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.name}
              </option>
            ))}
          </select>
        </div>

        {activeProg && (
          <span className="text-xs text-slate-500 font-medium">
            Program specific specialization criteria for <strong className="text-[#233876]">{activeProg.code}</strong>
          </span>
        )}
      </div>

      {/* PSOs List */}
      {isPsosLoading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Loading Program Specific Outcomes...</p>
        </div>
      ) : psos.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <Target className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No PSOs Defined Yet</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            NBA guidelines recommend 2 to 4 Program Specific Outcomes (PSOs) tailored to the specialization domain.
          </p>
          <button
            onClick={() => {
              setNewCode('PSO1');
              setShowAddModal(true);
            }}
            className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 bg-[#233876] text-white rounded-xl text-sm font-bold hover:bg-[#1A2B5C] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F15A24]" />
            Define PSO1 Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {psos.map((pso) => {
            const isEditing = editingId === pso.id;
            return (
              <div
                key={pso.id}
                className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-[#233876]/30 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-mono text-sm font-black px-3 py-1 rounded-xl bg-[#233876] text-[#F15A24]">
                      {pso.code}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#233876] bg-[#F1F5F9] px-2.5 py-0.5 rounded-lg border border-[#233876]/20 font-mono">
                        Target: {pso.targetScore.toFixed(1)} / 3.0
                      </span>
                      <button
                        onClick={() => {
                          setEditingId(pso.id);
                          setEditTitle(pso.title);
                          setEditDesc(pso.description);
                          setEditScore(pso.targetScore);
                        }}
                        className="text-slate-400 hover:text-[#233876] p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                        title="Edit PSO Details"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <div>
                        <label className="block text-xs font-semibold font-bold text-[#233876] mb-1">Title</label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-bold border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold font-bold text-[#233876] mb-1">Description</label>
                        <textarea
                          rows={3}
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#233876]/20 resize-none"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-semibold font-bold text-[#233876]">Target (0.5 - 3.0):</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0.5"
                            max="3.0"
                            value={editScore}
                            onChange={(e) => setEditScore(parseFloat(e.target.value) || 2.0)}
                            className="w-16 px-2 py-1 text-xs border border-[#233876] rounded-lg font-bold text-center text-[#233876]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 rounded-lg"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdatePSO(pso.id)}
                            disabled={isSaving}
                            className="px-3 py-1 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-lg text-xs font-bold"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <h4 className="font-bold text-base text-[#233876] mb-1.5">{pso.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed font-medium">{pso.description}</p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add PSO Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-[#233876] text-base">Add Program Specific Outcome</h3>
                  <p className="text-xs text-slate-500 font-medium">{activeProg?.name}</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePSO} className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#233876] mb-1">PSO Code *</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                    placeholder="e.g. PSO1, PSO2"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#233876] mb-1">Target Score (0.5 - 3.0)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.5"
                    max="3.0"
                    value={newTargetScore}
                    onChange={(e) => setNewTargetScore(parseFloat(e.target.value) || 2.0)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#233876] mb-1">Title / Domain Name *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. System Architecture & High-Performance Computing"
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#233876]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#233876] mb-1">Outcome Description *</label>
                <textarea
                  required
                  rows={4}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Describe the specialized knowledge, engineering skills, and tool proficiency graduates will demonstrate upon completion..."
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#233876]/20 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="px-5 py-2 bg-[#233876] hover:bg-[#1A2B5C] text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                >
                  {isCreating ? 'Creating...' : 'Create Outcome'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
