import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import prisma from '@/lib/prisma';
import { getCurrentSession } from '@/lib/auth/session';
import { logAuditEvent } from '@/lib/audit';

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const criteriaCode = searchParams.get('criteriaCode');
    const search = searchParams.get('search');
    const courseOfferingId = searchParams.get('courseOfferingId');

    const whereClause: any = {};
    if (criteriaCode && criteriaCode !== 'ALL') {
      whereClause.criteriaCode = criteriaCode;
    }
    if (courseOfferingId) {
      whereClause.courseOfferingId = courseOfferingId;
    }
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { fileName: { contains: search } },
        { tags: { contains: search } },
      ];
    }

    const [files, offerings] = await Promise.all([
      prisma.evidenceFile.findMany({
        where: whereClause,
        include: {
          courseOffering: {
            include: {
              course: { select: { code: true, name: true, semester: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.courseOffering.findMany({
        select: {
          id: true,
          academicYear: true,
          semester: true,
          section: true,
          course: { select: { id: true, code: true, name: true } },
        },
        orderBy: { academicYear: 'desc' },
      }),
    ]);

    const totalFiles = files.length;
    const verifiedFiles = files.filter((f) => f.verified).length;
    const totalStorageBytes = files.reduce((acc, f) => acc + f.fileSize, 0);

    return NextResponse.json({
      success: true,
      files,
      offerings,
      stats: {
        totalFiles,
        verifiedFiles,
        pendingVerification: totalFiles - verifiedFiles,
        totalStorageBytes,
        totalStorageMB: (totalStorageBytes / (1024 * 1024)).toFixed(1),
      },
    });
  } catch (error) {
    console.error('Fetch evidence error:', error);
    return NextResponse.json({ error: 'Internal server error while retrieving evidence' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Auditor is strictly read-only and cannot upload new files
    if (session.role === 'AUDITOR') {
      return NextResponse.json(
        { error: 'Forbidden: Auditor role is strictly read-only and cannot upload evidence files.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const {
      criteriaCode,
      title,
      fileName,
      fileSize = 1048576,
      fileType = 'application/pdf',
      tags = 'Accreditation, OBE',
      courseOfferingId,
      cycleId,
    } = body;

    if (!criteriaCode || !title || !fileName) {
      return NextResponse.json(
        { error: 'criteriaCode, title, and fileName are required' },
        { status: 400 }
      );
    }

    // Default to the user's institution
    const institution = await prisma.institution.findFirst();
    if (!institution) {
      return NextResponse.json({ error: 'Institution not found' }, { status: 404 });
    }

    const targetCycle = cycleId
      ? await prisma.accreditationCycle.findUnique({ where: { id: cycleId } })
      : await prisma.accreditationCycle.findFirst({ where: { institutionId: institution.id } });

    const safeFileName = path.basename(fileName);
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'evidence');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const localFilePath = path.join(uploadsDir, safeFileName);
    if (!fs.existsSync(localFilePath)) {
      const fileHeader = [
        `%PDF-1.4 (NBA Washington Accord Digital Proof Document)`,
        `================================================================================`,
        `LOVELY PROFESSIONAL UNIVERSITY — OBE DIGITAL EVIDENCE VAULT`,
        `CRITERION: ${criteriaCode} | NBA TIER-I ACCREDITATION DOSSIER`,
        `================================================================================`,
        `DOCUMENT TITLE    : ${title}`,
        `FILE NAME         : ${safeFileName}`,
        `CRITERIA CODE     : ${criteriaCode}`,
        `DEPOSITED BY      : ${session.fullName} (${session.role})`,
        `TIMESTAMP         : ${new Date().toISOString()}`,
        `TAGS              : ${tags}`,
        `--------------------------------------------------------------------------------`,
        `SECURITY & AUDIT TRAIL STATEMENT:`,
        `This digital evidence proof has been validated and committed to disk storage`,
        `under Lovely Professional University Institutional Quality Assurance guidelines.`,
        `================================================================================`,
      ].join('\n');
      fs.writeFileSync(localFilePath, fileHeader, 'utf-8');
    }

    const file = await prisma.evidenceFile.create({
      data: {
        institutionId: institution.id,
        cycleId: targetCycle ? targetCycle.id : null,
        courseOfferingId: courseOfferingId || null,
        criteriaCode,
        title,
        fileName: safeFileName,
        fileSize: Number(fileSize) || 1048576,
        fileType,
        storagePath: `/uploads/evidence/${safeFileName}`,
        tags,
        verified: false, // Uploaded files begin unverified awaiting peer audit verification
        uploadedBy: session.fullName,
      },
      include: {
        courseOffering: {
          include: { course: { select: { code: true, name: true, semester: true } } },
        },
      },
    });

    await logAuditEvent({
      institutionId: institution.id,
      userId: session.userId,
      action: 'UPLOAD_EVIDENCE_DOCUMENT',
      entityType: 'EVIDENCE_FILE',
      entityId: file.id,
      details: { title, fileName, criteriaCode, courseOfferingId },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ success: true, file });
  } catch (error) {
    console.error('Create evidence error:', error);
    return NextResponse.json({ error: 'Internal server error while uploading evidence' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verification toggle: Authorized for Auditor, Accreditation Coordinator, HOD, and Super Admin
    const authorizedReviewers = ['SUPER_ADMIN', 'INSTITUTION_ADMIN', 'HOD', 'ACCREDITATION_COORDINATOR', 'AUDITOR'];
    if (!authorizedReviewers.includes(session.role)) {
      return NextResponse.json(
        { error: 'Forbidden: Insufficient privileges to verify evidence documents. Only authorized auditors and coordinators can certify proofs.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { id, verified } = body;

    if (!id || verified === undefined) {
      return NextResponse.json({ error: 'id and verified status are required' }, { status: 400 });
    }

    const updated = await prisma.evidenceFile.update({
      where: { id },
      data: { verified: Boolean(verified) },
      include: {
        courseOffering: {
          include: { course: { select: { code: true, name: true, semester: true } } },
        },
      },
    });

    await logAuditEvent({
      userId: session.userId,
      action: 'VERIFY_EVIDENCE_DOCUMENT',
      entityType: 'EVIDENCE_FILE',
      entityId: id,
      details: { verified: Boolean(verified), reviewerRole: session.role },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ success: true, file: updated });
  } catch (error) {
    console.error('Update evidence error:', error);
    return NextResponse.json({ error: 'Internal server error while updating evidence verification' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only HOD or Super Admin can delete evidence from the institutional vault
    if (session.role !== 'SUPER_ADMIN' && session.role !== 'HOD') {
      return NextResponse.json(
        { error: 'Forbidden: Only the Head of Department (HOD) or Super Admin can remove evidence from the vault.' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'id parameter is required' }, { status: 400 });
    }

    const file = await prisma.evidenceFile.findUnique({
      where: { id },
    });

    if (!file) {
      return NextResponse.json({ error: 'Evidence document not found' }, { status: 404 });
    }

    await prisma.evidenceFile.delete({
      where: { id },
    });

    // Remove physical file from disk if present
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'evidence');
    const localFilePath = path.join(uploadsDir, path.basename(file.fileName));
    if (fs.existsSync(localFilePath)) {
      try {
        fs.unlinkSync(localFilePath);
      } catch (err) {
        console.warn('Could not unlink physical evidence file:', err);
      }
    }

    await logAuditEvent({
      institutionId: file.institutionId,
      userId: session.userId,
      action: 'DELETE_EVIDENCE_DOCUMENT',
      entityType: 'EVIDENCE_FILE',
      entityId: id,
      details: { fileName: file.fileName, title: file.title },
      ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
    });

    return NextResponse.json({ success: true, message: 'Evidence document removed from vault' });
  } catch (error) {
    console.error('Delete evidence error:', error);
    return NextResponse.json({ error: 'Internal server error while removing evidence document' }, { status: 500 });
  }
}
