'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
  ScanLine,
  PenTool,
  Calendar,
  ExternalLink,
  Search,
  Bell,
  Moon,
  Sun,
  UserCheck,
  GraduationCap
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
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState<{
    students: Array<{ id: string; rollNumber: string; fullName: string; semester: number; section: string; overallMarksPercent: number | null; isAtRisk: boolean }>;
    faculty: Array<{ id: string; fullName: string; email?: string; assignedCourses?: Array<{ courseCode: string }> }>;
    courses: Array<{ id: string; code: string; name: string; credits?: number }>;
  } | null>(null);
  const [selectedTerm] = useState('AY 2026-27 (Spring)');

  useEffect(() => {
    const q = searchQuery.trim();
    if (!showSearchModal || q.length < 2) {
      setSearchResults(null);
      setSearchLoading(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/hod/omnisearch?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults({
            students: data.students || [],
            faculty: data.faculty || [],
            courses: data.courses || [],
          });
        } else {
          setSearchResults({ students: [], faculty: [], courses: [] });
        }
      } catch {
        setSearchResults({ students: [], faculty: [], courses: [] });
      } finally {
        setSearchLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, showSearchModal]);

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

  const adminView = pathname.startsWith('/admin/') || ['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(currentUser?.role || '');

  // Handle Ctrl+K shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (adminView) router.push('/admin/staff');
        else setShowSearchModal((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [adminView, router]);

  // Close menus on route change
  useEffect(() => {
    setIsMobileNavOpen(false);
    setIsUserMenuOpen(false);
    setShowNotifications(false);
    setShowSearchModal(false);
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

  const userRole = currentUser?.role || 'HOD';

  // Role Configuration: Color theme, title, and dashboard target
  const getRoleConfig = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'INSTITUTION_ADMIN':
        return {
          title: role === 'SUPER_ADMIN' ? 'Super Admin' : 'Institution Admin',
          badgeBg: 'bg-[#233876]/10',
          badgeText: 'text-[#233876]',
          border: 'border-[#233876]/20',
          dashboardHref: '/admin/dashboard',
          dashboardLabel: 'Admin dashboard',
        };
      case 'HOD':
        return {
          title: 'HOD (SCSE)',
          badgeBg: 'bg-[#F15A24]/10',
          badgeText: 'text-[#F15A24]',
          border: 'border-[#F15A24]/20',
          dashboardHref: '/hod/dashboard',
          dashboardLabel: 'HOD Department Hub',
        };
      case 'FACULTY':
        return {
          title: 'Faculty Instructor',
          badgeBg: 'bg-emerald-50',
          badgeText: 'text-emerald-700',
          border: 'border-emerald-200',
          dashboardHref: '/faculty/dashboard',
          dashboardLabel: 'Faculty Teaching Hub',
        };
      case 'ACCREDITATION_COORDINATOR':
      case 'PROGRAM_COORDINATOR':
        return {
          title: 'NBA Coordinator',
          badgeBg: 'bg-blue-50',
          badgeText: 'text-blue-700',
          border: 'border-blue-200',
          dashboardHref: '/accreditation/dashboard',
          dashboardLabel: 'NBA Tier-I SAR Hub',
        };
      case 'AUDITOR':
        return {
          title: 'Academic Auditor',
          badgeBg: 'bg-purple-50',
          badgeText: 'text-purple-700',
          border: 'border-purple-200',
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
      return [
        { ...primarySection, title: 'Overview' },
        { title: 'University management', items: [
          { href: '/admin/overview', label: 'Institution Overview', icon: Layers },
          { href: '/admin/staff', label: 'Staff & roles', icon: Users },
          { href: '/admin/departments', label: 'Departments', icon: FolderTree },
          { href: '/admin/institution', label: 'Institution settings', icon: Building2 },
        ] },
        { title: 'Security & oversight', items: [
          { href: '/admin/reviews', label: 'Access reviews', icon: UserCheck },
          { href: '/admin/audit-logs', label: 'Audit logs', icon: FileText },
          { href: '/admin/security', label: 'Security center', icon: ShieldCheck },
        ] },
        { title: 'Monitoring', items: [
          { href: '/admin/academics', label: 'Academic overview', icon: GraduationCap },
          { href: '/admin/health', label: 'System health', icon: BarChart4 },
        ] },
      ];
    } else if (role === 'HOD') {
      academicSection = {
        title: 'DEPARTMENT OBE',
        items: [
          { href: '/courses', label: 'Courses & Allotment', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'CO-PO Matrix (Audit)', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessments (Audit)', icon: ClipboardList, section: 'Academics' },
          { href: '/student-marks', label: 'Marks Ledger (Audit)', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Course Attainment', icon: BarChart4, section: 'Academics' },
        ],
      };
      adminSection = { title: '', items: [] };
    } else if (role === 'FACULTY') {
      academicSection = {
        title: 'MY COURSE OBE',
        items: [
          { href: '/courses', label: 'My Courses', icon: BookOpen, section: 'Academics' },
          { href: '/co-po-mapping', label: 'CO-PO Matrix', icon: PieChart, section: 'Academics' },
          { href: '/assessments', label: 'Assessments', icon: ClipboardList, section: 'Academics' },
          { href: '/omr-scanner', label: 'OMR Scanner', icon: ScanLine, section: 'Academics' },
          { href: '/student-marks', label: 'Student Marks', icon: PenTool, section: 'Academics' },
          { href: '/co-attainment', label: 'Course Attainment', icon: BarChart4, section: 'Academics' },
        ],
      };
      adminSection = { title: '', items: [] };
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
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans selection:bg-[#FFE3D4] selection:text-[#F15A24] scroll-pt-28">
      
      {/* ============================================================ */}
      {/* 1. TOP STICKY HEADER & MODERN LPU UMS NAVIGATION BAR         */}
      {/* ============================================================ */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200/90 shadow-2xs">
        
        {/* Tier 1: Brand Logo + Institution + Search + Controls */}
        <div className="px-4 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          <div className="flex items-center justify-between h-16 gap-3">
            
            {/* Left: Brand Identity & Institution Badge */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              
              {/* Mobile Hamburger Menu Toggle */}
              <button
                onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 transition focus:outline-none focus:ring-2 focus:ring-[#F15A24]/20 cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>

              {/* LPU Official Logo + UMS Outcome360 Brand Link */}
              <Link href={roleConfig.dashboardHref} className="flex items-center gap-3 group select-none">
                <div className="h-8 xl:h-9 w-auto flex items-center">
                  <Image 
                    src="/lpu-logo-trimmed.png" 
                    alt="Lovely Professional University" 
                    width={130} 
                    height={42} 
                    className="h-8 w-auto object-contain"
                    priority 
                  />
                </div>
                <div className="h-6 w-[1.5px] bg-slate-200 hidden sm:block" />
                <div className="hidden sm:flex flex-col">
                  <div className="text-sm font-black tracking-tight text-slate-900 leading-tight">
                    UMS <span className="text-[#F15A24]">• OUTCOME360</span>
                  </div>
                  <span className="text-[9px] font-bold tracking-wider text-slate-500 uppercase">
                    {adminView ? currentUser?.institution?.name : 'School of Computer Science & Engg.'}
                  </span>
                </div>
              </Link>
            </div>

            {/* Center: Omnisearch Pill Bar (Quick lookup student, faculty, course) */}
            <div className="hidden md:flex flex-1 max-w-md mx-2">
              <button
                type="button"
                onClick={() => adminView ? router.push('/admin/staff') : setShowSearchModal(true)}
                className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100/90 hover:bg-slate-100 border border-slate-200/80 text-slate-500 text-xs transition cursor-pointer group"
              >
                <div className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
                  <span className="truncate">{adminView ? 'Search staff directory…' : 'Search students, faculty, course code...'}</span>
                </div>
                <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 bg-white rounded border border-slate-200 shadow-2xs">
                  Ctrl K
                </kbd>
              </button>
            </div>

            {/* Right: Academic Term + Notification Bell + Role Badge + User Dropdown */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              
              {/* Active Term Pill */}
{!adminView && (              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-[#233876]" />
                <span className="text-slate-800 font-bold">{selectedTerm}</span>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse ml-0.5" />
              </div>)}
              {/* Role Indicator Pill */}
              <div className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}>
                <Sparkles className="w-3 h-3 text-[#F15A24]" />
                <span>{roleConfig.title}</span>
              </div>

              {/* Notification Bell with Badge 60 (Exact match to studentums.lpu.in) */}
{!adminView && (              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                  title="University Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {!notificationsRead && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-[#F15A24] text-white text-[10px] font-black rounded-full flex items-center justify-center shadow-xs">
                      3
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown Sheet */}
                {showNotifications && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifications(false)} />
                    <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <span className="text-xs font-bold text-slate-800">
                          Notifications {!notificationsRead ? '(3)' : '(0)'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setNotificationsRead(true)}
                          className="text-[10px] font-bold text-[#F15A24] cursor-pointer hover:underline"
                        >
                          {notificationsRead ? 'All caught up' : 'Mark all read'}
                        </button>
                      </div>
                      <div className="py-2 space-y-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-orange-50/70 border border-orange-100 text-slate-700">
                          <div className="font-bold text-slate-900">Mid-Term CIA Marks Entry Live</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">Continuous evaluation marks entry for Spring 2026-27 is now open.</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-slate-700">
                          <div className="font-bold text-slate-900">NBA SAR Criterion 3 Review</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">Department CO-PO attainment matrices ready for external audit.</div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
                          <div className="font-bold text-slate-900">Attendance Benchmark Warning</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">14 students flagged under 75% threshold in CSE320.</div>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>)}
              {/* User Avatar Menu Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white transition shadow-2xs cursor-pointer focus:outline-none"
                  aria-expanded={isUserMenuOpen}
                >
                  <div className="w-7 h-7 rounded-lg bg-[#233876] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {getUserInitials(currentUser?.fullName || 'Sarah Jenkins')}
                  </div>
                  <span className="text-xs font-bold text-slate-800 hidden sm:inline-block max-w-[120px] truncate">
                    {getUserDisplayName(currentUser?.fullName || 'Dr. Sarah Jenkins')}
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
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-3 border-b border-slate-100">
                        <p className="text-xs font-bold text-slate-900">
                          {currentUser?.fullName || 'Dr. Sarah Jenkins'}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {currentUser?.email || 'hod.cse@outcome360.edu'}
                        </p>
                        <div className="mt-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#F15A24]/10 text-[#F15A24] border border-[#F15A24]/20">
                          {roleConfig.title}
                        </div>
                      </div>
                      
                      <div className="py-1">
                        <Link
                          href={roleConfig.dashboardHref}
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-xl font-semibold"
                        >
                          <Home className="w-4 h-4 text-slate-400" />
                          <span>My Role Dashboard</span>
                        </Link>
                        <Link
                          href={adminView ? '/admin/overview' : '/dashboard'}
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-xl font-medium"
                        >
                          <Layers className="w-4 h-4 text-slate-400" />
                          <span>Institution Overview</span>
                        </Link>
                        <Link
                          href={adminView ? '/admin/institution' : '/settings'}
                          onClick={() => setIsUserMenuOpen(false)}
                          className="flex items-center gap-2.5 px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 rounded-xl font-medium"
                        >
                          <SettingsIcon className="w-4 h-4 text-slate-400" />
                          <span>{adminView ? 'Institution settings' : 'Account Settings'}</span>
                        </Link>
                      </div>

                      <div className="border-t border-slate-100 pt-1">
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

        {/* Tier 2: Desktop Horizontal Navigation Bar (Full Width, Crisp & Responsive) */}
        <div className="hidden lg:block border-t border-slate-200 bg-white">
          <div className="max-w-[1600px] w-full mx-auto px-4 sm:px-6 lg:px-8">
            <nav className={`flex items-center gap-1.5 py-1.5 ${adminView ? "flex-wrap" : "overflow-x-auto scrollbar-none"}`}>
              {allNavItems.map((item) => {
                const active = isLinkActive(item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group shrink-0 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#F15A24] text-white shadow-xs font-bold'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 transition ${active ? 'text-white' : 'text-slate-400 group-hover:text-slate-700'}`} />
                    <span>{item.label}</span>
                    {item.badge && (!adminView || active) && (
                      <span className={`text-[9px] font-black px-1.5 py-0.2 rounded-md ${
                        active 
                          ? 'bg-white/20 text-white' 
                          : 'bg-orange-50 text-[#F15A24] border border-[#F15A24]/20'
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
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-white">
              <div className="flex items-center gap-2.5">
                <Image 
                  src="/lpu-seal.png" 
                  alt="LPU Seal" 
                  width={36} 
                  height={36} 
                  className="w-8 h-8 object-contain"
                />
                <div>
                  <div className="text-base font-black text-slate-900">UMS <span className="text-[#F15A24]">• Outcome360</span></div>
                  <div className="text-[9px] font-bold text-slate-500">Lovely Professional University</div>
                </div>
              </div>

              <button
                onClick={() => setIsMobileNavOpen(false)}
                className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 border border-slate-200"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Profile Mini Bar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#233876] text-white flex items-center justify-center font-bold text-xs">
                  {getUserInitials(currentUser?.fullName || 'Sarah Jenkins')}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {currentUser?.fullName || 'Dr. Sarah Jenkins'}
                  </div>
                  <div className="text-[10px] text-slate-500">{currentUser?.email}</div>
                </div>
              </div>

              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}>
                {roleConfig.title}
              </span>
            </div>

            {/* Term indicator in mobile */}
{!adminView && (            <div className="px-5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs font-medium text-slate-600">
              <span>Active Semester:</span>
              <span className="text-slate-900 font-bold">{selectedTerm}</span>
            </div>)}
            {/* Scrollable Nav Sections */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
              {navSections.map((section, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="px-3 text-[10px] font-black tracking-wider uppercase text-slate-400">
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
                          className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                            active
                              ? 'bg-[#F15A24] text-white shadow-xs font-bold'
                              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                            <span>{item.label}</span>
                          </div>
                          {item.badge && (!adminView || active) && (
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md ${
                              active 
                                ? 'bg-white/20 text-white' 
                                : 'bg-orange-50 text-[#F15A24] border border-[#F15A24]/20'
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
            <div className="p-4 border-t border-slate-200 bg-white">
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
      {/* 2. EXPANDED FULL-WIDTH CONTENT AREA                          */}
      {/* ============================================================ */}
      <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {children}
      </main>

      {/* ============================================================ */}
      {/* 3. LIGHTWEIGHT INSTITUTIONAL FOOTER                          */}
      {/* ============================================================ */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1600px] w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left text-xs text-slate-500">
          <div className="flex items-center gap-2 font-bold text-slate-800">
            <Building2 className="w-3.5 h-3.5 text-[#F15A24]" />
            <span>{adminView ? currentUser?.institution?.name : 'Lovely Professional University'}</span>
            <span className="text-slate-300">•</span>
            <span className="font-semibold text-slate-600">{adminView ? 'University administration' : 'School of Computer Science & Engineering'}</span>
          </div>
          <div className="text-[11px] font-medium text-slate-400">
            Outcome360 OBE &amp; NBA Accreditation Management {adminView ? null : '• Spring 2026-27'}
          </div>
        </div>
      </footer>

      {/* ============================================================ */}
      {/* 4. UNIVERSAL OMNISEARCH MODAL DIALOG                         */}
      {/* ============================================================ */}
      {showSearchModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-20 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center gap-3">
              <Search className="w-5 h-5 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search students (e.g. Aarav, 12104523), faculty, courses (CSE320)..."
                className="w-full text-sm text-slate-900 placeholder-slate-400 focus:outline-none bg-transparent"
              />
              <button 
                type="button" 
                onClick={() => setShowSearchModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 max-h-80 overflow-y-auto space-y-2 text-xs">
              {searchQuery.trim().length < 2 ? (
                <>
                  <div className="text-[10px] font-black uppercase text-slate-400 px-2 py-1">Quick Navigation</div>
                  <div
                    onClick={() => { router.push('/courses'); setShowSearchModal(false); }}
                    className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <BookOpen className="w-4 h-4 text-[#233876]" />
                      <div>
                        <div className="font-bold text-slate-900">Courses &amp; Offerings</div>
                        <div className="text-[11px] text-slate-500">Browse active courses, COs, and syllabus</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Courses</span>
                  </div>

                  <div
                    onClick={() => { router.push('/hod/dashboard'); setShowSearchModal(false); }}
                    className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="w-4 h-4 text-[#F15A24]" />
                      <div>
                        <div className="font-bold text-slate-900">Department Hub</div>
                        <div className="text-[11px] text-slate-500">HOD oversight, attainment lock &amp; CQI directives</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">HOD</span>
                  </div>

                  <div
                    onClick={() => { router.push('/assessments'); setShowSearchModal(false); }}
                    className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <GraduationCap className="w-4 h-4 text-emerald-600" />
                      <div>
                        <div className="font-bold text-slate-900">Assessments &amp; Marks</div>
                        <div className="text-[11px] text-slate-500">Manage exams, OMR sheets &amp; student marks</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Marks</span>
                  </div>
                </>
              ) : searchLoading ? (
                <div className="py-8 text-center text-slate-400 font-medium">Searching records...</div>
              ) : searchResults && (searchResults.students.length > 0 || searchResults.courses.length > 0 || searchResults.faculty.length > 0) ? (
                <>
                  {searchResults.students.length > 0 && (
                    <div>
                      <div className="text-[10px] font-black uppercase text-slate-400 px-2 py-1">Students</div>
                      {searchResults.students.map((s) => (
                        <div
                          key={s.id}
                          onClick={() => { router.push('/hod/dashboard'); setShowSearchModal(false); }}
                          className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <GraduationCap className="w-4 h-4 text-[#F15A24]" />
                            <div>
                              <div className="font-bold text-slate-900">{s.fullName} • {s.rollNumber}</div>
                              <div className="text-[11px] text-slate-500">
                                Sem {s.semester} • Sec {s.section}
                                {s.overallMarksPercent !== null ? ` • ${s.overallMarksPercent}%` : ''}
                              </div>
                            </div>
                          </div>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${s.isAtRisk ? 'text-rose-600 bg-rose-50' : 'text-emerald-600 bg-emerald-50'}`}>
                            {s.isAtRisk ? 'At Risk' : 'Active'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.courses.length > 0 && (
                    <div>
                      <div className="text-[10px] font-black uppercase text-slate-400 px-2 py-1">Courses</div>
                      {searchResults.courses.map((c) => (
                        <div
                          key={c.id}
                          onClick={() => { router.push('/courses'); setShowSearchModal(false); }}
                          className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <BookOpen className="w-4 h-4 text-[#233876]" />
                            <div>
                              <div className="font-bold text-slate-900">{c.code}: {c.name}</div>
                              <div className="text-[11px] text-slate-500">{c.credits ?? 3} Credits</div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Course</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {searchResults.faculty.length > 0 && (
                    <div>
                      <div className="text-[10px] font-black uppercase text-slate-400 px-2 py-1">Faculty</div>
                      {searchResults.faculty.map((f) => (
                        <div
                          key={f.id}
                          onClick={() => { router.push('/hod/dashboard'); setShowSearchModal(false); }}
                          className="p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer flex items-center justify-between transition-colors"
                        >
                          <div className="flex items-center gap-2.5">
                            <UserCheck className="w-4 h-4 text-[#E5A93C]" />
                            <div>
                              <div className="font-bold text-slate-900">{f.fullName}</div>
                              <div className="text-[11px] text-slate-500">
                                {f.assignedCourses?.length ? `${f.assignedCourses.length} Assigned Courses` : f.email || 'Faculty'}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">Faculty</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-8 text-center text-slate-400 font-medium">
                  No matching students, courses, or faculty found for &ldquo;{searchQuery}&rdquo;.
                </div>
              )}
            </div>

            <div className="p-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Press <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded text-[10px]">ESC</kbd> to exit</span>
              <span>Universal OBE Omnisearch</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
