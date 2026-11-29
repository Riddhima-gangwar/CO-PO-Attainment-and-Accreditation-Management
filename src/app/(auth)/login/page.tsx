'use client';

import React, { useState, useEffect } from 'react';
import { 
  User, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  Sparkles,
  GraduationCap,
  Layers,
  Award
} from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [userId, setUserId] = useState('admin@outcome360.edu');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedOffice, setSelectedOffice] = useState<'HeadOffice' | 'Faculty' | 'HOD' | 'Accreditation' | 'Auditor'>('HeadOffice');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [activeSlide, setActiveSlide] = useState(0);
  const router = useRouter();

  const slides = [
    {
      tag: 'NBA Tier-I & NAAC A++ Accredited',
      title: 'University Management System',
      subtitle: 'Outcome-Based Education (OBE) & Washington Accord SAR Automation',
      metric1: '8.23',
      label1: 'Institutional CGPA Benchmark',
      metric2: '100%',
      label2: 'NBA Washington Accord Tier-I'
    },
    {
      tag: 'Real-Time Academic Governance',
      title: 'Automated Attainment Studio',
      subtitle: 'Direct (80%) + Indirect (20%) Course Outcomes & Program Rollups',
      metric1: '85.6%',
      label1: 'Average Student CO Attainment',
      metric2: 'SHA-256',
      label2: 'Cryptographic Compliance Seal'
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    const emailToSubmit = userId.includes('@') ? userId.trim() : `${userId.trim().toLowerCase()}@outcome360.edu`;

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
    <div className="min-h-screen flex flex-col lg:flex-row font-sans selection:bg-[#FFE3D4] selection:text-[#F15A24]">
      
      {/* ============================================================ */}
      {/* 1. LEFT SIDE - DEEP UNIVERSITY BLUE (ums.lpu.in EXACT SLIDE) */}
      {/* ============================================================ */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#233876] p-10 xl:p-14 text-white flex-col justify-between overflow-hidden">
        
        {/* Subtle Background Radial Depth */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#2F4A9E] via-[#233876] to-[#1A2A59] opacity-90"></div>

        {/* Top Header: Slide Indicator & Dots */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white/80 tracking-wide flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#38BDF8]" />
              Slide {activeSlide + 1}
            </span>
          </div>

          {/* Carousel Pagination Dots Matching Screenshot */}
          <div className="flex items-center gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveSlide(idx)}
                className={`transition-all rounded-full cursor-pointer ${
                  activeSlide === idx 
                    ? 'w-3 h-3 bg-[#FF7A29]' 
                    : 'w-2.5 h-2.5 bg-[#FF7A29]/40 hover:bg-[#FF7A29]/70'
                }`}
                title={`Go to slide ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Dynamic Presentation Content */}
        <div className="relative z-10 max-w-lg my-auto py-10 space-y-6 animate-in fade-in duration-300">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/15 backdrop-blur-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{slides[activeSlide].tag}</span>
          </div>

          <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-snug text-white">
            {slides[activeSlide].title}
          </h1>

          <p className="text-sm text-blue-100/80 leading-relaxed font-normal">
            {slides[activeSlide].subtitle}. Centralized university academic portal providing real-time outcome metrics, multi-section continuous evaluation, and tamper-evident SHA-256 sealed SAR dossiers.
          </p>

          {/* Metric Tiles */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
              <div className="text-3xl font-black text-white tracking-tight leading-none">
                {slides[activeSlide].metric1}
              </div>
              <div className="text-xs text-blue-200 mt-1 font-medium">
                {slides[activeSlide].label1}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
              <div className="text-3xl font-black text-[#38BDF8] tracking-tight leading-none">
                {slides[activeSlide].metric2}
              </div>
              <div className="text-xs text-blue-200 mt-1 font-medium">
                {slides[activeSlide].label2}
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
        
        <div className="w-full max-w-[440px] space-y-6">
          
          {/* ======================================================== */}
          {/* TOP BRANDING: CIRCULAR LPU SEAL + MORTARBOARD UMS LOGO    */}
          {/* ======================================================== */}
          <div className="flex items-center justify-between px-2 pt-2">
            
            {/* Authentic Circular LPU University Emblem */}
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-full border-2 border-slate-900 bg-white flex items-center justify-center p-0.5 shadow-xs shrink-0 select-none">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  {/* Outer circle */}
                  <circle cx="50" cy="50" r="48" fill="#FFF" stroke="#1E293B" strokeWidth="2.5" />
                  <circle cx="50" cy="50" r="39" fill="none" stroke="#1E293B" strokeWidth="1" />
                  
                  {/* Circular Text Path for LPU */}
                  <path id="circleTextTop" d="M 18,50 A 32,32 0 0,1 82,50" fill="none" />
                  <path id="circleTextBottom" d="M 82,50 A 32,32 0 0,1 18,50" fill="none" />
                  <text fontSize="7" fontWeight="bold" fill="#1E293B" letterSpacing="0.8">
                    <textPath href="#circleTextTop" startOffset="50%" textAnchor="middle">
                      LOVELY PROFESSIONAL
                    </textPath>
                  </text>
                  <text fontSize="6.5" fontWeight="bold" fill="#1E293B" letterSpacing="0.8">
                    <textPath href="#circleTextBottom" startOffset="50%" textAnchor="middle">
                      PUNJAB (INDIA)
                    </textPath>
                  </text>

                  {/* Radiating Sunburst Rays (Alternating Orange & Black) */}
                  <g transform="translate(50,50)">
                    <path d="M0,0 L-6,-22 L6,-22 Z" fill="#F15A24" />
                    <path d="M0,0 L6,-22 L16,-18 Z" fill="#1E293B" />
                    <path d="M0,0 L16,-18 L22,-9 Z" fill="#F15A24" />
                    <path d="M0,0 L22,-9 L23,1 Z" fill="#1E293B" />
                    <path d="M0,0 L23,1 L19,11 Z" fill="#F15A24" />
                    <path d="M0,0 L-6,-22 L-16,-18 Z" fill="#1E293B" />
                    <path d="M0,0 L-16,-18 L-22,-9 Z" fill="#F15A24" />
                    <path d="M0,0 L-22,-9 L-23,1 Z" fill="#1E293B" />
                    <path d="M0,0 L-23,1 L-19,11 Z" fill="#F15A24" />
                  </g>
                  {/* Central Core Emblem */}
                  <circle cx="50" cy="50" r="11" fill="#FFF" stroke="#1E293B" strokeWidth="1.5" />
                  <circle cx="50" cy="50" r="6" fill="#F15A24" />
                </svg>
              </div>
            </div>

            {/* UMS Brandmark with Mortarboard Graduation Cap over U */}
            <div className="flex items-center gap-3">
              <div className="relative flex items-center">
                {/* Mortarboard Graduation Cap perched over U */}
                <div className="absolute -top-3.5 -left-1.5 text-[#F15A24]">
                  <GraduationCap className="w-6 h-6 fill-[#F15A24] text-slate-900 stroke-[1.8]" />
                </div>
                <span className="text-[34px] font-black tracking-tight text-slate-900 leading-none pl-1 select-none">
                  UMS
                </span>
              </div>

              {/* Vertical Divider & Stacked Text */}
              <div className="border-l-2 border-slate-300 pl-3 flex flex-col justify-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-800 leading-tight">
                  University
                </span>
                <span className="text-[9px] font-medium uppercase tracking-[0.18em] text-slate-500 leading-tight mt-0.5">
                  Management System
                </span>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* FLOATING WHITE LOGIN CARD (Exact Reproduction)            */}
          {/* ======================================================== */}
          <div className="bg-white rounded-3xl p-7 sm:p-9 shadow-[0_4px_25px_rgba(0,0,0,0.05)] border border-slate-200/80 space-y-6">
            
            {/* Header: "Log in" + Dropdown Selector ("HeadOffice") */}
            <div className="flex items-center justify-between pb-1">
              <h2 className="text-2xl font-semibold text-slate-800 tracking-tight">
                Log in
              </h2>

              {/* Office Selector Pill Dropdown */}
              <div className="relative">
                <select
                  value={selectedOffice}
                  onChange={(e) => handleOfficeChange(e.target.value as any)}
                  className="appearance-none bg-[#F3F4F6] hover:bg-[#EAECEF] text-slate-700 text-xs font-semibold py-2 pl-3.5 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#F15A24]/30 transition cursor-pointer"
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
                    title={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Cloudflare Verification Widget (Exact screenshot reproduction) */}
              <div className="bg-white rounded-xl border border-slate-200 p-2.5 px-3 flex items-center justify-between shadow-2xs">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white">
                    <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800">Success!</span>
                </div>

                <div className="flex flex-col items-end">
                  <div className="flex items-center gap-1">
                    {/* Cloudflare Orange Cloud Graphic */}
                    <div className="w-4 h-2.5 rounded-sm bg-[#F36F21]"></div>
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

            {/* Quick 1-Click Persona Testing Chips */}
            <div className="pt-2 border-t border-slate-100">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#F15A24]" />
                1-Click Quick Demo Login:
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => instantLogin('HOD')}
                  className="p-2 text-left rounded-xl bg-[#FAF5F2] hover:bg-[#FFEADB] border border-[#F15A24]/20 transition cursor-pointer text-xs"
                >
                  <div className="font-bold text-slate-800">HOD Office</div>
                  <div className="text-[10px] text-slate-500">Dr. Sarah Jenkins</div>
                </button>
                <button
                  type="button"
                  onClick={() => instantLogin('FACULTY')}
                  className="p-2 text-left rounded-xl bg-[#FAF5F2] hover:bg-[#FFEADB] border border-[#F15A24]/20 transition cursor-pointer text-xs"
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
                  <div className="text-[10px] text-slate-500">Dr. Mitchell</div>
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

          {/* Subtext Footer */}
          <div className="text-center text-[11px] text-slate-400">
            Lovely Professional University Management System • Version 2026.1
          </div>

        </div>

      </div>

    </div>
  );
}
