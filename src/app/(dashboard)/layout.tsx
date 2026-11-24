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
  ChevronRight,
  Building2,
  FolderTree,
  Users,
  Settings as SettingsIcon,
  Sparkles,
  Award,
  Bell,
  CheckCircle2,
  AlertCircle,
  Eye,
  GraduationCap,
  Layers,
  FileCheck,
  ClipboardList,
  PenTool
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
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

  // Dynamic role-specific menu sections (Option A: Shared Sidebar with Role-Specific Menus)
  const getRoleMenuSections = (role: string): NavSection[] => {
    // 1. Primary Hub Section (Custom for each role)
    const primarySection: NavSection = {
      title: 'WORKSPACE',
      items: [
        {
          href: roleConfig.dashboardHref,
          label: roleConfig.dashboardLabel,
          icon: Home,
          badge: 'Active',
        },
      ],
    };

    // 2. OBE & Curriculum Operations (Tailored for each role)
    let academicSection: NavSection;
    let adminSection: NavSection;

    if (role === 'SUPER_ADMIN' || role === 'INSTITUTION_ADMIN') {
      academicSection = {
        title: 'OUTCOME OPERATIONS',
        items: [
          { href: '/courses', label: 'Curriculum & Syllabi', icon: BookOpen },
          { href: '/co-po-mapping', label: 'CO-PO Matrix Oversight', icon: PieChart },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList },
          { href: '/student-marks', label: 'Student Marks Ledger', icon: PenTool },
          { href: '/co-attainment', label: 'Attainment Engine', icon: BarChart4 },
          { href: '/accreditation', label: 'NBA Accreditation Hub', icon: ShieldCheck },
          { href: '/reports', label: 'Institutional Reports', icon: FileText },
        ],
      };
      adminSection = {
        title: 'GOVERNANCE & AUDIT',
        items: [
          { href: '/departments', label: 'Schools & Departments', icon: FolderTree },
          { href: '/users', label: 'User Administration', icon: Users },
          { href: '/settings', label: 'System Security & Logs', icon: SettingsIcon },
        ],
      };
    } else if (role === 'HOD') {
      academicSection = {
        title: 'DEPARTMENT OBE',
        items: [
          { href: '/courses', label: 'Department Courses', icon: BookOpen },
          { href: '/co-po-mapping', label: 'CO-PO Articulation Matrix', icon: PieChart },
          { href: '/assessments', label: 'Department Assessments', icon: ClipboardList },
          { href: '/student-marks', label: 'Marks Ledger Oversight', icon: PenTool },
          { href: '/co-attainment', label: 'Attainment Analytics', icon: BarChart4 },
          { href: '/accreditation', label: 'SAR Criterion 3 Matrix', icon: ShieldCheck },
          { href: '/reports', label: 'Department Reports & SAR', icon: FileText },
        ],
      };
      adminSection = {
        title: 'DEPARTMENT GOVERNANCE',
        items: [
          { href: '/departments', label: 'Faculty & Workload', icon: Users },
          { href: '/settings', label: 'Audit Records', icon: FileCheck },
        ],
      };
    } else if (role === 'FACULTY') {
      academicSection = {
        title: 'MY COURSE OBE',
        items: [
          { href: '/courses', label: 'My Assigned Courses', icon: BookOpen },
          { href: '/co-po-mapping', label: 'CO-PO Articulation Matrix', icon: PieChart },
          { href: '/assessments', label: 'CIE & SEE Blueprints', icon: ClipboardList },
          { href: '/student-marks', label: 'Student Marks Ledger', icon: PenTool },
          { href: '/co-attainment', label: 'Direct & Indirect Attainment', icon: BarChart4 },
          { href: '/reports', label: 'Course Dossier (B.3.1.1)', icon: FileText },
        ],
      };
      adminSection = {
        title: 'COMPLIANCE',
        items: [
          { href: '/accreditation', label: 'NBA Assessment Evidence', icon: ShieldCheck },
          { href: '/settings', label: 'My Profile & Preferences', icon: SettingsIcon },
        ],
      };
    } else if (role === 'ACCREDITATION_COORDINATOR' || role === 'PROGRAM_COORDINATOR') {
      academicSection = {
        title: 'ACCREDITATION MANAGEMENT',
        items: [
          { href: '/accreditation', label: 'NBA Tier-I Criteria 1-10', icon: ShieldCheck },
          { href: '/courses', label: 'Academic Regulations & COs', icon: BookOpen },
          { href: '/co-po-mapping', label: 'PO/PSO Rollup Matrix', icon: PieChart },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList },
          { href: '/student-marks', label: 'Marks Completeness', icon: PenTool },
          { href: '/co-attainment', label: 'Attainment Engine', icon: BarChart4 },
          { href: '/reports', label: 'SAR Compliance Dossiers', icon: FileText },
        ],
      };
      adminSection = {
        title: 'EVIDENCE REPOSITORY',
        items: [
          { href: '/accreditation/evidence', label: 'Digital Evidence Vault', icon: FileCheck },
          { href: '/settings', label: 'Accreditation Cycles', icon: SettingsIcon },
        ],
      };
    } else {
      // AUDITOR (Read-Only)
      academicSection = {
        title: 'INSPECTION & VERIFICATION',
        items: [
          { href: '/courses', label: 'Syllabus & CO Taxonomy', icon: BookOpen },
          { href: '/co-po-mapping', label: 'Mapping Audit Trail', icon: PieChart },
          { href: '/assessments', label: 'Assessment Blueprints', icon: ClipboardList },
          { href: '/student-marks', label: 'Marks Ledger Audit', icon: PenTool },
          { href: '/co-attainment', label: 'Attainment Hash Verifier', icon: BarChart4 },
          { href: '/accreditation', label: 'Criterion Compliance Proofs', icon: ShieldCheck },
          { href: '/reports', label: 'Audit Observations & Logs', icon: FileText },
        ],
      };
      adminSection = {
        title: 'AUDIT LOGS',
        items: [
          { href: '/settings', label: 'Cryptographic Audit Trail', icon: SettingsIcon },
        ],
      };
    }

    return [primarySection, academicSection, adminSection];
  };

  const navSections = getRoleMenuSections(userRole);

  const isLinkActive = (href: string) => {
    if (href === pathname) return true;
    if (href !== '/dashboard' && href !== roleConfig.dashboardHref && pathname.startsWith(href)) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-screen bg-[#F8F9F5] text-[#1A2E26] flex font-sans selection:bg-[#E8F5EF] selection:text-[#0E382F]">
      
      {/* ============================================================ */}
      {/* 1. SHARED SIDEBAR NAVIGATION (Desktop & Mobile Slide-Over)   */}
      {/* ============================================================ */}
      
      {/* Mobile Backdrop */}
      {isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)} 
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Main Sidebar Component */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-white border-r border-[#E2ECE7] flex flex-col justify-between transition-transform duration-200 ease-in-out shadow-xs lg:shadow-none ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col h-full overflow-hidden">
          
          {/* A. Sidebar Header: Brand + Institutional Context */}
          <div className="p-5 border-b border-[#EEF3F0]">
            <div className="flex items-center justify-between">
              <Link href={roleConfig.dashboardHref} className="flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-2xl bg-[#0E382F] flex items-center justify-center text-white font-black text-lg shadow-sm group-hover:scale-105 transition transform">
                  <span className="text-[#E5A93C]">O</span>
                </div>
                <div className="flex flex-col">
                  <div className="text-xl font-black tracking-tight text-[#0E382F] leading-none">
                    Outcome<span className="text-[#E5A93C]">360</span>
                  </div>
                  <span className="text-[9px] font-extrabold tracking-wider text-[#52665C] uppercase mt-1">
                    OBE & Accreditation
                  </span>
                </div>
              </Link>
              
              {/* Close Mobile Sidebar button */}
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-xl hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Institution Tagline */}
            <div className="mt-3.5 px-3 py-1.5 rounded-xl bg-[#F8F9F5] border border-[#E4ECE7] flex items-center gap-2 text-[11px] font-bold text-[#0E382F]">
              <Building2 className="w-3.5 h-3.5 text-[#E5A93C] shrink-0" />
              <span className="truncate">Lovely Professional University</span>
            </div>
          </div>

          {/* B. User Profile Card in Sidebar */}
          <div className="px-5 py-3.5 bg-[#FAFBF9] border-b border-[#EEF3F0]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0E382F] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-2xs">
                {getUserInitials(currentUser?.fullName || 'Arthur Mitchell')}
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-xs font-black text-[#0E382F] truncate">
                  {currentUser?.fullName || 'Dr. Arthur Mitchell'}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border} truncate`}>
                    {roleConfig.title}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* C. Scrollable Navigation Menu */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-thin">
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
                        onClick={() => setIsSidebarOpen(false)}
                        className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                          active
                            ? 'bg-[#0E382F] text-white shadow-sm'
                            : 'text-[#41554C] hover:bg-[#F2F6F3] hover:text-[#0E382F]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`w-4 h-4 shrink-0 transition ${active ? 'text-[#E5A93C]' : 'text-[#73887E] group-hover:text-[#0E382F]'}`} />
                          <span className="truncate">{item.label}</span>
                        </div>
                        {item.badge && (
                          <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${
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

          {/* D. Sidebar Footer */}
          <div className="p-4 border-t border-[#EEF3F0] bg-white space-y-2">
            <div className="flex items-center justify-between px-3 py-2 bg-[#F8F9F5] rounded-xl border border-[#E4ECE7] text-[11px] font-semibold text-[#52665C]">
              <span className="font-bold text-[#0E382F]">{selectedTerm}</span>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md font-bold border border-emerald-200">
                Active Term
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out Session</span>
            </button>
          </div>

        </div>
      </aside>

      {/* ============================================================ */}
      {/* 2. MAIN APP CONTENT CONTAINER                                */}
      {/* ============================================================ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E2ECE7] px-4 sm:px-8 py-3.5 flex items-center justify-between">
          
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-[#D5E2DB] text-[#0E382F] hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Institution & Active School Label */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs font-black text-[#0E382F]">
                Lovely Professional University
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs font-semibold text-[#52665C]">
                School of Computer Science & Engineering (SCSE)
              </span>
            </div>
          </div>

          {/* Top Right Header Controls */}
          <div className="flex items-center gap-2.5 sm:gap-4">
            
            {/* Role Indicator Pill */}
            <div className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}>
              <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>{roleConfig.title}</span>
            </div>

            {/* User Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-[#D5E2DB] hover:border-[#0E382F] bg-white transition shadow-2xs cursor-pointer"
              >
                <div className="w-6 h-6 rounded-lg bg-[#0E382F] text-white flex items-center justify-center font-bold text-[10px]">
                  {getUserInitials(currentUser?.fullName || 'Arthur Mitchell')}
                </div>
                <span className="text-xs font-black text-[#0E382F] hidden sm:inline-block">
                  {getUserDisplayName(currentUser?.fullName || 'Dr. Arthur Mitchell')}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#E3ECE7] shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-4 py-3 border-b border-[#EEF3F0]">
                    <p className="text-xs font-black text-[#0E382F]">{currentUser?.fullName || 'Dr. Arthur Mitchell'}</p>
                    <p className="text-[11px] text-slate-500 truncate">{currentUser?.email || 'admin@outcome360.edu'}</p>
                    <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E8F5EF] text-[#0E382F]">
                      {roleConfig.title}
                    </div>
                  </div>
                  <div className="py-1">
                    <Link
                      href={roleConfig.dashboardHref}
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-medium"
                    >
                      <Home className="w-4 h-4 text-[#5A6D65]" /> My Role Dashboard
                    </Link>
                    <Link
                      href="/dashboard"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-medium"
                    >
                      <Layers className="w-4 h-4 text-[#5A6D65]" /> Institution Overview
                    </Link>
                    <Link
                      href="/settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#2D3748] hover:bg-[#F8F9F5] rounded-xl font-medium"
                    >
                      <SettingsIcon className="w-4 h-4 text-[#5A6D65]" /> Account Settings
                    </Link>
                  </div>
                  <div className="border-t border-[#EEF3F0] pt-1">
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-xl font-semibold transition"
                    >
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Main Content Body */}
        <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>

      </div>

    </div>
  );
}
