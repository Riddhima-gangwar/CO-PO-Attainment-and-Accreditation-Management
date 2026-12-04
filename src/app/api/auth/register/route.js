import { NextResponse } from 'next/server';
import { connectToDatabase, getDbConnectionState } from '@/lib/mongodb';
import { User } from '@/models/User';
import { hashPassword, signSessionToken, AUTH_COOKIE_NAME, USER_ROLES, SESSION_EXPIRATION_SECONDS, authenticateRequest } from '@/lib/auth';
export async function POST(request) {
    try {
        const body = await request.json();
        const { name, email, password, role = 'Faculty', department, designation } = body;
        if (!name || !email || !password) {
            return NextResponse.json({ success: false, error: 'Name, email, and password are required' }, { status: 400 });
        }
        const validRoles = USER_ROLES.map((r) => r.id);
        if (!validRoles.includes(role)) {
            return NextResponse.json({ success: false, error: `Invalid role specified. Must be one of: ${validRoles.join(', ')}` }, { status: 400 });
        }
        // Issue #3 fix: public self-registration may only create Faculty accounts.
        // Privileged roles (Admin, HOD, Accreditation) require an authenticated Admin
        // caller — e.g. the /users "Add User" page, which sends the admin session cookie.
        const caller = authenticateRequest(request);
        const isAdminCaller = caller.authenticated && caller.user && caller.user.role === 'Admin';
        const PRIVILEGED_ROLES = ['Admin', 'HOD', 'Accreditation'];
        if (!isAdminCaller && PRIVILEGED_ROLES.includes(role)) {
            return NextResponse.json({ success: false, error: 'Self-registration is limited to Faculty accounts. Privileged roles must be provisioned by an administrator.' }, { status: 403 });
        }
        try {
            await connectToDatabase();
        }
        catch (err) {
            const msg = err instanceof Error ? err.message : 'Database error';
            return NextResponse.json({
                success: false,
                error: `Could not connect to MongoDB at localhost:27017: ${msg}. Please ensure MongoDB service is running.`,
            }, { status: 503 });
        }
        const cleanEmail = email.trim().toLowerCase();
        const existing = await User.findOne({ email: cleanEmail });
        if (existing) {
            return NextResponse.json({ success: false, error: 'An account with this email address already exists' }, { status: 409 });
        }
        const newUser = await User.create({
            name: name.trim(),
            email: cleanEmail,
            password: hashPassword(password),
            role,
            department: department?.trim() || 'Computer Science & Engineering',
            designation: designation?.trim() || `${role} Member`,
            isActive: true,
        });
        const userPayload = {
            id: newUser._id.toString(),
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            department: newUser.department,
        };
        const token = signSessionToken({
            userId: userPayload.id,
            name: userPayload.name,
            email: userPayload.email,
            role: userPayload.role,
            department: userPayload.department,
        });
        const expiresAt = Date.now() + SESSION_EXPIRATION_SECONDS * 1000;
        const response = NextResponse.json({
            success: true,
            message: `User created successfully as ${role}`,
            user: userPayload,
            token,
            expiresIn: SESSION_EXPIRATION_SECONDS,
            expiresAt,
            database: getDbConnectionState(),
        });
        response.cookies.set(AUTH_COOKIE_NAME, token, {
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            maxAge: SESSION_EXPIRATION_SECONDS, // 15 minutes (900s)
            expires: new Date(expiresAt),
        });
        return response;
    }
    catch (err) {
        const message = err instanceof Error ? err.message : 'Registration failed';
        return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
}
