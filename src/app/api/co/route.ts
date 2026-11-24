import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { isAuthorizedRole } from '@/lib/auth/roles';
import { logAuditEvent } from '@/lib/audit';

const VALID_BLOOM_LEVELS = [
  'L1_REMEMBER',
  'L2_UNDERSTAND',
  'L3_APPLY',
  'L4_ANALYZE',
  'L5_EVALUATE',
  'L6_CREATE',
];

const VALID_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'APPROVED',
  'REVISION_REQUESTED',
  'LOCKED',
  'ARCHIVED',
  'ACTIVE', // Backwards compatibility with initial seed
];

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const departmentId = searchParams.get('departmentId');
    const status = searchParams.get('status');

    const whereClause: any = {};

    if (courseId) {
      whereClause.courseId = courseId;
    }

    if (departmentId) {
      whereClause.course = {
        program: { departmentId },
      };
    }

    if (status && status !== 'ALL') {
      if (status === 'APPROVED') {
        // Support both APPROVED and legacy ACTIVE
        whereClause.status = { in: ['APPROVED', 'ACTIVE'] };
      } else {
        whereClause.status = status;
      }
    }

    // Role-based scoping
    if (session.role === 'HOD' && session.departmentId && !departmentId) {
      whereClause.course = {
        program: { departmentId: session.departmentId },
      };
    } else if (session.role === 'FACULTY' && session.departmentId && !courseId) {
      whereClause.course = {
        OR: [
          { program: { departmentId: session.departmentId } },
          { offerings: { some: { facultyId: session.userId } } },
        ],
      };
    }

    const courseOutcomes = await prisma.courseOutcome.findMany({
      where: whereClause,
      include: {
        course: {
          select: {
            id: true,
            code: true,
            name: true,
            semester: true,
            credits: true,
            program: {
              select: {
                id: true,
                code: true,
                name: true,
                department: {
                  select: { id: true, code: true, name: true },
                },
              },
            },
          },
        },
        _count: {
          select: {
            coPoMappings: true,
            coPsoMappings: true,
            assessmentQuestions: true,
          },
        },
      },
      orderBy: [{ course: { code: 'asc' } }, { code: 'asc' }],
    });

    return NextResponse.json({ courseOutcomes });
  } catch (error) {
    console.error('Fetch course outcomes error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve course outcomes' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Auditor and Accreditation Coordinator cannot create COs
    if (session.role === 'AUDITOR' || session.role === 'ACCREDITATION_COORDINATOR') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges to create course outcomes' }, { status: 403 });
    }

    const body = await req.json();
    const {
      courseId,
      code,
      description,
      bloomLevel = 'L2_UNDERSTAND',
      targetPercentage = 60.0,
      status: requestedStatus,
    } = body;

    if (!courseId || !code || !description) {
      return NextResponse.json(
        { error: 'Course ID, Outcome Code (e.g. CO1), and Description are required' },
        { status: 400 }
      );
    }

    if (!VALID_BLOOM_LEVELS.includes(bloomLevel)) {
      return NextResponse.json(
        { error: `Invalid Bloom level. Must be one of: ${VALID_BLOOM_LEVELS.join(', ')}` },
        { status: 400 }
      );
    }

    const targetPct = Number(targetPercentage);
    if (isNaN(targetPct) || targetPct < 30 || targetPct > 100) {
      return NextResponse.json(
        { error: 'Target benchmark percentage must be between 30% and 100%' },
        { status: 400 }
      );
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        program: { include: { department: true } },
        offerings: { select: { facultyId: true } },
      },
    });

    if (!course) {
      return NextResponse.json({ error: 'Target course does not exist' }, { status: 404 });
    }

    // Role check: Faculty can only draft COs for assigned courses or courses in their department
    if (session.role === 'FACULTY') {
      const isAssigned = course.offerings.some((o) => o.facultyId === session.userId);
      const isSameDept = session.departmentId && session.departmentId === course.program.departmentId;
      if (!isAssigned && !isSameDept) {
        return NextResponse.json({ error: 'Forbidden: You can only draft outcomes for courses assigned to you or in your department' }, { status: 403 });
      }
    } else if (session.role === 'HOD' && session.departmentId !== course.program.departmentId) {
      return NextResponse.json({ error: 'Forbidden: You can only create outcomes for courses in your department' }, { status: 403 });
    }

    // Decision 2: Approval workflow rules
    // Faculty can ONLY create with initial status 'DRAFT'
    let initialStatus = 'DRAFT';
    if (session.role === 'SUPER_ADMIN' || session.role === 'HOD') {
      if (requestedStatus === 'APPROVED' || requestedStatus === 'SUBMITTED') {
        initialStatus = requestedStatus;
      }
    }

    const formattedCode = code.trim().toUpperCase();

    // Check duplicate
    const existing = await prisma.courseOutcome.findUnique({
      where: {
        courseId_code: {
          courseId,
          code: formattedCode,
        },
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `Outcome code "${formattedCode}" already exists for this course` },
        { status: 409 }
      );
    }

    const courseOutcome = await prisma.courseOutcome.create({
      data: {
        courseId,
        code: formattedCode,
        description: description.trim(),
        bloomLevel,
        targetPercentage: targetPct,
        status: initialStatus,
      },
      include: {
        course: {
          select: { code: true, name: true },
        },
      },
    });

    await logAuditEvent({
      institutionId: course.program.department.institutionId,
      userId: session.userId,
      action: 'CREATE_COURSE_OUTCOME',
      entityType: 'COURSE_OUTCOME',
      entityId: courseOutcome.id,
      details: {
        courseCode: course.code,
        outcomeCode: courseOutcome.code,
        bloomLevel,
        status: initialStatus,
        creatorRole: session.role,
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ courseOutcome }, { status: 201 });
  } catch (error) {
    console.error('Create course outcome error:', error);
    return NextResponse.json(
      { error: 'Failed to create course outcome' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role === 'AUDITOR' || session.role === 'ACCREDITATION_COORDINATOR') {
      return NextResponse.json({ error: 'Forbidden: Insufficient privileges to update course outcomes' }, { status: 403 });
    }

    const body = await req.json();
    const {
      id,
      description,
      bloomLevel,
      targetPercentage,
      status: targetStatus,
      reviewNote,
      action,
    } = body;

    if (!id) {
      return NextResponse.json({ error: 'Course Outcome ID required' }, { status: 400 });
    }

    const existing = await prisma.courseOutcome.findUnique({
      where: { id },
      include: {
        course: {
          include: {
            program: { include: { department: true } },
            offerings: { select: { facultyId: true } },
          },
        },
      },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Course Outcome not found' }, { status: 404 });
    }

    const currentStatus = existing.status;
    const isSuperAdmin = session.role === 'SUPER_ADMIN';
    const isHod = session.role === 'HOD' && session.departmentId === existing.course.program.departmentId;
    const isAssignedFaculty = session.role === 'FACULTY' && (
      existing.course.offerings.some((o) => o.facultyId === session.userId) ||
      session.departmentId === existing.course.program.departmentId
    );

    // =========================================================================
    // WORKFLOW STATE TRANSITION ENGINE (Approved Decision 2)
    // DRAFT -> SUBMITTED -> APPROVED / REVISION_REQUESTED -> LOCKED
    // =========================================================================

    let nextStatus = currentStatus;

    if (action === 'SUBMIT') {
      // Faculty or HOD submits draft for approval
      if (currentStatus !== 'DRAFT' && currentStatus !== 'REVISION_REQUESTED') {
        return NextResponse.json({ error: `Cannot submit outcome currently in "${currentStatus}" status` }, { status: 400 });
      }
      nextStatus = 'SUBMITTED';
    } else if (action === 'APPROVE') {
      // Only HOD of assigned department or Super Admin can approve
      if (!isHod && !isSuperAdmin) {
        return NextResponse.json({ error: 'Forbidden: Only the Head of Department (HOD) or Super Admin can approve Course Outcomes' }, { status: 403 });
      }
      if (currentStatus !== 'SUBMITTED' && currentStatus !== 'DRAFT') {
        return NextResponse.json({ error: `Cannot approve outcome currently in "${currentStatus}" status` }, { status: 400 });
      }
      nextStatus = 'APPROVED';
    } else if (action === 'REQUEST_REVISION') {
      // Only HOD or Super Admin can request revision
      if (!isHod && !isSuperAdmin) {
        return NextResponse.json({ error: 'Forbidden: Only HOD or Super Admin can return outcomes for revision' }, { status: 403 });
      }
      nextStatus = 'REVISION_REQUESTED';
    } else if (action === 'LOCK') {
      // Separate authorized academic event (Approved Decision 2)
      if (!isHod && !isSuperAdmin) {
        return NextResponse.json({ error: 'Forbidden: Only HOD or Super Admin can lock semester Course Outcomes' }, { status: 403 });
      }
      if (currentStatus !== 'APPROVED' && currentStatus !== 'ACTIVE') {
        return NextResponse.json({ error: 'Only approved Course Outcomes can be locked for semester commencement' }, { status: 400 });
      }
      nextStatus = 'LOCKED';
    } else {
      // Standard content edit
      if (currentStatus === 'LOCKED' && !isSuperAdmin) {
        return NextResponse.json({ error: 'This Course Outcome is locked for semester accreditation and cannot be edited directly. Request a formal revision.' }, { status: 400 });
      }

      if ((currentStatus === 'APPROVED' || currentStatus === 'ACTIVE') && session.role === 'FACULTY') {
        return NextResponse.json({ error: 'Approved Course Outcomes are controlled records and cannot be modified directly by faculty. Please request a revision from the HOD.' }, { status: 403 });
      }

      if (targetStatus && targetStatus !== currentStatus) {
        if (!isHod && !isSuperAdmin) {
          return NextResponse.json({ error: 'Forbidden: Direct status transition unauthorized' }, { status: 403 });
        }
        nextStatus = targetStatus;
      }
    }

    if (bloomLevel && !VALID_BLOOM_LEVELS.includes(bloomLevel)) {
      return NextResponse.json({ error: 'Invalid Bloom Taxonomy Level' }, { status: 400 });
    }

    const updated = await prisma.courseOutcome.update({
      where: { id },
      data: {
        ...(description && { description: description.trim() }),
        ...(bloomLevel && { bloomLevel }),
        ...(targetPercentage !== undefined && { targetPercentage: Number(targetPercentage) }),
        status: nextStatus,
      },
      include: {
        course: {
          select: { code: true, name: true },
        },
      },
    });

    await logAuditEvent({
      institutionId: existing.course.program.department.institutionId,
      userId: session.userId,
      action: action ? `CO_${action}` : 'UPDATE_COURSE_OUTCOME',
      entityType: 'COURSE_OUTCOME',
      entityId: id,
      details: {
        courseCode: existing.course.code,
        outcomeCode: existing.code,
        previousStatus: currentStatus,
        newStatus: nextStatus,
        reviewNote: reviewNote || null,
        actorRole: session.role,
        previousContent: {
          description: existing.description,
          bloomLevel: existing.bloomLevel,
          targetPercentage: existing.targetPercentage,
        },
        updatedContent: {
          description: description || existing.description,
          bloomLevel: bloomLevel || existing.bloomLevel,
          targetPercentage: targetPercentage !== undefined ? Number(targetPercentage) : existing.targetPercentage,
        },
      },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({
      courseOutcome: updated,
      message: action ? `Course outcome successfully transitioned to ${nextStatus}` : 'Course outcome updated successfully',
    });
  } catch (error) {
    console.error('Update course outcome error:', error);
    return NextResponse.json(
      { error: 'Failed to update course outcome' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json({ error: 'Forbidden: Only HOD or Super Admin can archive or delete outcomes' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Course Outcome ID required' }, { status: 400 });
    }

    const outcome = await prisma.courseOutcome.findUnique({
      where: { id },
      include: {
        course: { include: { program: { include: { department: true } } } },
        _count: {
          select: {
            coPoMappings: true,
            coPsoMappings: true,
            assessmentQuestions: true,
          },
        },
      },
    });

    if (!outcome) {
      return NextResponse.json({ error: 'Course Outcome not found' }, { status: 404 });
    }

    if (session.role === 'HOD' && session.departmentId !== outcome.course.program.departmentId) {
      return NextResponse.json({ error: 'Forbidden: You can only manage outcomes in your assigned department' }, { status: 403 });
    }

    const hasDependencies = 
      outcome._count.coPoMappings > 0 || 
      outcome._count.coPsoMappings > 0 || 
      outcome._count.assessmentQuestions > 0;

    // Approved Decision 3: Safe Archive Policy
    if (hasDependencies) {
      const archived = await prisma.courseOutcome.update({
        where: { id },
        data: { status: 'ARCHIVED' },
      });

      await logAuditEvent({
        institutionId: outcome.course.program.department.institutionId,
        userId: session.userId,
        action: 'ARCHIVE_COURSE_OUTCOME',
        entityType: 'COURSE_OUTCOME',
        entityId: id,
        details: {
          outcomeCode: outcome.code,
          courseCode: outcome.course.code,
          reason: 'Safely archived due to existing CO-PO mappings or assessment references',
          mappingsCount: outcome._count.coPoMappings,
        },
        ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
      });

      return NextResponse.json({
        success: true,
        archived: true,
        message: 'Outcome has linked CO-PO mappings or assessments and was safely archived rather than permanently deleted.',
        courseOutcome: archived,
      });
    }

    // Zero dependencies: safe delete
    await prisma.courseOutcome.delete({ where: { id } });

    await logAuditEvent({
      institutionId: outcome.course.program.department.institutionId,
      userId: session.userId,
      action: 'DELETE_COURSE_OUTCOME',
      entityType: 'COURSE_OUTCOME',
      entityId: id,
      details: { outcomeCode: outcome.code, courseCode: outcome.course.code },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ message: 'Course outcome deleted successfully' });
  } catch (error) {
    console.error('Delete course outcome error:', error);
    return NextResponse.json(
      { error: 'Failed to delete course outcome' },
      { status: 500 }
    );
  }
}
