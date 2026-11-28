'use client';

import React, { useState } from 'react';
import { Mail, Lock, ArrowRight, ShieldCheck, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || 'Authentication failed. Please check your credentials.');
        setIsLoading(false);
        return;
      }

      setSuccessMessage(`Welcome back, ${data.user.fullName}! Redirecting to dashboard...`);
      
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

      setSuccessMessage(`Signed in as ${data.user.fullName}! Loading dashboard...`);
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

  const setQuickCredentials = (userEmail: string) => {
    setEmail(userEmail);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex bg-[#EFF4F8] font-sans text-slate-900">
      {/* Left side - Login Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-6 sm:px-12 lg:flex-none lg:w-[540px] xl:w-[600px] bg-white shadow-xl z-10 border-r border-[#E2E8F0]">
        <div className="mx-auto w-full max-w-sm">
          
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-2xl bg-[#FF7052] flex items-center justify-center shadow-sm text-white font-black text-xl">
              <span>O</span>
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-slate-900 block leading-none">
                Outcome<span className="text-[#FF7052]">360</span>
              </span>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                Lovely Professional University • OBE Portal
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Institutional Sign In
          </h1>
          <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
            Sign in to access Lovely Professional University (LPU) outcome analytics, student CO-PO attainment ledgers, and NBA Tier-I SAR accreditation.
          </p>

          {/* Quick Instant Sign-In Role Badges */}
          <div className="mt-6 p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF7052]" />
                1-Click Instant Demo Login:
              </p>
              <span className="text-[9px] font-bold text-[#FF7052] bg-[#FFF0ED] px-2 py-0.5 rounded-full border border-[#FF7052]/20">
                Single Click
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('HOD')}
                className="p-2 text-left bg-white border border-[#E2E8F0] hover:border-[#FF7052] hover:bg-[#FFF0ED]/40 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#FF7052]">HOD Portal</div>
                <div className="text-[10px] text-slate-500">Dr. Jenkins (CSE/PHY)</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('FACULTY')}
                className="p-2 text-left bg-white border border-[#E2E8F0] hover:border-[#FF7052] hover:bg-[#FFF0ED]/40 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#FF7052]">Faculty Hub</div>
                <div className="text-[10px] text-slate-500">Prof. Chen / Dr. Iyer</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('SUPER_ADMIN')}
                className="p-2 text-left bg-white border border-[#E2E8F0] hover:border-[#FF7052] hover:bg-[#FFF0ED]/40 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#FF7052]">Super Admin</div>
                <div className="text-[10px] text-slate-500">Dr. Mitchell</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('ACCREDITATION_COORDINATOR')}
                className="p-2 text-left bg-white border border-[#E2E8F0] hover:border-[#FF7052] hover:bg-[#FFF0ED]/40 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#FF7052]">Accred. Lead</div>
                <div className="text-[10px] text-slate-500">Dr. Sharma</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('AUDITOR')}
                className="p-2 text-left bg-white border border-[#E2E8F0] hover:border-[#FF7052] hover:bg-[#FFF0ED]/40 rounded-xl transition group cursor-pointer disabled:opacity-50 col-span-2 sm:col-span-1"
              >
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#FF7052]">Auditor</div>
                <div className="text-[10px] text-slate-500">Dr. Vance</div>
              </button>
            </div>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-xs text-red-700 font-medium">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div className="mt-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs text-emerald-800 font-bold">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
              <span>{successMessage}</span>
            </div>
          )}

          <div className="mt-6">
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Institutional Email
                </label>
                <div className="mt-1 relative rounded-xl shadow-2xs">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF7052]/20 focus:border-[#FF7052]"
                    placeholder="e.g. admin@outcome360.edu"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                <div className="mt-1 relative rounded-xl shadow-2xs">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#FF7052]/20 focus:border-[#FF7052]"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl shadow-sm text-xs font-black uppercase tracking-wider text-white bg-[#FF7052] hover:bg-[#F05F40] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#FF7052] disabled:opacity-50 transition cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Authenticating...
                    </>
                  ) : (
                    <>
                      Enter Outcome360
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-500">
              Outcome360 OBE &amp; Accreditation Platform • <strong>studentums.lpu.in</strong>
            </p>
          </div>

        </div>
      </div>

      {/* Right side - Hero Branding Showcase (LPU Coral & Cyan Fluid Theme) */}
      <div className="hidden lg:flex flex-1 relative bg-gradient-to-br from-[#1E293B] via-[#0F172A] to-[#020617] items-center justify-center p-12 text-white overflow-hidden">
        
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#FF7052_1px,transparent_1px)] [background-size:24px_24px]"></div>

        <div className="max-w-lg z-10 space-y-6">
          
          {/* LPU Coral Metric Card with Fluid Cyan Wave */}
          <div className="relative overflow-hidden rounded-3xl bg-[#FF7052] p-7 text-white shadow-xl flex flex-col justify-between min-h-[220px]">
            {/* Fluid Organic Cyan Wave */}
            <div className="absolute top-0 right-0 pointer-events-none select-none">
              <svg width="150" height="150" viewBox="0 0 150 150" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path
                  d="M60 0 C95 30, 90 70, 120 90 C140 105, 150 100, 150 120 L150 0 Z"
                  fill="#38BDF8"
                />
              </svg>
            </div>

            <div className="relative z-10 flex items-center justify-between">
              <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-black backdrop-blur-xs flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-white" />
                NBA Tier-I &amp; NAAC A++
              </span>
            </div>

            <div className="relative z-10 pt-6">
              <div className="text-4xl font-black tracking-tight text-white leading-none">
                8.23 CGPA
              </div>
              <div className="text-xs font-black uppercase tracking-wider text-white/90 mt-2">
                Lovely Professional University • Outcome Management
              </div>
            </div>
          </div>

          <h2 className="text-3xl font-black tracking-tight leading-tight text-white">
            Next-Generation <br />
            Outcome-Based Education Platform.
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            Eliminate fragmented spreadsheets. Streamline syllabus outcome taxonomies, 
            automated direct and indirect attainment calculations, and one-click SAR report compilation.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-2xl font-black text-white">85.6%</div>
              <div className="text-xs text-slate-300 mt-1">Average Program Attainment</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-2xl font-black text-[#38BDF8]">100%</div>
              <div className="text-xs text-slate-300 mt-1">Tamper-Proof Audit Trail</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
