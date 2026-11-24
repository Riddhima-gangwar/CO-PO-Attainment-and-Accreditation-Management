'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  BarChart4, 
  PieChart, 
  CheckCircle2, 
  AlertCircle, 
  Download, 
  Sparkles, 
  ArrowRight, 
  Clock, 
  FileText, 
  PlusCircle,
  GraduationCap,
  Layers,
  Award,
  ChevronRight,
  TrendingUp,
  Percent
} from 'lucide-react';

export default function FacultyDashboardPage() {
  const [selectedCourse, setSelectedCourse] = useState('CS301');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Assigned Courses
  const myCourses = [
    {
      code: 'CS301',
      name: 'Data Structures & Algorithms',
      semester: 'Semester 3',
      section: 'Section A & B',
      studentsCount: 60,
      credits: 4.0,
      cieMarksEntered: true,
      seeMarksEntered: true,
      surveyResponses: 58,
      attainmentMet: true,
      attainmentScore: 84.4,
    },
    {
      code: 'CS302',
      name: 'Database Management Systems',
      semester: 'Semester 3',
      section: 'Section C',
      studentsCount: 58,
      credits: 4.0,
      cieMarksEntered: true,
      seeMarksEntered: false,
      surveyResponses: 45,
      attainmentMet: true,
      attainmentScore: 81.2,
    },
  ];

  // Course Outcomes for CS301
  const courseOutcomes = [
    {
      code: 'CO1',
      bloom: 'L4 - ANALYZE',
      statement: 'Analyze time and space complexity of sorting, searching, and advanced graph algorithms.',
      target: 80.0,
      cieScore: 82.5,
      seeScore: 85.0,
      direct: 84.0,
      indirect: 88.0,
      final: 84.8,
      status: 'MET'
    },
    {
      code: 'CO2',
      bloom: 'L6 - CREATE',
      statement: 'Design and implement dynamic data structures including red-black trees, B-trees, and tries.',
      target: 80.0,
      cieScore: 78.0,
      seeScore: 84.0,
      direct: 81.6,
      indirect: 86.0,
      final: 82.5,
      status: 'MET'
    },
    {
      code: 'CO3',
      bloom: 'L3 - APPLY',
      statement: 'Apply shortest path and minimum spanning tree algorithms to real-world routing problems.',
      target: 80.0,
      cieScore: 85.0,
      seeScore: 88.0,
      direct: 86.8,
      indirect: 90.0,
      final: 87.4,
      status: 'MET'
    },
    {
      code: 'CO4',
      bloom: 'L5 - EVALUATE',
      statement: 'Evaluate collision resolution techniques and load factor thresholds in hash-based structures.',
      target: 80.0,
      cieScore: 80.0,
      seeScore: 81.5,
      direct: 80.9,
      indirect: 85.0,
      final: 81.7,
      status: 'MET'
    },
    {
      code: 'CO5',
      bloom: 'L6 - CREATE',
      statement: 'Synthesize optimal greedy and dynamic programming solutions for complex resource allocation.',
      target: 80.0,
      cieScore: 84.0,
      seeScore: 87.0,
      direct: 85.8,
      indirect: 89.0,
      final: 86.4,
      status: 'MET'
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300 pb-12">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0E382F] text-white px-5 py-3 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-2 border border-[#C5E4D4]/30 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* HEADER: Faculty Instructor Hub */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-[0_2px_12px_rgba(14,56,47,0.03)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-extrabold border border-emerald-200">
            <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
            <span>Prof. David Chen • Faculty Instructor Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Course Outcomes & Marks Entry Workspace
          </h1>
          <p className="text-xs sm:text-sm text-[#52665C] max-w-2xl leading-relaxed">
            Manage your assigned courses at Lovely Professional University. Input continuous evaluation (CIE) and semester end (SEE) marks, map Bloom’s taxonomy levels, and generate Course File Dossiers.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/assessments"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0E382F] hover:bg-[#164E41] text-white text-xs font-bold transition shadow-sm"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Enter Assessment Marks</span>
          </Link>
          
          <Link
            href="/reports"
            className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-[#0E382F]/20 text-xs font-bold text-[#0E382F] hover:bg-[#F2F6F3] transition shadow-2xs"
          >
            <FileText className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Generate Course Dossier</span>
          </Link>
        </div>
      </div>

      {/* ASSIGNED COURSES CARDS */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-black text-[#0E382F] uppercase tracking-wider">
            My Assigned Teaching Courses (AY 2026-27 Odd)
          </h2>
          <span className="text-xs font-semibold text-[#52665C]">
            Select course to inspect outcome breakdown
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myCourses.map((c) => (
            <div
              key={c.code}
              onClick={() => setSelectedCourse(c.code)}
              className={`cursor-pointer p-6 rounded-2xl border transition ${
                selectedCourse === c.code
                  ? 'bg-white border-[#0E382F] shadow-md ring-1 ring-[#0E382F]'
                  : 'bg-white/80 border-[#E4ECE7] hover:border-[#0E382F]/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#E8F5EF] text-[#0E382F] text-[10px] font-black uppercase">
                    {c.code} • {c.credits} Credits
                  </div>
                  <h3 className="text-base font-black text-[#0E382F] mt-2">
                    {c.name}
                  </h3>
                  <p className="text-xs text-[#52665C] mt-0.5">
                    {c.semester} • {c.section} ({c.studentsCount} Students)
                  </p>
                </div>

                <div className="text-right">
                  <div className="text-2xl font-black text-[#0E382F]">
                    {c.attainmentScore}%
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                    Target 80% Met
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#EEF3F0] grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">CIE (40%)</span>
                  <span className="font-bold text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Synced
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">SEE (60%)</span>
                  <span className={`font-bold flex items-center gap-1 ${c.seeMarksEntered ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {c.seeMarksEntered ? <CheckCircle2 className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                    {c.seeMarksEntered ? 'Synced' : 'Pending'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Exit Survey</span>
                  <span className="font-bold text-[#0E382F]">
                    {c.surveyResponses} / {c.studentsCount}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DETAILED COURSE OUTCOME (CO1 - CO5) BREAKDOWN */}
      <div className="bg-white rounded-3xl border border-[#E4ECE7] p-6 sm:p-8 shadow-xs space-y-6">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EEF3F0] pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#E8F5EF] text-[#0E382F] text-[10px] font-extrabold uppercase">
              Active Focus: {selectedCourse}
            </div>
            <h2 className="text-base font-black text-[#0E382F] mt-1">
              Course Outcomes (CO) Attainment & Bloom's Taxonomy Matrix
            </h2>
          </div>

          <Link
            href="/co-attainment"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F8F9F5] border border-[#D5E2DB] text-xs font-bold text-[#0E382F] hover:bg-[#E8F5EF]"
          >
            <BarChart4 className="w-3.5 h-3.5 text-[#0E382F]" />
            <span>Recalculate Attainment</span>
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#EEF3F0] text-[11px] font-black uppercase tracking-wider text-[#52665C]">
                <th className="py-3 px-4">CO Code</th>
                <th className="py-3 px-4">Bloom Level</th>
                <th className="py-3 px-4">Outcome Statement</th>
                <th className="py-3 px-4">CIE (40%)</th>
                <th className="py-3 px-4">SEE (60%)</th>
                <th className="py-3 px-4">Direct (80%)</th>
                <th className="py-3 px-4">Exit Survey (20%)</th>
                <th className="py-3 px-4">Final Attain</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3F0]">
              {courseOutcomes.map((co) => (
                <tr key={co.code} className="hover:bg-[#FAFBF9] transition">
                  <td className="py-3.5 px-4 font-black text-[#0E382F]">{co.code}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-[#F1F4EE] text-[#0E382F] font-bold text-[10px] border border-[#0E382F]/10">
                      {co.bloom}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium text-slate-700 max-w-sm">
                    {co.statement}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.cieScore}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.seeScore}%</td>
                  <td className="py-3.5 px-4 font-bold text-[#0E382F]">{co.direct}%</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{co.indirect}%</td>
                  <td className="py-3.5 px-4 font-black text-[#0E382F]">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {co.final}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      MET
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

    </div>
  );
}
