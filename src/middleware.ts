import { NextResponse, type NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = process.env.JWT_SECRET || 'outcome360_enterprise_secure_jwt_token_key_change_in_production_2026';
const secretKey = new TextEncoder().encode(JWT_SECRET);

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
    try {
      const { payload } = await jwtVerify(token, secretKey);
      session = payload as unknown as SessionData;
    } catch {
      session = null;
    }
  }

  // 1. Public Routes: Home page (/) and Login page (/login)
  if (pathname === '/' || pathname === '/login') {
    if (pathname === '/login' && session) {
      // Redirect logged in users to their role-specific dashboard
      const targetDashboard = getRoleDashboard(session.role);
      return NextResponse.redirect(new URL(targetDashboard, request.url));
    }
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
