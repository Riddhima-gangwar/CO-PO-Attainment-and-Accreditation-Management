'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { 
  User, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  CheckCircle2, 
  ShieldCheck, 
  AlertCircle, 
  HelpCircle,
  Phone,
  Mail,
  X,
  Award,
  BookOpen,
  Building2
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
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const router = useRouter();

  // Auto-advance presentation slides every 6 seconds (matching real UMS carousel)
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === 0 ? 1 : 0));
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    if (!userId.trim()) {
      setErrorMessage('Please enter your University User ID.');
      setIsLoading(false);
      return;
    }
    if (!password) {
      setErrorMessage('Please enter your Account Password.');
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
        setErrorMessage(data.error || 'Invalid credentials. Please verify your User ID and Password.');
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
      <div className="hidden lg:flex lg:w-1/2 relative bg-[#233876] p-10 xl:p-14 text-white flex-col justify-between overflow-hidden select-none">
        
        {/* Subtle Background Radial Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#2B438E] via-[#233876] to-[#16234F] opacity-95"></div>

        {/* Top Header: Slide Indicator & LPU + Outcome360 Official Logo */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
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
            <div className="flex items-center px-2.5 py-1.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-xs select-none">
              <span className="text-xs font-black tracking-wider text-[#FF7A29]">OUTCOME</span>
              <span className="text-xs font-black tracking-wider text-white">360</span>
            </div>
          </div>

          {/* Carousel Pagination Dots Matching Screenshot ums.lpu.in */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentSlide(0)}
              aria-label="Slide 1"
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                currentSlide === 0 
                  ? 'w-3 h-3 bg-[#FF7A29] shadow-xs' 
                  : 'w-2.5 h-2.5 bg-[#FF7A29]/40 hover:bg-[#FF7A29]/70'
              }`}
            />
            <button
              type="button"
              onClick={() => setCurrentSlide(1)}
              aria-label="Slide 2"
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                currentSlide === 1 
                  ? 'w-3 h-3 bg-[#FF7A29] shadow-xs' 
                  : 'w-2.5 h-2.5 bg-[#FF7A29]/40 hover:bg-[#FF7A29]/70'
              }`}
            />
          </div>
        </div>

        {/* Center Presentation Slides (Dynamic Transition) */}
        <div className="relative z-10 max-w-lg my-auto py-10 space-y-6">
          
          {currentSlide === 0 ? (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/15 backdrop-blur-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Outcome360 OBE Platform • Washington Accord Tier-I</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs uppercase tracking-widest font-black text-[#FF7A29]">
                  Outcome-Based Education System
                </div>
                <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-tight text-white">
                  Outcome360
                  <span className="text-xl xl:text-2xl font-medium text-blue-200 block mt-1">
                    University Management System (UMS)
                  </span>
                </h1>
              </div>

              <p className="text-sm text-blue-100/90 leading-relaxed font-normal">
                <strong className="font-bold text-white">Outcome360</strong> powers digitized Academic &amp; Outcome-Based Education (OBE) Governance. Real-time Course Outcome (CO) &amp; Program Outcome (PO) attainment tracking, multi-section marks ledgers, and automated NBA SAR Criterion 3 compliance.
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
          ) : (
            <div className="space-y-6 animate-in fade-in duration-500">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-bold text-white border border-white/15 backdrop-blur-xs">
                <Award className="w-3.5 h-3.5 text-[#FDBA74]" />
                <span>NAAC A++ Grade • NIRF Top Ranked Institution</span>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs uppercase tracking-widest font-black text-[#FF7A29]">
                  NBA SAR Criterion 3 &amp; Continuous Analytics
                </div>
                <h1 className="text-3xl xl:text-4xl font-black tracking-tight leading-tight text-white">
                  Outcome360 Core Engine
                  <span className="text-xl xl:text-2xl font-medium text-blue-200 block mt-1">
                    Automated Attainment &amp; Audit Matrices
                  </span>
                </h1>
              </div>

              <p className="text-sm text-blue-100/90 leading-relaxed font-normal">
                Unified <strong className="font-bold text-white">Outcome360</strong> evaluation engine powering direct &amp; indirect assessment metrics, multi-tiered course outcome matrices, and automated accreditation audit trails across all departments.
              </p>

              {/* Metric Tiles */}
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
                  <div className="text-3xl font-black text-white tracking-tight leading-none">
                    140+
                  </div>
                  <div className="text-xs text-blue-200 mt-1 font-medium">
                    OBE Accredited Programs
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs shadow-xs">
                  <div className="text-3xl font-black text-[#38BDF8] tracking-tight leading-none">
                    24/7
                  </div>
                  <div className="text-xs text-blue-200 mt-1 font-medium">
                    Cloud Examination Portal
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer info */}
        <div className="relative z-10 text-[11px] text-blue-200/60 font-medium flex items-center justify-between">
          <span>Lovely Professional University • Jalandhar - Delhi G.T. Road, Phagwara, Punjab</span>
          <button 
            type="button" 
            onClick={() => setShowSupportModal(true)}
            className="text-blue-200/80 hover:text-white underline cursor-pointer"
          >
            ICT Support Desk
          </button>
        </div>

      </div>

      {/* ============================================================ */}
      {/* 2. RIGHT SIDE - WARM PEACH CANVAS & EXACT UMS LOGIN FORM CARD */}
      {/* ============================================================ */}
      <div className="flex-1 bg-[#FAF5F2] flex flex-col justify-center items-center px-4 sm:px-8 py-10 min-h-screen">
        
        <div className="w-full max-w-[420px] space-y-5">
          
          {/* ======================================================== */}
          {/* TOP BRANDING: OFFICIAL LPU EMBLEM + UMS LOGO (SCREENSHOT) */}
          {/* ======================================================== */}
          <div className="flex items-center justify-between px-1">
            
            {/* LPU Official Circular Seal from User Logo */}
            <div className="flex items-center">
              <Image 
                src="/lpu-seal.png" 
                alt="Lovely Professional University Seal" 
                width={76} 
                height={76}
                className="w-16 h-16 sm:w-[70px] sm:h-[70px] object-contain drop-shadow-xs"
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
                <div className="flex items-center gap-1.5 leading-tight">
                  <span className="text-[12px] sm:text-[13px] font-black uppercase tracking-[0.12em] text-slate-800">
                    UMS
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold">•</span>
                  <span className="text-[12px] sm:text-[13px] font-black tracking-[0.02em] text-[#F15A24]">
                    Outcome360
                  </span>
                </div>
                <span className="text-[9px] sm:text-[9.5px] font-semibold uppercase tracking-[0.15em] text-slate-500 leading-tight mt-0.5">
                  Outcome-Based Education
                </span>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* FLOATING WHITE LOGIN CARD (100% Real, Clean & Authentic)   */}
          {/* ======================================================== */}
          <div className="bg-white rounded-[28px] p-7 sm:p-9 shadow-[0_4px_30px_rgba(0,0,0,0.04)] border border-slate-200/70 space-y-5">
            
            {/* Header: "Log in" + Real "HeadOffice" Location Dropdown */}
            <div className="flex items-center justify-between pb-1">
              <div>
                <h2 className="text-[26px] font-medium text-slate-800 tracking-tight leading-none">
                  Log in
                </h2>
                <span className="text-[11px] font-bold tracking-wide text-[#F15A24] block mt-1">
                  Outcome360 Academic Portal
                </span>
              </div>

              {/* Real Campus / Office Selector Pill Dropdown */}
              <div className="relative">
                <select
                  value={selectedOffice}
                  onChange={(e) => setSelectedOffice(e.target.value)}
                  className="appearance-none bg-[#ECEEF1] hover:bg-[#E2E5EA] text-slate-700 text-xs font-semibold py-2 pl-3.5 pr-8 rounded-xl border border-slate-200/50 focus:outline-none focus:ring-2 focus:ring-[#F15A24]/30 transition cursor-pointer"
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

              {/* Solid Vibrant Orange Login Button */}
              <div className="pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-3.5 px-4 rounded-xl shadow-[0_4px_12px_rgba(241,90,36,0.25)] hover:shadow-[0_6px_18px_rgba(241,90,36,0.35)] text-sm font-bold text-white bg-[#F15A24] hover:bg-[#D94F1E] active:scale-[0.99] transition cursor-pointer disabled:opacity-50 flex items-center justify-center"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <span>Login</span>
                  )}
                </button>
              </div>

              {/* Trouble Logging In / Help Support Link */}
              <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => setShowSupportModal(true)}
                  className="hover:text-[#F15A24] transition cursor-pointer flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Trouble logging in?</span>
                </button>
                <span className="text-[11px] text-slate-400 select-none">
                  OBE Engine 2026.1
                </span>
              </div>

            </form>

          </div>

          {/* Subtext Footer */}
          <div className="text-center text-[11px] text-slate-500 font-medium">
            Lovely Professional University Management System • <span className="font-bold text-[#F15A24]">Outcome360 OBE Platform</span>
          </div>

        </div>

      </div>

      {/* ============================================================ */}
      {/* 3. UNIVERSITY ICT SUPPORT MODAL (100% Real Institutional Help) */}
      {/* ============================================================ */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#F15A24]" />
                <h3 className="font-bold text-slate-800 text-base">UMS Help &amp; IT Support Desk</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="text-slate-400 hover:text-slate-600 rounded-lg p-1 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              If you have forgotten your password or are facing login issues, please contact your University Department Coordinator or the central ICT Division.
            </p>

            <div className="space-y-2.5 pt-1 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                <Phone className="w-4 h-4 text-[#F15A24] shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800">Helpline Numbers</div>
                  <div className="text-[11px] text-slate-500">01824-517000 / 01824-520000 (Ext. 201)</div>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                <Mail className="w-4 h-4 text-[#F15A24] shrink-0" />
                <div>
                  <div className="font-semibold text-slate-800">Official Support Email</div>
                  <div className="text-[11px] text-slate-500">ums.support@lpu.co.in</div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-semibold text-xs transition cursor-pointer"
              >
                Close Support Information
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
