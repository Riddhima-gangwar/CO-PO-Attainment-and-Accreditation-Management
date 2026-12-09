import { NextResponse, type NextRequest } from 'next/server';
import { verifySessionToken } from '@/lib/auth/jwt';

interface SessionData {
  userId: string;
  email: string;
  fullName: string;
  role: string;
  institutionId?: string | null;
  departmentId?: string | null;
}

function getRoleDashboard(role: string): string {
  switch (role) {
    case 'SUPER_ADMIN':
    case 'INSTITUTION_ADMIN':
      return '/admin/dashboard';
    case 'HOD':
      return '/hod/dashboard';
    case 'FACULTY':
      return '/faculty/dashboard';
    case 'ACCREDITATION_COORDINATOR':
    case 'PROGRAM_COORDINATOR':
      return '/accreditation/dashboard';
    case 'AUDITOR':
      return '/auditor/dashboard';
    default:
      return '/dashboard';
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('outcome360_session')?.value;

  let session: SessionData | null = null;
  if (token) {
    session = await verifySessionToken(token);
  }

  // Academic pages and APIs retain their own resource checks. The administrative
  // workspace exposes institution-scoped oversight through its server pages.
  if (pathname.startsWith('/api/')) {
    if (session && ['SUPER_ADMIN', 'INSTITUTION_ADMIN'].includes(session.role)) {
      const permitted = pathname.startsWith('/api/auth/') || [
        '/api/admin/users', '/api/users', '/api/departments', '/api/institutions', '/api/audit-logs',
      ].includes(pathname.replace(/\/$/, ''));
      if (!permitted) return NextResponse.json({ error: 'Use the administration workspace for institutional oversight.' }, { status: 403 });
    }
    return NextResponse.next();
  }

  // 1. Public Routes: Home page (/) and Login page (/login)
  if (pathname === '/' || pathname === '/login') {
    return NextResponse.next();
  }

  // 2. Protected Routes: redirect unauthenticated users to login
  if (!session) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Role-Based Route Boundaries Guard
  const userRole = session.role;

  // Admin section: Only SUPER_ADMIN and INSTITUTION_ADMIN
  if (pathname.startsWith('/admin')) {
    if (userRole !== 'SUPER_ADMIN' && userRole !== 'INSTITUTION_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  // HOD section: Only HOD and SUPER_ADMIN
  if (pathname.startsWith('/hod')) {
    if (userRole !== 'HOD' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  // Faculty section: FACULTY, HOD, and SUPER_ADMIN
  if (pathname.startsWith('/faculty')) {
    if (userRole !== 'FACULTY' && userRole !== 'HOD' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  // Accreditation Coordinator section
  if (pathname.startsWith('/accreditation/dashboard')) {
    if (
      userRole !== 'ACCREDITATION_COORDINATOR' &&
      userRole !== 'PROGRAM_COORDINATOR' &&
      userRole !== 'HOD' &&
      userRole !== 'SUPER_ADMIN'
    ) {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  // Auditor section: Strictly AUDITOR and SUPER_ADMIN
  if (pathname.startsWith('/auditor')) {
    if (userRole !== 'AUDITOR' && userRole !== 'SUPER_ADMIN') {
      return NextResponse.redirect(new URL(getRoleDashboard(userRole), request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*',
    '/login',
    '/dashboard/:path*',
    '/admin/:path*',
    '/hod/:path*',
    '/faculty/:path*',
    '/accreditation/:path*',
    '/auditor/:path*',
    '/courses/:path*',
    '/co-po-mapping/:path*',
    '/co-attainment/:path*',
    '/reports/:path*',
    '/departments/:path*',
    '/users/:path*',
    '/settings/:path*',
  ],
};
