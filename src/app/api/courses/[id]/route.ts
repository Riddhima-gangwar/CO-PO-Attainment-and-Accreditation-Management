import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const course = await prisma.course.findUnique({
      where: { id },
      include: {
        program: {
          include: {
            department: {
              select: { id: true, name: true, code: true, institutionId: true },
            },
          },
        },
        regulation: {
          select: { id: true, name: true, code: true, totalCreditsRequired: true },
        },
        courseOutcomes: {
          orderBy: { code: 'asc' },
          include: {
            _count: {
              select: {
                coPoMappings: true,
                coPsoMappings: true,
                assessmentQuestions: true,
              },
            },
          },
        },
        offerings: {
          orderBy: [{ academicYear: 'desc' }, { section: 'asc' }],
          include: {
            faculty: {
              select: { id: true, fullName: true, email: true },
            },
            assessments: {
              select: {
                id: true,
                name: true,
                code: true,
                type: true,
                maxMarks: true,
                weightage: true,
                status: true,
              },
            },
            _count: {
              select: { enrollments: true, studentMarks: true },
            },
          },
        },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Role-based resource scope check
    const userRole = session.role;
    const courseDeptId = course.program.department.id;

    if (userRole === 'HOD') {
      if (session.departmentId && session.departmentId !== courseDeptId) {
        return NextResponse.json({ error: 'Forbidden: Access restricted to your assigned department' }, { status: 403 });
      }
    } else if (userRole === 'FACULTY') {
      // Faculty can view courses in their department or courses they teach
      const isAssigned = course.offerings.some((o) => o.facultyId === session.userId);
      const isSameDept = session.departmentId && session.departmentId === courseDeptId;
      if (!isAssigned && !isSameDept) {
        return NextResponse.json({ error: 'Forbidden: You are not assigned to this course' }, { status: 403 });
      }
    }

    return NextResponse.json({ course });
  } catch (error) {
    console.error('Fetch course details error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve course details' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const existingCourse = await prisma.course.findUnique({
      where: { id },
      include: {
        program: { include: { department: true } },
      },
    });

    if (!existingCourse) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Authorization check
    if (session.role === 'AUDITOR' || session.role === 'ACCREDITATION_COORDINATOR' || session.role === 'FACULTY') {
      return NextResponse.json({ error: 'Forbidden: Only HOD or Super Admin can edit course curriculum' }, { status: 403 });
    }

    if (session.role === 'HOD' && session.departmentId !== existingCourse.program.departmentId) {
      return NextResponse.json({ error: 'Forbidden: You can only edit courses in your assigned department' }, { status: 403 });
    }

    const body = await req.json();
    const {
      name,
      semester,
      credits,
      lectureHours,
      tutorialHours,
      practicalHours,
      type,
      isElective,
      description,
      regulationId,
      status,
    } = body;

    if (credits !== undefined && Number(credits) <= 0) {
      return NextResponse.json({ error: 'Credits must be a positive number' }, { status: 400 });
    }

    if (semester !== undefined && (Number(semester) < 1 || Number(semester) > 8)) {
      return NextResponse.json({ error: 'Semester must be between 1 and 8' }, { status: 400 });
    }

    const updatedCourse = await prisma.course.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(semester !== undefined && { semester: Number(semester) }),
        ...(credits !== undefined && { credits: Number(credits) }),
        ...(lectureHours !== undefined && { lectureHours: Number(lectureHours) }),
        ...(tutorialHours !== undefined && { tutorialHours: Number(tutorialHours) }),
        ...(practicalHours !== undefined && { practicalHours: Number(practicalHours) }),
        ...(type && { type }),
        ...(isElective !== undefined && { isElective: Boolean(isElective) }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(regulationId !== undefined && { regulationId: regulationId || null }),
        ...(status && { status }),
      },
      include: {
        program: true,
        regulation: true,
      },
    });

    await logAuditEvent({
      institutionId: existingCourse.program.department.institutionId,
      userId: session.userId,
      action: 'UPDATE_COURSE_DOSSIER',
      entityType: 'COURSE',
      entityId: id,
      details: {
        previous: {
          name: existingCourse.name,
          credits: existingCourse.credits,
          status: existingCourse.status,
        },
        updated: { name, credits, status, semester },
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ course: updatedCourse });
  } catch (error) {
    console.error('Update course dossier error:', error);
    return NextResponse.json(
      { error: 'Failed to update course details' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;

    const existingCourse = await prisma.course.findUnique({
      where: { id },
      include: {
        program: { include: { department: true } },
        offerings: {
          include: {
            _count: { select: { enrollments: true, studentMarks: true, assessments: true } },
          },
        },
        courseOutcomes: {
          include: {
            _count: { select: { coPoMappings: true, assessmentQuestions: true } },
          },
        },
      },
    });

    if (!existingCourse) {
      return NextResponse.json({ error: 'Course not found' }, { status: 404 });
    }

    // Role check
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions to archive courses' }, { status: 403 });
    }

    if (session.role === 'HOD' && session.departmentId !== existingCourse.program.departmentId) {
      return NextResponse.json({ error: 'Forbidden: You can only manage courses in your assigned department' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const forceDelete = searchParams.get('force') === 'true';

    // Count dependent historical records
    const totalEnrollments = existingCourse.offerings.reduce((acc, o) => acc + o._count.enrollments, 0);
    const totalMarks = existingCourse.offerings.reduce((acc, o) => acc + o._count.studentMarks, 0);
    const totalAssessments = existingCourse.offerings.reduce((acc, o) => acc + o._count.assessments, 0);
    const totalMappings = existingCourse.courseOutcomes.reduce((acc, co) => acc + co._count.coPoMappings, 0);

    const hasHistoricalDependencies = totalEnrollments > 0 || totalMarks > 0 || totalAssessments > 0 || totalMappings > 0;

    // Decision 3: Safe Archive Policy
    if (hasHistoricalDependencies || !forceDelete) {
      const archivedCourse = await prisma.course.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });

      await logAuditEvent({
        institutionId: existingCourse.program.department.institutionId,
        userId: session.userId,
        action: 'ARCHIVE_COURSE',
        entityType: 'COURSE',
        entityId: id,
        details: {
          code: existingCourse.code,
          name: existingCourse.name,
          reason: 'Safe archive preserving historical enrollments and mappings',
          historicalDependencies: { totalEnrollments, totalMarks, totalAssessments, totalMappings },
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        archived: true,
        message: 'Course has been safely archived. Historical offerings, student marks, and outcome mappings preserved.',
        course: archivedCourse,
      });
    }

    // Only allow permanent hard-delete if genuinely zero dependents and user explicitly authorized force deletion
    if (session.role !== 'SUPER_ADMIN') {
      return NextResponse.json({
        error: 'Only Super Admin can execute permanent course deletion. Use safe archive instead.',
      }, { status: 403 });
    }

    await prisma.course.delete({ where: { id } });

    await logAuditEvent({
      institutionId: existingCourse.program.department.institutionId,
      userId: session.userId,
      action: 'PERMANENT_DELETE_COURSE',
      entityType: 'COURSE',
      entityId: id,
      details: { code: existingCourse.code, name: existingCourse.name },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      success: true,
      deleted: true,
      message: 'Course permanently deleted from catalog.',
    });
  } catch (error) {
    console.error('Delete/archive course error:', error);
    return NextResponse.json(
      { error: 'Failed to process course archive request' },
      { status: 500 }
    );
  }
}
