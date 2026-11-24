import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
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
    const courseCode = searchParams.get('courseCode');

    // Fetch all available course offerings to populate selector
    const allOfferings = await prisma.courseOffering.findMany({
      include: {
        course: {
          select: { id: true, code: true, name: true, semester: true, credits: true },
        },
        faculty: { select: { fullName: true } },
      },
      orderBy: { course: { code: 'asc' } },
    });

    let targetWhere: any = {};
    if (offeringId) {
      targetWhere = { id: offeringId };
    } else if (courseCode) {
      targetWhere = { course: { code: courseCode } };
    } else if (allOfferings.length > 0) {
      targetWhere = { id: allOfferings[0].id };
    }

    const offering = await prisma.courseOffering.findFirst({
      where: targetWhere,
      include: {
        course: {
          include: {
            program: { include: { department: { include: { institution: true } } } },
            regulation: true,
            courseOutcomes: {
              include: {
                coPoMappings: { include: { programOutcome: true } },
                coPsoMappings: { include: { programSpecificOutcome: true } },
              },
              orderBy: { code: 'asc' },
            },
          },
        },
        faculty: { select: { fullName: true, email: true } },
        enrollments: { include: { student: true } },
        assessments: {
          include: {
            questions: {
              include: { courseOutcome: true },
              orderBy: { questionNumber: 'asc' },
            },
          },
          orderBy: { code: 'asc' },
        },
        attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (!offering) {
      return NextResponse.json({ error: 'Course offering not found' }, { status: 404 });
    }

    // Fetch marks for this offering
    const marks = await prisma.studentMark.findMany({
      where: { courseOfferingId: offering.id },
      include: { question: true, student: true },
    });

    let runSummary: any = null;
    if (offering.attainmentRuns.length > 0) {
      try {
        const payload = JSON.parse(offering.attainmentRuns[0].resultsPayload);
        runSummary = payload.summary || payload;
      } catch (e) {
        console.warn('Could not parse attainment run payload');
      }
    }

    const dossierHash = crypto
      .createHash('sha256')
      .update(JSON.stringify({ offeringId: offering.id, marksCount: marks.length, generatedAt: new Date().toISOString() }))
      .digest('hex');

    return NextResponse.json({
      success: true,
      allOfferings: allOfferings.map((o) => ({
        id: o.id,
        code: o.course.code,
        name: o.course.name,
        semester: o.course.semester,
        academicYear: o.academicYear,
        section: o.section,
        faculty: o.faculty?.fullName,
      })),
      dossier: {
        meta: {
          documentTitle: `Course Master Dossier: ${offering.course.code} - ${offering.course.name}`,
          academicYear: offering.academicYear,
          semester: offering.semester,
          section: offering.section,
          facultyInCharge: offering.faculty ? offering.faculty.fullName : 'Prof. David Chen',
          institution: offering.course.program.department.institution.name,
          department: offering.course.program.department.name,
          program: offering.course.program.name,
          regulation: offering.course.regulation ? offering.course.regulation.name : 'R2022',
          credits: offering.course.credits,
          lectureHours: offering.course.lectureHours,
          tutorialHours: offering.course.tutorialHours,
          practicalHours: offering.course.practicalHours,
          enrolledCount: offering.enrollments.length,
          generatedAt: new Date().toISOString(),
          sha256Checksum: dossierHash,
        },
        courseOutcomes: offering.course.courseOutcomes.map((co: any) => ({
          code: co.code,
          description: co.description,
          bloomLevel: co.bloomLevel,
          targetPercentage: co.targetPercentage,
          mappings: co.coPoMappings.map((m: any) => ({
            po: m.programOutcome.code,
            level: m.correlationLevel,
            justification: m.justification,
          })),
        })),
        assessments: offering.assessments.map((a: any) => ({
          name: a.name,
          code: a.code,
          type: a.type,
          maxMarks: a.maxMarks,
          questions: a.questions.map((q: any) => ({
            number: q.questionNumber,
            maxMarks: q.maxMarks,
            co: q.courseOutcome.code,
            bloom: q.bloomLevel,
          })),
        })),
        attainmentSummary: runSummary,
        rawMarksCount: marks.length,
      },
    });
  } catch (error) {
    console.error('Course file dossier error:', error);
    return NextResponse.json({ error: 'Internal server error generating dossier' }, { status: 500 });
  }
}
