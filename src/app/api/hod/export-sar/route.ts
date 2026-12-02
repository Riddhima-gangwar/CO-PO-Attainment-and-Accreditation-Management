import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth/session';

const ADMIN_ROLES = new Set(['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ADMIN']);

async function resolveTargetDepartmentId(
  user: NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>,
  requestedDepartmentId: string | null
): Promise<string | null> {
  const isAdmin = ADMIN_ROLES.has(user.role);
  if (!isAdmin && user.role !== 'HOD') return null;
  if (isAdmin && requestedDepartmentId) {
    return requestedDepartmentId;
  }
  if (user.departmentId) {
    return user.departmentId;
  }
  if (isAdmin) {
    const firstDept = await prisma.department.findFirst({
      where: {
        status: 'ACTIVE',
        ...(user.institutionId ? { institutionId: user.institutionId } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return firstDept?.id ?? null;
  }
  return null;
}

function csvCell(val: unknown): string {
  const str = val === null || val === undefined ? '' : String(val);
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedDepartmentId = searchParams.get('departmentId')?.trim() || null;
    const targetDepartmentId = await resolveTargetDepartmentId(user, requestedDepartmentId);

    if (!targetDepartmentId) {
      return NextResponse.json(
        { error: 'No department assigned to this account.' },
        { status: 403 }
      );
    }

    const department = await prisma.department.findUnique({
      where: { id: targetDepartmentId },
      include: {
        institution: { select: { name: true, code: true } },
        users: {
          where: { role: 'HOD', status: 'ACTIVE' },
          select: { fullName: true, email: true },
          take: 1,
        },
      },
    });

    if (!department) {
      return NextResponse.json({ error: 'Department not found' }, { status: 404 });
    }

    const [
      studentCount,
      courseOutcomes,
      programs,
      attainmentRuns,
      lockLog,
      cqiLogs,
    ] = await Promise.all([
      prisma.student.count({
        where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
      }),
      prisma.courseOutcome.findMany({
        where: {
          course: { program: { departmentId: targetDepartmentId }, status: 'ACTIVE' },
        },
        include: {
          course: {
            include: {
              offerings: {
                include: {
                  faculty: { select: { fullName: true } },
                  attainmentRuns: { orderBy: { createdAt: 'desc' }, take: 1 },
                },
              },
            },
          },
        },
        orderBy: [{ course: { code: 'asc' } }, { code: 'asc' }],
      }),
      prisma.program.findMany({
        where: { departmentId: targetDepartmentId, status: 'ACTIVE' },
        include: {
          programOutcomes: {
            where: { status: 'ACTIVE' },
            include: {
              coPoMappings: {
                where: { correlationLevel: { gt: 0 } },
                include: {
                  courseOutcome: {
                    include: { course: { select: { id: true, code: true } } },
                  },
                },
              },
            },
          },
          programSpecificOutcomes: {
            where: { status: 'ACTIVE' },
            include: {
              coPsoMappings: {
                where: { correlationLevel: { gt: 0 } },
                include: {
                  courseOutcome: {
                    include: { course: { select: { id: true, code: true } } },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.attainmentRun.findMany({
        where: {
          courseOffering: { course: { program: { departmentId: targetDepartmentId } } },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          courseOffering: { select: { courseId: true } },
        },
      }),
      prisma.auditLog.findFirst({
        where: {
          action: 'LOCK_DEPARTMENT_ATTAINMENT',
          entityType: 'DEPARTMENT',
          entityId: targetDepartmentId,
        },
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { fullName: true } } },
      }),
      prisma.auditLog.findMany({
        where: {
          action: 'ISSUE_CQI_DIRECTIVE',
          entityType: 'DEPARTMENT',
          entityId: targetDepartmentId,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    let lockMeta: Record<string, any> = {};
    if (lockLog?.details) {
      try {
        lockMeta = JSON.parse(lockLog.details);
      } catch {
        lockMeta = {};
      }
    }

    // Build CO & Course attainment maps
    const courseScoreMap = new Map<string, number>();
    const coScoreMap = new Map<string, number>();
    for (const run of attainmentRuns) {
      const cId = run.courseOffering.courseId;
      if (!courseScoreMap.has(cId)) courseScoreMap.set(cId, run.overallScore);
      if (run.resultsPayload) {
        try {
          const parsed = JSON.parse(run.resultsPayload);
          const coList = Array.isArray(parsed?.summary?.coResults)
            ? parsed.summary.coResults
            : Array.isArray(parsed?.coResults)
              ? parsed.coResults
              : [];
          for (const item of coList) {
            const code = String(item.coCode || item.code || '').toUpperCase();
            if (code && typeof item.finalAttainment === 'number') {
              const key = `${cId}::${code}`;
              if (!coScoreMap.has(key)) coScoreMap.set(key, item.finalAttainment);
            }
          }
        } catch {
          // Ignore malformed payload
        }
      }
    }

    const lines: string[] = [];

    // SECTION 1: Department & Accreditation Governance Header
    lines.push([csvCell('SECTION 1: DEPARTMENT & ACCREDITATION GOVERNANCE HEADER')].join(','));
    lines.push([csvCell('Institution'), csvCell(department.institution?.name || 'Lovely Professional University')].join(','));
    lines.push([csvCell('Department'), csvCell(`${department.name} (${department.code})`)].join(','));
    lines.push([csvCell('Head of Department'), csvCell(department.users[0]?.fullName || user.fullName)].join(','));
    lines.push([csvCell('Active Student Cohort'), csvCell(studentCount)].join(','));
    lines.push([csvCell('Attainment Lock Status'), csvCell(lockLog ? 'LOCKED' : 'UNLOCKED')].join(','));
    lines.push([csvCell('SHA-256 Cryptographic Seal'), csvCell(lockMeta.sha256Hash || 'NOT_LOCKED')].join(','));
    lines.push([csvCell('Locked Timestamp'), csvCell(lockMeta.lockedAt || '—')].join(','));
    lines.push([csvCell('Export Generated At'), csvCell(new Date().toISOString())].join(','));
    lines.push('');

    // SECTION 2: Course Outcome (CO) Attainment Ledger
    lines.push([csvCell('SECTION 2: COURSE OUTCOME (CO) ATTAINMENT LEDGER')].join(','));
    lines.push([
      csvCell('Course Code'),
      csvCell('Course Title'),
      csvCell('CO Code'),
      csvCell('Bloom Level'),
      csvCell('Faculty'),
      csvCell('Direct (80%)'),
      csvCell('Indirect (20%)'),
      csvCell('Final Attainment %'),
      csvCell('Status'),
    ].join(','));

    for (const co of courseOutcomes) {
      const off = co.course.offerings[0];
      let directPct = '—';
      let indirectPct = '—';
      let finalPct = '—';
      let status = 'PENDING';

      const run = off?.attainmentRuns[0];
      if (run?.resultsPayload) {
        try {
          const parsed = JSON.parse(run.resultsPayload);
          const coList = Array.isArray(parsed?.summary?.coResults)
            ? parsed.summary.coResults
            : [];
          const match = coList.find(
            (x: any) => String(x.coCode || x.code || '').toUpperCase() === co.code.toUpperCase()
          );
          if (match) {
            if (typeof match.directAttainment === 'number') {
              directPct = `${((match.directAttainment / 3) * 100).toFixed(1)}%`;
            }
            if (typeof match.indirectAttainment === 'number') {
              indirectPct = `${((match.indirectAttainment / 3) * 100).toFixed(1)}%`;
            }
            if (typeof match.finalAttainment === 'number') {
              const pct = Number(((match.finalAttainment / 3) * 100).toFixed(1));
              finalPct = `${pct}%`;
              status = pct >= 80 ? 'MET' : 'GAP';
            }
          }
        } catch {
          // Ignore invalid JSON
        }
      }

      lines.push([
        csvCell(co.course.code),
        csvCell(co.course.name),
        csvCell(co.code),
        csvCell(co.bloomLevel),
        csvCell(off?.faculty?.fullName || 'Unassigned'),
        csvCell(directPct),
        csvCell(indirectPct),
        csvCell(finalPct),
        csvCell(status),
      ].join(','));
    }
    lines.push('');

    // SECTION 3: Program Outcome (PO1-PO12 & PSO1-PSO2) Weighted Rollup Matrix
    lines.push([csvCell('SECTION 3: PROGRAM OUTCOME (PO1-PO12 & PSO1-PSO2) WEIGHTED ROLLUP MATRIX')].join(','));
    lines.push([
      csvCell('Outcome Code'),
      csvCell('Type'),
      csvCell('Title'),
      csvCell('Target (0-3.0)'),
      csvCell('Attained Score (0-3.0)'),
      csvCell('Attained %'),
      csvCell('Status'),
    ].join(','));

    const allOutcomes: Array<{
      code: string;
      type: 'PO' | 'PSO';
      title: string;
      target: number;
      mappings: Array<{
        correlationLevel: number;
        courseOutcome: { code: string; course: { id: string } };
      }>;
    }> = [];

    for (const prog of programs) {
      for (const po of prog.programOutcomes) {
        allOutcomes.push({
          code: po.code,
          type: 'PO',
          title: po.title,
          target: po.targetScore || 2.0,
          mappings: po.coPoMappings,
        });
      }
      for (const pso of prog.programSpecificOutcomes) {
        allOutcomes.push({
          code: pso.code,
          type: 'PSO',
          title: pso.title,
          target: pso.targetScore || 2.0,
          mappings: pso.coPsoMappings,
        });
      }
    }

    allOutcomes.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'PO' ? -1 : 1;
      return a.code.localeCompare(b.code, undefined, { numeric: true });
    });

    for (const out of allOutcomes) {
      let wSum = 0;
      let wTotal = 0;
      for (const m of out.mappings) {
        const key = `${m.courseOutcome.course.id}::${m.courseOutcome.code.toUpperCase()}`;
        const sc = coScoreMap.get(key) ?? courseScoreMap.get(m.courseOutcome.course.id) ?? null;
        if (sc !== null) {
          wSum += sc * m.correlationLevel;
          wTotal += m.correlationLevel;
        }
      }
      const score = wTotal > 0 ? Number((wSum / wTotal).toFixed(2)) : null;
      const pct = score !== null ? `${((score / 3) * 100).toFixed(1)}%` : '—';
      const status = score === null ? 'PENDING' : score >= out.target ? 'MET' : 'GAP';

      lines.push([
        csvCell(out.code),
        csvCell(out.type),
        csvCell(out.title),
        csvCell(out.target.toFixed(2)),
        csvCell(score !== null ? score.toFixed(2) : 'Pending'),
        csvCell(pct),
        csvCell(status),
      ].join(','));
    }
    lines.push('');

    // SECTION 4: Closed-Loop CQI Directives Summary
    lines.push([csvCell('SECTION 4: CLOSED-LOOP CQI DIRECTIVES SUMMARY')].join(','));
    lines.push([
      csvCell('Directive ID'),
      csvCell('Course Code'),
      csvCell('CO Code'),
      csvCell('Faculty'),
      csvCell('Intervention Type'),
      csvCell('Due Date'),
      csvCell('Status'),
      csvCell('Notes'),
    ].join(','));

    for (const log of cqiLogs) {
      let meta: Record<string, any> = {};
      try {
        meta = log.details ? JSON.parse(log.details) : {};
      } catch {
        meta = {};
      }
      lines.push([
        csvCell(log.id),
        csvCell(meta.courseCode || '—'),
        csvCell(meta.coCode || 'All COs'),
        csvCell(meta.facultyName || '—'),
        csvCell(meta.interventionType || '—'),
        csvCell(meta.dueDate || '—'),
        csvCell(meta.status || 'OPEN'),
        csvCell(meta.notes || ''),
      ].join(','));
    }

    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `NBA_SAR_Criterion3_${department.code}_${dateStr}.csv`;

    return new NextResponse(lines.join('\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error('HOD Export SAR API error:', error);
    return NextResponse.json(
      { error: 'Failed to export NBA SAR Criterion 3 dossier' },
      { status: 500 }
    );
  }
}
