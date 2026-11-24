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

  const instantLogin = async (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPassword(userPass);
    setIsLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password: userPass }),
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

  const setQuickCredentials = (userEmail: string, userPass: string) => {
    setEmail(userEmail);
    setPassword(userPass);
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex bg-[#F8F9F5] font-sans text-[#1A2E26]">
      {/* Left side - Login Form */}
      <div className="flex-1 flex flex-col justify-center py-12 px-6 sm:px-12 lg:flex-none lg:w-[540px] xl:w-[600px] bg-white shadow-xl z-10 border-r border-[#E4ECE7]">
        <div className="mx-auto w-full max-w-sm">
          
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-11 h-11 rounded-full bg-[#0E382F] flex items-center justify-center shadow-md text-white font-black text-xl">
              <span className="text-[#E5A93C]">O</span>
            </div>
            <div>
              <span className="text-2xl font-black tracking-tight text-[#0E382F] block leading-none">
                Outcome<span className="text-[#E5A93C]">360</span>
              </span>
              <span className="text-[10px] font-bold text-[#52665C] uppercase tracking-wider">
                Lovely Professional University • OBE Portal
              </span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-[#0E382F] tracking-tight">
            Institutional Sign In
          </h1>
          <p className="mt-1.5 text-xs text-[#52665C]">
            Sign in to access Lovely Professional University (LPU) outcome analytics, CO-PO attainment, and NBA Tier-I SAR accreditation.
          </p>

          {/* Quick Instant Sign-In Role Badges */}
          <div className="mt-6 p-4 bg-[#F8F9F5] border border-[#E4ECE7] rounded-2xl space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-extrabold text-[#0E382F] uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                1-Click Instant Demo Login:
              </p>
              <span className="text-[9px] font-bold text-[#52665C] bg-[#E8F5EF] text-[#0E382F] px-2 py-0.5 rounded-full">
                Single Click
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('admin@outcome360.edu', 'Admin@123')}
                className="p-2 text-left bg-white border border-[#D5E2DB] hover:border-[#0E382F] hover:bg-[#E8F5EF]/50 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-[#0E382F]">Super Admin</div>
                <div className="text-[10px] text-slate-500">Dr. Mitchell</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('hod.cse@outcome360.edu', 'Hod@123')}
                className="p-2 text-left bg-white border border-[#D5E2DB] hover:border-[#0E382F] hover:bg-[#E8F5EF]/50 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-[#0E382F]">HOD (CSE)</div>
                <div className="text-[10px] text-slate-500">Dr. Jenkins</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('faculty.cse@outcome360.edu', 'Faculty@123')}
                className="p-2 text-left bg-white border border-[#D5E2DB] hover:border-[#0E382F] hover:bg-[#E8F5EF]/50 rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-[#0E382F]">Faculty</div>
                <div className="text-[10px] text-slate-500">Prof. Chen</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('coordinator.obe@outcome360.edu', 'Coord@123')}
                className="p-2 text-left bg-white border border-[#0E382F] bg-[#E8F5EF]/30 hover:bg-[#E8F5EF] rounded-xl transition group cursor-pointer disabled:opacity-50"
              >
                <div className="text-xs font-bold text-[#0E382F]">Accred. Coord</div>
                <div className="text-[10px] text-slate-500">Dr. Sharma</div>
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => instantLogin('auditor@outcome360.edu', 'Auditor@123')}
                className="p-2 text-left bg-white border border-[#D5E2DB] hover:border-[#0E382F] hover:bg-[#E8F5EF]/50 rounded-xl transition group cursor-pointer disabled:opacity-50 col-span-2 sm:col-span-1"
              >
                <div className="text-xs font-bold text-[#0E382F]">Auditor</div>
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
                <label htmlFor="email" className="block text-xs font-bold text-[#0E382F] uppercase tracking-wider">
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
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 focus:border-[#0E382F]"
                    placeholder="e.g. admin@outcome360.edu"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-bold text-[#0E382F] uppercase tracking-wider">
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
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-[#F8F9F5] border border-[#D5E2DB] rounded-xl text-xs placeholder-slate-400 text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 focus:border-[#0E382F]"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex justify-center items-center gap-2 py-3 px-4 rounded-xl shadow-md text-xs font-black uppercase tracking-wider text-white bg-[#0E382F] hover:bg-[#164E41] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#0E382F] disabled:opacity-50 transition transform active:scale-[0.98]"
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

          <div className="mt-8 pt-6 border-t border-[#EEF3F0] text-center">
            <p className="text-[11px] text-[#52665C]">
              Outcome360 OBE & Accreditation Platform • <strong>Version 2.0</strong>
            </p>
          </div>

        </div>
      </div>

      {/* Right side - Hero Branding Showcase (FutureSelector Theme) */}
      <div className="hidden lg:flex flex-1 relative bg-gradient-to-br from-[#0E382F] via-[#0A2922] to-[#081F1A] items-center justify-center p-12 text-white overflow-hidden">
        
        {/* Decorative Grid Lines */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#E5A93C_1px,transparent_1px)] [background-size:24px_24px]"></div>

        <div className="max-w-lg z-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm text-xs font-bold text-[#E5A93C] border border-white/10">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            NBA Tier-I & NAAC Criterion 3 Ready
          </div>

          <h2 className="text-4xl font-black tracking-tight leading-tight">
            Next-Generation <br />
            Outcome-Based Education Management.
          </h2>

          <p className="text-sm text-emerald-100/80 leading-relaxed">
            Eliminate fragmented spreadsheets. Streamline syllabus outcome taxonomies, 
            automated direct and indirect attainment calculations, and one-click SAR report compilation.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-2xl font-black text-white">82.3%</div>
              <div className="text-xs text-emerald-200 mt-1">Average Program Attainment</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm">
              <div className="text-2xl font-black text-[#E5A93C]">100%</div>
              <div className="text-xs text-emerald-200 mt-1">Audit Trail Transparency</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
