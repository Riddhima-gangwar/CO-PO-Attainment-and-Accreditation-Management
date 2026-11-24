'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Home,
  BookOpen, 
  PieChart, 
  BarChart4, 
  ShieldCheck, 
  FileText, 
  LogOut, 
  Menu, 
  X, 
  ChevronDown,
  Building2,
  FolderTree,
  Users,
  Settings as SettingsIcon,
  Sparkles,
  Layers,
  FileCheck,
  ClipboardList,
  PenTool,
  Calendar,
  ExternalLink
} from 'lucide-react';

interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  institution?: { id: string; name: string; code: string } | null;
  department?: { id: string; name: string; code: string } | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  section?: string;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

function getUserDisplayName(fullName?: string): string {
  if (!fullName) return 'User';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  if (parts[0] === 'Dr.' || parts[0] === 'Prof.') {
    return `${parts[0]} ${parts[parts.length - 1]}`;
  }
  return parts.slice(0, 2).join(' ');
}

function getUserInitials(fullName?: string): string {
  if (!fullName) return 'U';
  const clean = fullName.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s*/i, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'U';
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [selectedTerm] = useState('AY 2026-27 (Odd)');

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error('Session check failed', err);
      }
    }
    checkAuth();
  }, [router]);

  // Close menus on route change
  useEffect(() => {
    setIsMobileNavOpen(false);
    setIsUserMenuOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } catch (err) {
      console.error('Logout error', err);
      router.push('/login');
    }
  };

  const userRole = currentUser?.role || 'SUPER_ADMIN';

  // Role Configuration: Color theme, title, and dashboard target
  const getRoleConfig = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'INSTITUTION_ADMIN':
        return {
          title: 'Super Admin',
          badgeBg: 'bg-[#E5A93C]/15',
          badgeText: 'text-[#B8801C]',
          border: 'border-[#E5A93C]/30',
          dashboardHref: '/admin/dashboard',
          dashboardLabel: 'Executive Dashboard',
        };
      case 'HOD':
        return {
          title: 'HOD (SCSE)',
          badgeBg: 'bg-[#0E382F]/10',
          badgeText: 'text-[#0E382F]',
          border: 'border-[#0E382F]/20',
          dashboardHref: '/hod/dashboard',
          dashboardLabel: 'HOD Department Hub',
        };
      case 'FACULTY':
        return {
          title: 'Faculty Instructor',
          badgeBg: 'bg-emerald-500/10',
          badgeText: 'text-emerald-700',
          border: 'border-emerald-500/20',
          dashboardHref: '/faculty/dashboard',
          dashboardLabel: 'Faculty Course Hub',
        };
      case 'ACCREDITATION_COORDINATOR':
      case 'PROGRAM_COORDINATOR':
        return {
          title: 'Accreditation Lead',
          badgeBg: 'bg-[#E8F5EF]',
          badgeText: 'text-[#0E382F]',
          border: 'border-[#0E382F]/25',
          dashboardHref: '/accreditation/dashboard',
          dashboardLabel: 'NBA Tier-I SAR Hub',
        };
      case 'AUDITOR':
        return {
          title: 'Academic Auditor',
          badgeBg: 'bg-purple-500/10',
          badgeText: 'text-purple-700',
          border: 'border-purple-500/20',
          dashboardHref: '/auditor/dashboard',
          dashboardLabel: 'Auditor Compliance Hub',
        };
      default:
        return {
          title: 'Outcome360 User',
          badgeBg: 'bg-slate-100',
          badgeText: 'text-slate-700',
          border: 'border-slate-200',
          dashboardHref: '/dashboard',
          dashboardLabel: 'Main Dashboard',
        };
    }
  };

  const roleConfig = getRoleConfig(userRole);

  // Dynamic role-specific menu sections
  const getRoleMenuSections = (role: string): NavSection[] => {
    const primarySection: NavSection = {
      title: 'WORKSPACE',
      items: [
        {
          href: roleConfig.dashboardHref,
          label: roleConfig.dashboardLabel,
          icon: Home,
          badge: 'Active',
          section: 'Workspace',
        },
      ],
    };

    let academicSection: NavSection;
    let adminSection: NavSection;

    if (role === 'SUPER_ADMIN' || role === 'INSTITUTION_ADMIN') {
      academicSection = {
        title: 'OUTCOME OPERATIONS',
        items: [
          { href: '/courses', label: 'Curriculum & Syllabi', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'CO-PO Matrix', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Student Marks Ledger', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Attainment Engine', icon: BarChart4, section: 'Academics' },
          { href: '/accreditation', label: 'NBA Accreditation Hub', icon: ShieldCheck, section: 'Academics' },
          { href: '/reports', label: 'Institutional Reports', icon: FileText, section: 'Academics' },
        ],
      };
      adminSection = {
        title: 'GOVERNANCE & AUDIT',
        items: [
          { href: '/departments', label: 'Schools & Depts', icon: FolderTree, section: 'Governance' },
          { href: '/users', label: 'User Admin', icon: Users, section: 'Governance' },
          { href: '/settings', label: 'System Security', icon: SettingsIcon, section: 'Governance' },
        ],
      };
    } else if (role === 'HOD') {
      academicSection = {
        title: 'DEPARTMENT OBE',
        items: [
          { href: '/courses', label: 'Department Courses', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'CO-PO Articulation Matrix', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessments', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Student Marks Ledger', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Attainment Analytics', icon: BarChart4, section: 'Academics' },
          { href: '/accreditation', label: 'NBA SAR Criterion 3', icon: ShieldCheck, section: 'Academics' },
          { href: '/reports', label: 'Department Reports & SAR', icon: FileText, section: 'Academics' },
        ],
      };
      adminSection = {
        title: 'DEPARTMENT GOVERNANCE',
        items: [
          { href: '/departments', label: 'Faculty & Workload', icon: Users, section: 'Governance' },
          { href: '/settings', label: 'Audit Records', icon: FileCheck, section: 'Governance' },
        ],
      };
    } else if (role === 'FACULTY') {
      academicSection = {
        title: 'MY COURSE OBE',
        items: [
          { href: '/courses', label: 'My Assigned Courses', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'CO-PO Matrix', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'CIE & SEE Blueprints', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Student Marks Ledger', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Course Attainment', icon: BarChart4, section: 'Academics' },
          { href: '/reports', label: 'Course Dossier (B.3.1.1)', icon: FileText, section: 'Academics' },
        ],
      };
      adminSection = {
        title: 'COMPLIANCE',
        items: [
          { href: '/accreditation', label: 'NBA Evidence', icon: ShieldCheck, section: 'Governance' },
          { href: '/settings', label: 'Profile & Settings', icon: SettingsIcon, section: 'Governance' },
        ],
      };
    } else if (role === 'ACCREDITATION_COORDINATOR' || role === 'PROGRAM_COORDINATOR') {
      academicSection = {
        title: 'ACCREDITATION MANAGEMENT',
        items: [
          { href: '/accreditation', label: 'NBA Tier-I Criteria 1-10', icon: ShieldCheck, section: 'Academics' },
          { href: '/courses', label: 'Academic Regs & COs', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'PO/PSO Rollup Matrix', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Marks Completeness', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Attainment Engine', icon: BarChart4, section: 'Academics' },
          { href: '/reports', label: 'SAR Compliance Dossiers', icon: FileText, section: 'Academics' },
        ],
      };
      adminSection = {
        title: 'EVIDENCE REPOSITORY',
        items: [
          { href: '/accreditation/evidence', label: 'Digital Evidence Vault', icon: FileCheck, section: 'Governance' },
          { href: '/settings', label: 'Accreditation Cycles', icon: SettingsIcon, section: 'Governance' },
        ],
      };
    } else {
      // AUDITOR
      academicSection = {
        title: 'INSPECTION & VERIFICATION',
        items: [
          { href: '/courses', label: 'Syllabus & Taxonomy', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'Mapping Audit Trail', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Marks Ledger Audit', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Attainment Hash Verifier', icon: BarChart4, section: 'Academics' },
          { href: '/accreditation', label: 'Criterion Compliance Proofs', icon: ShieldCheck, section: 'Academics' },
          { href: '/reports', label: 'Audit Observations & Logs', icon: FileText, section: 'Academics' },
        ],
      };
      adminSection = {
        title: 'AUDIT LOGS',
        items: [
          { href: '/settings', label: 'Cryptographic Audit Trail', icon: SettingsIcon, section: 'Governance' },
        ],
      };
    }

    return [primarySection, academicSection, adminSection];
  };

  const navSections = getRoleMenuSections(userRole);
  const allNavItems = navSections.flatMap((s) => s.items);

  const isLinkActive = (href: string) => {
    if (href === pathname) return true;
    if (href !== '/dashboard' && href !== roleConfig.dashboardHref && pathname.startsWith(href)) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F8F9F5] text-[#1A2E26] flex flex-col font-sans selection:bg-[#E8F5EF] selection:text-[#0E382F]">
      
      {/* ============================================================ */}
      {/* 1. TOP STICKY HEADER & MODERN NAVIGATION BAR                */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2ECE7] shadow-xs">
        
        {/* Tier 1: Brand Logo + Institution + Quick Profile Controls */}
        <div className="px-4 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          <div className="flex items-center justify-between h-16">
            
            {/* Left: Brand Identity & Institution Badge */}
            <div className="flex items-center gap-3 sm:gap-5">
              
              {/* Mobile Hamburger Menu Toggle */}
              <button
                onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                className="lg:hidden p-2 rounded-xl border border-[#D5E2DB] text-[#0E382F] hover:bg-[#F2F6F3] transition focus:outline-none focus:ring-2 focus:ring-[#0E382F]/20 cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* Outcome360 Brand Link */}
              <Link href={roleConfig.dashboardHref} className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-xl bg-[#0E382F] flex items-center justify-center text-white font-black text-base shadow-sm group-hover:scale-105 transition transform">
                  <span className="text-[#E5A93C]">O</span>
                </div>
                <div className="flex flex-col">
                  <div className="text-lg font-black tracking-tight text-[#0E382F] leading-none">
                    Outcome<span className="text-[#E5A93C]">360</span>
                  </div>
                  <span className="text-[8px] font-extrabold tracking-wider text-[#52665C] uppercase mt-0.5">
                    OBE &amp; NBA Tier-I
                  </span>
                </div>
              </Link>

              {/* LPU Institutional Banner (Visible on Tablet/Desktop) */}
              <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-xl bg-[#F8F9F5] border border-[#E4ECE7] text-[11px] font-bold text-[#0E382F]">
                <Building2 className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
                <span className="truncate">Lovely Professional University</span>
                <span className="text-slate-300">•</span>
                <span className="text-[#52665C] font-semibold text-[10px] hidden md:inline">
                  School of Computer Science &amp; Engineering (SCSE)
                </span>
                <span className="text-[#52665C] font-semibold text-[10px] md:hidden">
                  SCSE
                </span>
              </div>
            </div>

            {/* Right: Academic Term + Role Badge + User Dropdown */}
            <div className="flex items-center gap-2.5 sm:gap-3.5">
              
              {/* Active Term Pill */}
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#F8F9F5] border border-[#E4ECE7] text-xs font-bold text-[#52665C]">
                <Calendar className="w-3.5 h-3.5 text-[#0E382F]" />
                <span className="text-[#0E382F] font-black">{selectedTerm}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>

              {/* Role Indicator Pill */}
              <div className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}>
                <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                <span>{roleConfig.title}</span>
              </div>

              {/* User Avatar Menu Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-[#D5E2DB] hover:border-[#0E382F] bg-white transition shadow-2xs cursor-pointer focus:outline-none"
                  aria-expanded={isUserMenuOpen}
                >
                  <div className="w-7 h-7 rounded-lg bg-[#0E382F] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {getUserInitials(currentUser?.fullName || 'Arthur Mitchell')}
                  </div>
                  <span className="text-xs font-black text-[#0E382F] hidden sm:inline-block max-w-[130px] truncate">
                    {getUserDisplayName(currentUser?.fullName || 'Dr. Arthur Mitchell')}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isUserMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown Sheet */}
                {isUserMenuOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setIsUserMenuOpen(false)} 
                    />
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E3ECE7] shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-3 border-b border-[#EEF3F0]">
                        <p className="text-xs font-black text-[#0E382F]">
                          {currentUser?.fullName || 'Dr. Arthur Mitchell'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {currentUser?.email || 'admin@outcome360.edu'}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E8F5EF] text-[#0E382F] border border-[#0E382F]/15">
                          {roleConfig.title}
                        </div>
                      </div>
                      
                      <div className="py-1">
                        <Link
                          href={roleConfig.dashboardHref}
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-semibold"
                        >
                          <Home className="w-4 h-4 text-[#5A6D65]" />
                          <span>My Role Dashboard</span>
                        </Link>
                        <Link
                          href="/dashboard"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-medium"
                        >
                          <Layers className="w-4 h-4 text-[#5A6D65]" />
                          <span>Institution Overview</span>
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-medium"
                        >
                          <SettingsIcon className="w-4 h-4 text-[#5A6D65]" />
                          <span>Account Settings</span>
                        </Link>
                      </div>

                      <div className="border-t border-[#EEF3F0] pt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-xl font-bold transition cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Sign Out Session</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

            </div>

          </div>
        </div>

        {/* Tier 2: Desktop Horizontal Navigation Bar (Full Width, Zero Squeeze) */}
        <div className="hidden lg:block border-t border-[#EEF3F0] bg-[#FAFBF9]">
          <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1.5">
              {allNavItems.map((item) => {
                const active = isLinkActive(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      active
                        ? 'bg-[#0E382F] text-white shadow-xs'
                        : 'text-[#41554C] hover:bg-white hover:text-[#0E382F] hover:shadow-2xs border border-transparent hover:border-[#E2ECE7]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 transition ${active ? 'text-[#E5A93C]' : 'text-[#73887E] group-hover:text-[#0E382F]'}`} />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-md ${
                        active 
                          ? 'bg-white/20 text-white' 
                          : 'bg-[#E8F5EF] text-[#0E382F]'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* ============================================================ */}
        {/* MOBILE NAVIGATION DRAWER & SLIDE-DOWN MENU                   */}
        {/* ============================================================ */}
        {isMobileNavOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex flex-col bg-white animate-in slide-in-from-top duration-200">
            {/* Mobile Header Bar */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EEF3F0] bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#0E382F] flex items-center justify-center text-white font-black text-sm">
                  <span className="text-[#E5A93C]">O</span>
                </div>
                <div>
                  <div className="text-base font-black text-[#0E382F]">Outcome<span className="text-[#E5A93C]">360</span></div>
                  <div className="text-[9px] font-bold text-[#52665C]">Lovely Professional University</div>
                </div>
              </div>

              <button
                onClick={() => setIsMobileNavOpen(false)}
                className="p-2 rounded-xl text-[#0E382F] hover:bg-[#F2F6F3] border border-[#D5E2DB]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Profile Mini Bar */}
            <div className="p-4 bg-[#FAFBF9] border-b border-[#EEF3F0] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#0E382F] text-white flex items-center justify-center font-black text-xs">
                  {getUserInitials(currentUser?.fullName || 'Arthur Mitchell')}
                </div>
                <div>
                  <div className="text-xs font-black text-[#0E382F]">
                    {currentUser?.fullName || 'Dr. Arthur Mitchell'}
                  </div>
                  <div className="text-[10px] text-slate-500">{currentUser?.email}</div>
                </div>
              </div>

              <span className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}>
                {roleConfig.title}
              </span>
            </div>

            {/* Term indicator in mobile */}
            <div className="px-5 py-2.5 bg-[#F8F9F5] border-b border-[#EEF3F0] flex items-center justify-between text-xs font-bold text-[#52665C]">
              <span>Active Semester Term:</span>
              <span className="text-[#0E382F] font-black">{selectedTerm}</span>
            </div>

            {/* Scrollable Nav Sections */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
              {navSections.map((section, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="px-3 text-[10px] font-black tracking-wider uppercase text-[#73887E]">
                    {section.title}
                  </div>
                  <div className="space-y-1">
                    {section.items.map((item) => {
                      const active = isLinkActive(item.href);
                      const Icon = item.icon;

                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsMobileNavOpen(false)}
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                            active
                              ? 'bg-[#0E382F] text-white shadow-xs'
                              : 'text-[#41554C] hover:bg-[#F2F6F3] hover:text-[#0E382F]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E5A93C]' : 'text-[#73887E]'}`} />
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                              active 
                                ? 'bg-white/20 text-white' 
                                : 'bg-[#E8F5EF] text-[#0E382F]'
                            }`}>
                              {item.badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Mobile Footer Sign Out */}
            <div className="p-4 border-t border-[#EEF3F0] bg-white">
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-red-50 text-red-700 text-xs font-bold hover:bg-red-100 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out of Outcome360</span>
              </button>
            </div>
          </div>
        )}

      </header>

      {/* ============================================================ */}
      {/* 2. EXPANDED FULL-WIDTH CONTENT AREA (Zero Sidebar Squeeze)   */}
      {/* ============================================================ */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* ============================================================ */}
      {/* 3. LIGHTWEIGHT INSTITUTIONAL FOOTER                          */}
      {/* ============================================================ */}
      <footer className="border-t border-[#E4ECE7] bg-white py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-[#52665C]">
          <div className="flex items-center gap-2 font-bold text-[#0E382F]">
            <Building2 className="w-3.5 h-3.5 text-[#E5A93C]" />
            <span>Lovely Professional University</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-[#52665C]">School of Computer Science &amp; Engineering</span>
          </div>
          <div className="text-[11px] font-medium text-slate-500">
            Outcome360 OBE &amp; NBA Tier-I Washington Accord Accreditation Platform • AY 2026-27
          </div>
        </div>
      </footer>

    </div>
  );
}
