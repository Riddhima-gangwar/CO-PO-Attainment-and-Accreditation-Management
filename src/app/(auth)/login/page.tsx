'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { 
  User, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  GraduationCap
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedOffice, setSelectedOffice] = useState('HeadOffice');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    if (!userId.trim()) {
      setErrorMessage('Please enter your User ID.');
      setIsLoading(false);
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your Password.');
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userId.trim(), password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Authentication failed. Please verify your User ID and Password.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`Welcome back, ${data.user.fullName}! Redirecting to University Portal...`);
      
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
      setErrorMessage('Network connection error. Please verify server status.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row font-sans selection:bg-[#FFE3D4] selection:text-[#F15A24]">
      
      {/* ============================================================ */}
      {/* 1. LEFT SIDE - DEEP UNIVERSITY BLUE (ums.lpu.in EXACT SLIDE) */}
      {/* ============================================================ */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#233876] p-10 xl:p-14 text-white flex-col justify-between overflow-hidden">
        
        {/* Subtle Background Radial Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#2B438E] via-[#233876] to-[#182654] opacity-95"></div>

        {/* Top Header: Slide Indicator & LPU Official Logo */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-white/95 rounded-xl px-3 py-1.5 shadow-sm">
              <Image 
                src="/lpu-logo-trimmed.png" 
                alt="Lovely Professional University" 
                width={140} 
                height={46}
                className="h-8 xl:h-9 w-auto object-contain"
                priority
              />
            </div>
          </div>

          {/* Carousel Pagination Dots Matching Screenshot */}
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#FF7A29] shadow-xs"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF7A29]/40"></span>
          </div>
        </div>

        {/* Center Presentation Content */}
        <div className="relative z-10 max-w-lg my-auto py-10 space-y-6">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/15 backdrop-blur-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>Lovely Professional University • Washington Accord Tier-I</span>
          </div>

          <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-snug text-white">
            University Management System (UMS)
          </h1>

          <p className="text-sm text-blue-100/80 leading-relaxed font-normal">
            Digitized Academic &amp; Outcome-Based Education (OBE) Governance. Real-time Course Outcome (CO) attainment tracking, multi-section marks ledgers, and automated NBA SAR Criterion 3 compliance.
          </p>

          {/* Metric Tiles */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
              <div className="text-3xl font-black text-white tracking-tight leading-none">
                8.23
              </div>
              <div className="text-xs text-blue-200 mt-1 font-medium">
                Average Institutional CGPA
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
              <div className="text-3xl font-black text-[#38BDF8] tracking-tight leading-none">
                100%
              </div>
              <div className="text-xs text-blue-200 mt-1 font-medium">
                NBA Tier-I Compliance
              </div>
            </div>
          </div>

        </div>

        {/* Footer info */}
        <div className="relative z-10 text-[11px] text-blue-200/60 font-medium">
          Lovely Professional University • Jalandhar - Delhi G.T. Road, Phagwara, Punjab (India)
        </div>

      </div>

      {/* ============================================================ */}
      {/* 2. RIGHT SIDE - WARM PEACH CANVAS & EXACT UMS LOGIN FORM CARD */}
      {/* ============================================================ */}
      <div className="flex-1 bg-[#FAF5F2] flex flex-col justify-center items-center px-4 sm:px-8 py-10 min-h-screen">
        
        <div className="w-full max-w-[430px] space-y-6">
          
          {/* ======================================================== */}
          {/* TOP BRANDING: OFFICIAL LPU EMBLEM + UMS LOGO (SCREENSHOT) */}
          {/* ======================================================== */}
          <div className="flex items-center justify-between px-1 pt-1">
            
            {/* LPU Official Circular Seal from User Logo */}
            <div className="flex items-center">
              <Image 
                src="/lpu-seal.png" 
                alt="Lovely Professional University Seal" 
                width={76} 
                height={76}
                className="w-16 h-16 sm:w-[72px] sm:h-[72px] object-contain drop-shadow-xs"
                priority
              />
            </div>

            {/* UMS Brandmark with Mortarboard Graduation Cap over Orange U */}
            <div className="flex items-center gap-3">
              <div className="flex items-center select-none">
                {/* Stylized U with graduation cap */}
                <div className="relative inline-flex items-center justify-center">
                  <div className="absolute -top-3.5 -left-1.5 z-10">
                    <svg className="w-6 h-6 text-[#2B2B2B]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12 3L1 9L12 15L21 10.09V17H23V9M5 13.18V17.18C5 19.39 8.13 21.2 12 21.2C15.87 21.2 19 19.39 19 17.18V13.18L12 17L5 13.18Z" />
                    </svg>
                  </div>
                  <span className="text-[36px] sm:text-[40px] font-black tracking-tight text-[#F15A24] leading-none pl-1">
                    U
                  </span>
                </div>
                <span className="text-[36px] sm:text-[40px] font-black tracking-tight text-slate-900 leading-none">
                  MS
                </span>
              </div>

              {/* Vertical Divider & Stacked Text */}
              <div className="border-l-2 border-slate-300 pl-3 flex flex-col justify-center select-none">
                <span className="text-[12px] sm:text-[13px] font-bold uppercase tracking-[0.24em] text-slate-800 leading-tight">
                  University
                </span>
                <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.19em] text-slate-600 leading-tight mt-0.5">
                  Management System
                </span>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* FLOATING WHITE LOGIN CARD (100% Real, Clean & Authentic)   */}
          {/* ======================================================== */}
          <div className="bg-white rounded-3xl p-7 sm:p-9 shadow-[0_4px_30px_rgba(0,0,0,0.04)] border border-slate-200/70 space-y-6">
            
            {/* Header: "Log in" + Real "HeadOffice" Location Dropdown */}
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-[26px] font-medium text-slate-800 tracking-tight">
                Log in
              </h2>

              {/* Real Campus / Office Selector Pill Dropdown */}
              <div className="relative">
                <select
                  value={selectedOffice}
                  onChange={(e) => setSelectedOffice(e.target.value)}
                  className="appearance-none bg-[#ECEEF1] hover:bg-[#E2E5EA] text-slate-700 text-xs font-semibold py-2 pl-3.5 pr-8 rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-[#F15A24]/30 transition cursor-pointer"
                >
                  <option value="HeadOffice">HeadOffice</option>
                  <option value="MainCampus">Main Campus (Phagwara)</option>
                  <option value="CampOffice">Camp Office</option>
                  <option value="DistanceEducation">Distance Education</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Error Notification */}
            {errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Success Notification */}
            {successMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-bold animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Real Form Fields matching ums.lpu.in */}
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
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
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
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Cloudflare Security Verification Tile (Exact screenshot match) */}
              <div className="bg-white rounded-xl border border-slate-200/90 p-2.5 px-3 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Success!</span>
                </div>

                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1">
                    <svg className="w-4 h-3 text-[#F36F21]" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96z" />
                    </svg>
                    <span className="text-[10px] font-black tracking-wider uppercase text-slate-700">
                      CLOUDFLARE
                    </span>
                  </div>
                  <div className="text-[8px] text-slate-400 flex items-center gap-1">
                    <span className="hover:underline cursor-pointer">Privacy</span>
                    <span>•</span>
                    <span className="hover:underline cursor-pointer">Help</span>
                  </div>
                </div>
              </div>

              {/* Solid Vibrant Orange Login Button */}
              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl shadow-xs text-sm font-bold text-white bg-[#F15A24] hover:bg-[#D94F1E] active:scale-[0.99] transition cursor-pointer disabled:opacity-50 flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Login</span>
                  )}
                </button>
              </div>

            </form>

          </div>

          {/* Subtext Footer */}
          <div className="text-center text-[11px] text-slate-400">
            Lovely Professional University Management System • Version 2026.1
          </div>

        </div>

      </div>

    </div>
  );
}
