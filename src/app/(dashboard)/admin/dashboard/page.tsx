'use client';

import React, { useState, useEffect } from 'react';
import { ShieldCheck, UserPlus, KeyRound, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface AdminUserItem {
  id: string;
  email: string;
  fullName: string;
  role: 'HOD' | 'FACULTY';
  status: 'ACTIVE' | 'INACTIVE';
  department?: { id: string; code: string; name: string } | null;
}

interface DepartmentOption {
  id: string;
  code: string;
  name: string;
}

export default function SuperAdminDashboardPage() {
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Create form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'HOD' | 'FACULTY'>('FACULTY');
  const [departmentId, setDepartmentId] = useState('');
  const [password, setPassword] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  // Inline password reset
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load admin panel.');
      setUsers(data.users || []);
      const depts: DepartmentOption[] = data.departments || [];
      setDepartments(depts);
      if (!departmentId && depts[0]?.id) setDepartmentId(depts[0].id);
    } catch (err: any) {
      showToast('error', err?.message || 'Unable to load users');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, role, departmentId, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to create account.');
      showToast('success', `Created ${role} account for ${fullName}.`);
      setFullName('');
      setEmail('');
      setPassword('');
      loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error creating user');
    } finally {
      setIsCreating(false);
    }
  };

  const handleToggleStatus = async (u: AdminUserItem) => {
    const nextStatus = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to update status.');
      showToast('success', `${u.fullName} marked ${nextStatus}.`);
      loadData();
    } catch (err: any) {
      showToast('error', err?.message || 'Error updating status');
    }
  };

  const handleResetCredential = async (userId: string) => {
    if (resetPasswordVal.length < 6) {
      showToast('error', 'Password must be at least 6 characters.');
      return;
    }
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, newPassword: resetPasswordVal }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to reset password.');
      showToast('success', 'Password updated successfully.');
      setResetTargetId(null);
      setResetPasswordVal('');
    } catch (err: any) {
      showToast('error', err?.message || 'Error resetting password');
    }
  };

  return (
    <div className="space-y-6 pt-4 pb-16 font-sans">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl text-xs font-bold flex items-center gap-3 border ${
            toast.type === 'success'
              ? 'bg-[#1E293B] text-white border-slate-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-slate-900 text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-[#EA580C]" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">
              Super Admin — User &amp; Credential Management
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Create HOD and Faculty accounts, toggle status, and issue credentials.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={loadData}
          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Create User Form */}
      <form
        onSubmit={handleCreateUser}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <div className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-[#EA580C]" />
          <span>Create HOD / Faculty Account</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full Name"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (e.g. prof@outcome360.edu)"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as 'HOD' | 'FACULTY')}
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          >
            <option value="FACULTY">FACULTY</option>
            <option value="HOD">HOD</option>
          </select>
          <select
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            required
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          >
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.code} — {d.name}
              </option>
            ))}
          </select>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Initial Password (min 6)"
            className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-slate-900"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isCreating}
            className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#D94F1E] text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
          >
            {isCreating ? 'Creating...' : 'Create Account'}
          </button>
        </div>
      </form>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Role</th>
                <th className="py-3 px-5">Department</th>
                <th className="py-3 px-5">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-5 font-bold text-slate-900">{u.fullName}</td>
                  <td className="py-3 px-5 font-mono text-slate-600">{u.email}</td>
                  <td className="py-3 px-5">
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-black text-slate-800">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-slate-700 font-medium">
                    {u.department ? `${u.department.code} — ${u.department.name}` : '—'}
                  </td>
                  <td className="py-3 px-5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                        u.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(u)}
                      className="px-3 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                    >
                      {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                    {resetTargetId === u.id ? (
                      <span className="inline-flex items-center gap-1.5">
                        <input
                          type="password"
                          value={resetPasswordVal}
                          onChange={(e) => setResetPasswordVal(e.target.value)}
                          placeholder="New pass"
                          className="w-28 px-2 py-1 rounded-lg border border-slate-300 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleResetCredential(u.id)}
                          className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetId(u.id);
                          setResetPasswordVal('');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-900 hover:bg-[#EA580C] text-white font-bold cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset Pass</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
