'use client';

import React, { useState, useEffect } from 'react';
import {
  FileCheck,
  Target,
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  X,
  Edit2,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface ProgramOption {
  id: string;
  code: string;
  name: string;
}

interface ProgramOutcomeItem {
  id: string;
  programId: string;
  code: string;
  title: string;
  description: string;
  targetScore: number;
  status: string;
}

export default function ProgramOutcomesPage() {
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [outcomes, setOutcomes] = useState<ProgramOutcomeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOutcomesLoading, setIsOutcomesLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editScore, setEditScore] = useState<number>(2.0);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadPrograms();
  }, []);

  useEffect(() => {
    if (selectedProgramId) {
      loadPOs(selectedProgramId);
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
      setErrorMsg('Failed to communicate with academic services');
    } finally {
      setIsLoading(false);
    }
  };

  const loadPOs = async (progId: string) => {
    try {
      setIsOutcomesLoading(true);
      const res = await fetch(`/api/po?programId=${progId}`);
      const data = await res.json();
      if (res.ok) {
        setOutcomes(data.programOutcomes || []);
      } else {
        setErrorMsg(data.error || 'Failed to load POs');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to fetch program outcomes');
    } finally {
      setIsOutcomesLoading(false);
    }
  };

  const handleUpdateTarget = async (id: string) => {
    try {
      setIsSaving(true);
      const res = await fetch('/api/po', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          targetScore: editScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to update target');
        return;
      }

      setSuccessMsg('Target attainment score updated successfully!');
      setEditingId(null);
      loadPOs(selectedProgramId);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      console.error(err);
      setErrorMsg('Network error saving target');
    } finally {
      setIsSaving(false);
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
            <FileCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-[#233876] tracking-tight">Program Outcomes (POs)</h1>
            <p className="text-sm text-slate-500 font-medium">
              Lovely Professional University &bull; 12 NBA Graduate Attributes &amp; Benchmark Thresholds
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3.5 py-1.5 bg-[#F1F5F9] border border-[#233876]/20 rounded-xl text-xs text-[#233876] font-bold">
          <ShieldCheck className="w-4 h-4 text-[#233876]" />
          NBA Tier-I Compliant
        </div>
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
            Showing 12 Washington Accord graduate attributes for <strong className="text-[#233876]">{activeProg.code}</strong>
          </span>
        )}
      </div>

      {/* POs List */}
      {isOutcomesLoading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-8 h-8 border-3 border-[#233876] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-500">Loading NBA Program Outcomes from database...</p>
        </div>
      ) : outcomes.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-dashed border-slate-300">
          <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No Program Outcomes Initialized</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto font-medium">
            Select an active academic program to view or initialize the 12 NBA outcomes.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="divide-y divide-slate-100">
            {outcomes.map((po) => {
              const isEditing = editingId === po.id;
              return (
                <div
                  key={po.id}
                  className="p-5 hover:bg-[#F1F5F9]/10 transition-colors flex flex-col md:flex-row md:items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <span className="font-mono text-sm font-black px-3 py-1 rounded-xl bg-[#F1F5F9] text-[#233876] border border-[#233876]/20 shrink-0">
                      {po.code}
                    </span>
                    <div>
                      <h4 className="text-base font-bold text-[#233876]">{po.title}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed mt-1 max-w-3xl font-medium">
                        {po.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end md:self-start shrink-0">
                    <div className="text-right">
                      <span className="text-xs font-semibold font-bold uppercase tracking-wider text-slate-400 block">
                        Target Level
                      </span>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <input
                            type="number"
                            step="0.1"
                            min="0.5"
                            max="3.0"
                            value={editScore}
                            onChange={(e) => setEditScore(parseFloat(e.target.value) || 2.0)}
                            className="w-16 px-2 py-1 text-xs border border-[#233876] rounded-lg font-bold text-center text-[#233876]"
                          />
                          <button
                            onClick={() => handleUpdateTarget(po.id)}
                            disabled={isSaving}
                            className="p-1 bg-[#233876] text-white rounded-lg hover:bg-[#1A2B5C] disabled:opacity-50 cursor-pointer"
                            title="Save Target"
                          >
                            <Save className="w-3.5 h-3.5 text-[#F15A24]" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                            title="Cancel"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-sm font-black text-[#233876] bg-[#F1F5F9] px-2.5 py-0.5 rounded-lg border border-[#233876]/15 font-mono">
                            {po.targetScore.toFixed(1)} / 3.0
                          </span>
                          <button
                            onClick={() => {
                              setEditingId(po.id);
                              setEditScore(po.targetScore);
                            }}
                            className="text-slate-400 hover:text-[#233876] p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                            title="Edit Target Attainment Score"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
