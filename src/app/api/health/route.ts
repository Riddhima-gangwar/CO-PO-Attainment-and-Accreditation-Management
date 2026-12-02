import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const [courses, assessments, studentMarks] = await Promise.all([
      prisma.course.count(),
      prisma.assessment.count(),
      prisma.studentMark.count(),
    ]);

    return NextResponse.json(
      {
        status: 'healthy',
        database: 'connected',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        counts: {
          courses,
          assessments,
          studentMarks,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Health check failed:', error);
    return NextResponse.json(
      {
        status: 'unhealthy',
        database: 'disconnected',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
      { status: 500 }
    );
  }
}
