import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const offeringId = searchParams.get('offeringId');
    const departmentId = searchParams.get('departmentId');
    const search = searchParams.get('search');

    if (offeringId) {
      const enrollments = await prisma.enrollment.findMany({
        where: { courseOfferingId: offeringId, status: 'ENROLLED' },
        include: {
          student: {
            include: { department: { select: { id: true, name: true, code: true } } },
          },
        },
        orderBy: { student: { rollNumber: 'asc' } },
      });

      return NextResponse.json({ students: enrollments.map((e) => e.student) });
    }

    const whereClause: any = { status: 'ACTIVE' };
    if (departmentId) {
      whereClause.departmentId = departmentId;
    } else if (session.departmentId && session.role === 'HOD') {
      whereClause.departmentId = session.departmentId;
    }

    if (search) {
      whereClause.OR = [
        { fullName: { contains: search } },
        { rollNumber: { contains: search } },
        { registerNumber: { contains: search } },
      ];
    }

    const students = await prisma.student.findMany({
      where: whereClause,
      include: {
        department: { select: { id: true, name: true, code: true } },
      },
      orderBy: { rollNumber: 'asc' },
      take: 50,
    });

    return NextResponse.json({ students });
  } catch (error) {
    console.error('Fetch students error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve students roster' },
      { status: 500 }
    );
  }
}
