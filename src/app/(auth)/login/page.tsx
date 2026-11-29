'use client';

import React, { useState } from 'react';
import { 
  User, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  Sparkles,
  GraduationCap
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedOffice, setSelectedOffice] = useState<'HeadOffice' | 'Faculty' | 'HOD' | 'Accreditation' | 'Auditor'>('HeadOffice');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    // Map input to email if user typed username or email
    const emailToSubmit = userId.includes('@') ? userId : `${userId.toLowerCase()}@outcome360.edu`;

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailToSubmit, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Authentication failed. Please verify your User ID and Password.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`Welcome back, ${data.user.fullName}! Redirecting to UMS...`);
      
      const roleTarget = 
        data.user.role === 'SUPER_ADMIN' || data.user.role === 'INSTITUTION_ADMIN' ? '/admin/dashboard' :
        data.user.role === 'HOD' ? '/hod/dashboard' :
        data.user.role === 'FACULTY' ? '/faculty/dashboard' :
        data.user.role === 'ACCREDITATION_COORDINATOR' || data.user.role === 'PROGRAM_COORDINATOR' ? '/accreditation/dashboard' :
        data.user.role === 'AUDITOR' ? '/auditor/dashboard' : '/dashboard';

      setTimeout(() => {
        window.location.href = roleTarget;
      }, 400);
    } catch (err) {
      console.error(err);
      setErrorMessage('Network error occurred. Please try again later.');
      setIsLoading(false);
    }
  };

  const instantLogin = async (role: string) => {
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/auth/demo-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Authentication failed.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`Logged in as ${data.user.fullName}! Loading dashboard...`);
      const roleTarget = 
        data.user.role === 'SUPER_ADMIN' || data.user.role === 'INSTITUTION_ADMIN' ? '/admin/dashboard' :
        data.user.role === 'HOD' ? '/hod/dashboard' :
        data.user.role === 'FACULTY' ? '/faculty/dashboard' :
        data.user.role === 'ACCREDITATION_COORDINATOR' || data.user.role === 'PROGRAM_COORDINATOR' ? '/accreditation/dashboard' :
        data.user.role === 'AUDITOR' ? '/auditor/dashboard' : '/dashboard';

      setTimeout(() => {
        window.location.href = roleTarget;
      }, 300);
    } catch {
      setErrorMessage('Network error occurred during instant login.');
      setIsLoading(false);
    }
  };

  const handleOfficeChange = (office: typeof selectedOffice) => {
    setSelectedOffice(office);
    if (office === 'HeadOffice') {
      setUserId('admin@outcome360.edu');
      setPassword('Admin@123');
    } else if (office === 'HOD') {
      setUserId('hod.cse@outcome360.edu');
      setPassword('Hod@123');
    } else if (office === 'Faculty') {
      setUserId('faculty.cse@outcome360.edu');
      setPassword('Faculty@123');
    } else if (office === 'Accreditation') {
      setUserId('coordinator.obe@outcome360.edu');
      setPassword('Admin@123');
    } else if (office === 'Auditor') {
      setUserId('auditor@outcome360.edu');
      setPassword('Auditor@123');
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row font-sans selection:bg-[#FFE3D4] selection:text-[#FF7227]">
      
      {/* ============================================================ */}
      {/* LEFT SIDE - DEEP BLUE HERO CAROUSEL (ums.lpu.in EXACT STYLE)  */}
      {/* ============================================================ */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#233876] p-10 xl:p-14 text-white flex-col justify-between overflow-hidden">
        
        {/* Top Dots Carousel Indicator */}
        <div className="flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white/40"></span>
            <span className="text-xs font-semibold text-white/70">Outcome360 UMS Portal</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A29]"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A29]/50"></span>
          </div>
        </div>

        {/* Center Presentation Slide */}
        <div className="max-w-lg z-10 space-y-6 my-auto py-12">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/15 backdrop-blur-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Lovely Professional University • Washington Accord Tier-I</span>
          </div>

          <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-snug text-white">
            University Management System (UMS)
          </h1>

          <p className="text-sm text-blue-100/80 leading-relaxed font-normal">
            Digitized Outcome-Based Education (OBE) Governance. Real-time Course Outcome (CO) attainment tracking, faculty section marks ledgers, and automated NBA SAR Criterion 3 compliance.
          </p>

          {/* Quick Institutional Highlights */}
          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <div className="text-2xl font-black text-white">8.23</div>
              <div className="text-xs text-blue-200 mt-0.5">Average Institutional CGPA</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs">
              <div className="text-2xl font-black text-[#38BDF8]">100%</div>
              <div className="text-xs text-blue-200 mt-0.5">NBA Tier-I Compliance</div>
            </div>
          </div>

        </div>

        {/* Bottom Slide Footer */}
        <div className="z-10 text-[11px] text-blue-200/60 font-medium">
          Lovely Professional University • Jalandhar - Delhi G.T. Road, Phagwara, Punjab (India)
        </div>

      </div>

      {/* ============================================================ */}
      {/* RIGHT SIDE - WARM PEACH CANVAS & UMS LOGIN FORM CARD          */}
      {/* ============================================================ */}
      <div className="flex-1 bg-[#FAF5F2] flex flex-col justify-center items-center px-4 sm:px-8 py-10 min-h-screen">
        
        <div className="w-full max-w-md space-y-7">
          
          {/* Top Branding: Circular LPU Seal + Graduation Cap UMS Logo */}
          <div className="flex items-center justify-between pb-2">
            
            {/* LPU Circular Emblem */}
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full border-2 border-black bg-white flex items-center justify-center p-1 shadow-2xs shrink-0">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <circle cx="50" cy="50" r="48" fill="none" stroke="#000" strokeWidth="2.5" />
                  <path d="M50 15 L50 85 M15 50 L85 50" stroke="#FF7A29" strokeWidth="3" />
                  <path d="M25 25 L75 75 M25 75 L75 25" stroke="#000" strokeWidth="2.5" />
                  <circle cx="50" cy="50" r="32" fill="#FF7A29" />
                  <polygon points="50,22 58,40 78,40 62,52 68,72 50,60 32,72 38,52 22,40 42,40" fill="#000" />
                  <circle cx="50" cy="50" r="14" fill="#FFF" />
                </svg>
              </div>
            </div>

            {/* UMS Logo with Graduation Cap over U */}
            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                {/* Mortarboard Graduation Cap over U */}
                <div className="absolute -top-3.5 -left-1 text-[#FF7A29]">
                  <GraduationCap className="w-6 h-6 fill-[#FF7A29] text-black stroke-[1.5]" />
                </div>
                <span className="text-3xl font-black tracking-tight text-slate-900 leading-none pl-1">
                  UMS
                </span>
              </div>

              <div className="border-l border-slate-300 pl-2 flex flex-col justify-center">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-800 leading-tight">
                  University
                </span>
                <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#FF7A29] leading-tight">
                  Management System
                </span>
              </div>
            </div>

          </div>

          {/* Clean White Floating Login Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80 space-y-6">
            
            {/* Header: "Log in" + "HeadOffice" Dropdown Selector */}
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Log in
              </h2>

              {/* Office Selector Pill Dropdown */}
              <div className="relative">
                <select
                  value={selectedOffice}
                  onChange={(e) => handleOfficeChange(e.target.value as any)}
                  className="appearance-none bg-[#F3F4F6] hover:bg-[#EAECEF] text-slate-700 text-xs font-semibold py-1.5 pl-3.5 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#FF7A29]/20 transition cursor-pointer"
                >
                  <option value="HeadOffice">HeadOffice</option>
                  <option value="HOD">HOD Office</option>
                  <option value="Faculty">Faculty Portal</option>
                  <option value="Accreditation">Accreditation</option>
                  <option value="Auditor">Auditor Cell</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Message */}
            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-bold animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Form Fields matching ums.lpu.in */}
            <form onSubmit={handleLogin} className="space-y-4">
              
              {/* Field 1: User ID */}
              <div>
                <div className="relative rounded-2xl bg-[#F3F4F6] border border-transparent focus-within:border-slate-300 focus-within:bg-white transition">
                  <input
                    type="text"
                    required
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    placeholder="User ID"
                    className="w-full py-3.5 pl-4 pr-11 bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Field 2: Password */}
              <div>
                <div className="relative rounded-2xl bg-[#F3F4F6] border border-transparent focus-within:border-slate-300 focus-within:bg-white transition">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full py-3.5 pl-4 pr-11 bg-transparent text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700 transition cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Cloudflare Security Verification Tile (Exact screenshot match) */}
              <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Success!</span>
                </div>

                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1">
                    <div className="w-3.5 h-2.5 rounded-sm bg-[#FF7A29]"></div>
                    <span className="text-[10px] font-black tracking-wider uppercase text-slate-700">
                      CLOUDFLARE
                    </span>
                  </div>
                  <div className="text-[8px] text-slate-400 flex items-center gap-1">
                    <span>Privacy</span>
                    <span>•</span>
                    <span>Help</span>
                  </div>
                </div>
              </div>

              {/* Solid Vibrant Orange Login Button */}
              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl shadow-xs text-sm font-bold text-white bg-[#FF7A29] hover:bg-[#F06616] active:scale-[0.99] transition cursor-pointer disabled:opacity-50 flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Login</span>
                  )}
                </button>
              </div>

            </form>

            {/* Quick 1-Click Persona Chips (For Evaluation convenience) */}
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#FF7A29]" />
                1-Click Quick Demo Login:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => instantLogin('HOD')}
                  className="p-2 text-left rounded-xl bg-[#FAF5F2] hover:bg-[#FFEADB] border border-[#FF7A29]/20 transition cursor-pointer text-xs"
                >
                  <div className="font-bold text-slate-800">HOD Office</div>
                  <div className="text-[10px] text-slate-500">Dr. Sarah Jenkins</div>
                </button>
                <button
                  type="button"
                  onClick={() => instantLogin('FACULTY')}
                  className="p-2 text-left rounded-xl bg-[#FAF5F2] hover:bg-[#FFEADB] border border-[#FF7A29]/20 transition cursor-pointer text-xs"
                >
                  <div className="font-bold text-slate-800">Faculty Hub</div>
                  <div className="text-[10px] text-slate-500">Prof. David Chen</div>
                </button>
                <button
                  type="button"
                  onClick={() => instantLogin('SUPER_ADMIN')}
                  className="p-2 text-left rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer text-xs"
                >
                  <div className="font-bold text-slate-800">HeadOffice</div>
                  <div className="text-[10px] text-slate-500">Super Admin</div>
                </button>
                <button
                  type="button"
                  onClick={() => instantLogin('ACCREDITATION_COORDINATOR')}
                  className="p-2 text-left rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer text-xs"
                >
                  <div className="font-bold text-slate-800">Accreditation</div>
                  <div className="text-[10px] text-slate-500">Dr. Rajiv Sharma</div>
                </button>
              </div>
            </div>

          </div>

          {/* Footer Subtext */}
          <div className="text-center text-[11px] text-slate-400">
            Lovely Professional University Management System • Version 2026.1
          </div>

        </div>

      </div>

    </div>
  );
}
