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
    const programId = searchParams.get('programId');
    const semester = searchParams.get('semester');
    const regulationId = searchParams.get('regulationId');

    if (!programId) {
      return NextResponse.json({ error: 'Program ID is required' }, { status: 400 });
    }

    // 1. Fetch Program Details with Department
    const program = await prisma.program.findUnique({
      where: { id: programId },
      include: {
        department: { select: { id: true, name: true, code: true, institutionId: true } },
        regulations: { where: { status: 'ACTIVE' }, select: { id: true, code: true, name: true } },
      },
    });

    if (!program) {
      return NextResponse.json({ error: 'Program not found' }, { status: 404 });
    }

    // 2. Fetch Program Outcomes (POs 1–12)
    const programOutcomes = await prisma.programOutcome.findMany({
      where: { programId, status: 'ACTIVE' },
      orderBy: { code: 'asc' },
    });

    // Sort POs numerically PO1 .. PO12
    programOutcomes.sort((a, b) => {
      const numA = parseInt(a.code.replace('PO', ''), 10) || 0;
      const numB = parseInt(b.code.replace('PO', ''), 10) || 0;
      return numA - numB;
    });

    // 3. Fetch Program Specific Outcomes (PSOs)
    const programSpecificOutcomes = await prisma.programSpecificOutcome.findMany({
      where: { programId, status: 'ACTIVE' },
      orderBy: { code: 'asc' },
    });

    programSpecificOutcomes.sort((a, b) => {
      const numA = parseInt(a.code.replace('PSO', ''), 10) || 0;
      const numB = parseInt(b.code.replace('PSO', ''), 10) || 0;
      return numA - numB;
    });

    // 4. Build course filter
    const courseWhere: any = {
      programId,
      status: 'ACTIVE',
    };

    if (semester && semester !== 'ALL') {
      const semNum = parseInt(semester, 10);
      if (!isNaN(semNum)) {
        courseWhere.semester = semNum;
      }
    }

    if (regulationId && regulationId !== 'ALL') {
      courseWhere.regulationId = regulationId;
    }

    // 5. Fetch Courses with their Course Outcomes and Mappings
    const courses = await prisma.course.findMany({
      where: courseWhere,
      include: {
        regulation: { select: { id: true, code: true } },
        courseOutcomes: {
          where: { status: { not: 'ARCHIVED' } },
          include: {
            coPoMappings: true,
            coPsoMappings: true,
          },
        },
      },
      orderBy: [{ semester: 'asc' }, { code: 'asc' }],
    });

    // 6. Compute Course-Level Averages for each PO and PSO
    const courseMatrix = courses.map((course) => {
      const poAverages: Record<string, number | null> = {};
      const psoAverages: Record<string, number | null> = {};

      // PO Averages
      programOutcomes.forEach((po) => {
        let sum = 0;
        let count = 0;
        course.courseOutcomes.forEach((co) => {
          const mapping = co.coPoMappings.find((m) => m.programOutcomeId === po.id);
          if (mapping && mapping.correlationLevel > 0) {
            sum += mapping.correlationLevel;
            count += 1;
          }
        });
        poAverages[po.id] = count > 0 ? parseFloat((sum / count).toFixed(2)) : null;
      });

      // PSO Averages
      programSpecificOutcomes.forEach((pso) => {
        let sum = 0;
        let count = 0;
        course.courseOutcomes.forEach((co) => {
          const mapping = co.coPsoMappings.find((m) => m.programSpecificOutcomeId === pso.id);
          if (mapping && mapping.correlationLevel > 0) {
            sum += mapping.correlationLevel;
            count += 1;
          }
        });
        psoAverages[pso.id] = count > 0 ? parseFloat((sum / count).toFixed(2)) : null;
      });

      const mappedPoCount = Object.values(poAverages).filter((v) => v !== null).length;
      const mappedPsoCount = Object.values(psoAverages).filter((v) => v !== null).length;

      return {
        id: course.id,
        code: course.code,
        name: course.name,
        semester: course.semester,
        credits: course.credits,
        type: course.type,
        regulationCode: course.regulation?.code || '—',
        coCount: course.courseOutcomes.length,
        mappedPoCount,
        mappedPsoCount,
        hasMappings: mappedPoCount > 0 || mappedPsoCount > 0,
        poAverages,
        psoAverages,
      };
    });

    // 7. Compute Overall Program Articulation Averages (Average across courses contributing to each PO)
    const programPoAverages: Record<string, { avg: number | null; contributingCourses: number }> = {};
    programOutcomes.forEach((po) => {
      let sum = 0;
      let count = 0;
      courseMatrix.forEach((c) => {
        const val = c.poAverages[po.id];
        if (val !== null && val > 0) {
          sum += val;
          count += 1;
        }
      });
      programPoAverages[po.id] = {
        avg: count > 0 ? parseFloat((sum / count).toFixed(2)) : null,
        contributingCourses: count,
      };
    });

    const programPsoAverages: Record<string, { avg: number | null; contributingCourses: number }> = {};
    programSpecificOutcomes.forEach((pso) => {
      let sum = 0;
      let count = 0;
      courseMatrix.forEach((c) => {
        const val = c.psoAverages[pso.id];
        if (val !== null && val > 0) {
          sum += val;
          count += 1;
        }
      });
      programPsoAverages[pso.id] = {
        avg: count > 0 ? parseFloat((sum / count).toFixed(2)) : null,
        contributingCourses: count,
      };
    });

    const totalCourses = courseMatrix.length;
    const mappedCourses = courseMatrix.filter((c) => c.hasMappings).length;
    const completenessPercentage =
      totalCourses > 0 ? Math.round((mappedCourses / totalCourses) * 100) : 0;

    return NextResponse.json({
      program: {
        id: program.id,
        code: program.code,
        name: program.name,
        department: program.department,
        regulations: program.regulations,
      },
      programOutcomes,
      programSpecificOutcomes,
      courses: courseMatrix,
      programPoAverages,
      programPsoAverages,
      summary: {
        totalCourses,
        mappedCourses,
        completenessPercentage,
      },
    });
  } catch (error) {
    console.error('Fetch program articulation matrix error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve program articulation matrix' },
      { status: 500 }
    );
  }
}
