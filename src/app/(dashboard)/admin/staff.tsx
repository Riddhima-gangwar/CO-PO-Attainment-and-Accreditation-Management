'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AdminToasts, Field, MutationForm } from './controls';
import { input, panel } from './styles';

export type Staff = { id: string; email: string; fullName: string; role: string; status: string; phone: string|null; departmentId: string|null; lastLoginAt: Date|null };
type Dept = { id: string; code: string; name: string };
const url = '/api/admin/users';
const roles = ['FACULTY', 'HOD'];
const display = (s: string) => s.replaceAll('_',' ');

export function StaffDirectory({ users, departments, actorId, actorRole, security = false }: { users: Staff[]; departments: Dept[]; actorId: string; actorRole: string; security?: boolean }) {
  const [query, search] = useState('');
  const [role, filterRole] = useState('');
  const [dept, filterDept] = useState('');
  const [status, filterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [id, select] = useState('');
  const selected = users.find(u => u.id === id);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const selectedId = selected?.id;
  useEffect(() => {
    const dialog = dialogRef.current;
    if (selectedId && dialog && !dialog.open) dialog.showModal();
    if (!selectedId && dialog?.open) dialog.close();
  }, [selectedId]);
  const editable = selected && roles.includes(selected.role) && selected.id !== actorId;
  const rows = users.filter(u => (!role || role === u.role) && (!dept || dept === u.departmentId) &&
    (!status || status === u.status) && (u.email+' '+u.fullName).toLowerCase().includes(query.trim().toLowerCase()));
  const pages = Math.max(1,Math.ceil(rows.length/10));
  const current = Math.min(page,pages);
  const options = departments.map(d => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>);
  const activeOptions = departments.filter(d => !('status' in d) || d.status === 'ACTIVE').map(d => <option key={d.id} value={d.id}>{d.code} · {d.name}</option>);
  return <div className="space-y-4">
    {!security && <details className={panel}><summary className="cursor-pointer font-bold">Create staff account</summary>
      <MutationForm url={url} method="POST" label="Create account" reset><div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Full name"><input className={input} name="fullName" required /></Field>
        <Field label="University email"><input className={input} name="email" type="email" required /></Field>
        <Field label="Role"><select name="role" className={input}>{roles.map(r=><option key={r}>{r}</option>)}</select></Field>
        <Field label="Department"><select className={input} name="departmentId" required defaultValue=""><option value="" disabled>Select department</option>{activeOptions}</select></Field>
        <Field label="Login password"><input className={input} name="password" type="password" autoComplete="new-password" minLength={8} required /></Field>
      </div></MutationForm></details>}
    <section className={panel}>
      <div className="grid gap-2 sm:grid-cols-4" onChange={()=>setPage(1)}>
        <Field label="Search staff"><input value={query} onChange={e=>search(e.target.value)} placeholder="Name or email" className={input}/></Field>
        <Field label="Role"><select value={role} onChange={e=>filterRole(e.target.value)} className={input}><option value="">All roles</option>{[...new Set(users.map(u=>u.role))].sort().map(r=><option key={r} value={r}>{display(r)}</option>)}</select></Field>
        <Field label="Department"><select value={dept} onChange={e=>filterDept(e.target.value)} className={input}><option value="">All departments</option>{options}</select></Field>
        <Field label="Status"><select value={status} onChange={e=>filterStatus(e.target.value)} className={input}><option value="">All statuses</option>{[...new Set(users.map(u=>u.status))].map(s=><option key={s}>{s}</option>)}</select></Field>
      </div>
      <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Name','Email','Role','Department','Status','Actions'].map(h=><th className="p-2 text-xs text-slate-500" key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.slice((current-1)*10,current*10).map(u=><tr key={u.id} className="border-t border-slate-100">
          <td className="p-2 font-bold">{u.fullName}</td><td>{u.email}</td><td>{display(u.role)}</td><td>{departments.find(d=>d.id===u.departmentId)?.code || '—'}</td><td>{u.status}</td>
          <td><button type="button" aria-haspopup="dialog" aria-label={'View account for '+u.fullName} className="font-bold text-[#EA580C]" onClick={()=>select(u.id)}>View account</button></td></tr>)}</tbody></table></div>
      {!rows.length && <p className="py-4 text-sm">No matching staff accounts.</p>}
      <div className="mt-3 flex items-center justify-between text-xs"><button disabled={current<=1} onClick={()=>setPage(current-1)}>Previous</button><span>{rows.length} accounts · Page {current} of {pages}</span><button disabled={current>=pages} onClick={()=>setPage(current+1)}>Next</button></div>
    </section>
    <dialog ref={dialogRef} aria-labelledby="staff-account-title" onClose={() => select('')}
      className="fixed inset-0 m-auto max-h-[85dvh] w-[min(52rem,94vw)] max-w-none overflow-y-auto rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/45">
    {selected && <section className={panel} key={selected.id+selected.role+selected.status+selected.departmentId}><div className="flex justify-between"><h2 id="staff-account-title" className="font-bold">{selected.fullName}</h2><button type="button" className="rounded-lg border border-slate-200 px-3 py-1 text-sm" onClick={()=>dialogRef.current?.close()}>Close</button></div>
      <p className="mb-4 text-sm text-slate-600">{selected.email} · {display(selected.role)} · {selected.status} · Last login {selected.lastLoginAt ? new Date(selected.lastLoginAt).toLocaleDateString() : 'never recorded'}</p>
      <Link className="mb-3 inline-block text-sm font-bold text-[#EA580C]" href={'/admin/audit-logs?target='+encodeURIComponent(selected.id)}>View account audit history</Link>
      {editable && selected.status === 'PENDING_INVITE' ? <div className="flex flex-wrap gap-4">
        <MutationForm url={url} method="PATCH" label="Activate account" confirmText={'Activate '+selected.fullName+' with this password?'} reset>
          <input type="hidden" name="userId" value={selected.id}/><input type="hidden" name="status" value="ACTIVE"/>
          <Field label="Login password"><input className={input} name="newPassword" type="password" minLength={8} autoComplete="new-password" required/></Field>
        </MutationForm>
        <MutationForm url={url} method="PATCH" label="Deactivate account" confirmText={'Deactivate '+selected.fullName+'?'}><input type="hidden" name="userId" value={selected.id}/><input type="hidden" name="status" value="INACTIVE"/></MutationForm>
      </div> : editable ? <div className="space-y-4">
        {!security && <MutationForm url={url} method="PATCH" label="Save profile and access" confirmText={'Save access changes for '+selected.fullName+'? Role and department changes revoke existing sessions.'}>
          <input type="hidden" name="userId" value={selected.id}/><div className="grid gap-2 sm:grid-cols-4">
          <Field label="Full name"><input name="fullName" className={input} defaultValue={selected.fullName} required/></Field>
          <Field label="Phone"><input name="phone" className={input} defaultValue={selected.phone || ''}/></Field>
          <Field label="Role"><select className={input} name="role" defaultValue={selected.role}>{roles.map(r=><option key={r}>{r}</option>)}</select></Field>
          <Field label="Department"><select className={input} name="departmentId" required defaultValue={selected.departmentId || ''}><option value="" disabled>Select department</option>{activeOptions}</select></Field></div>
        </MutationForm>}
        <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-3">
          <MutationForm url={url} method="PATCH" label={selected.status==='ACTIVE'?'Deactivate':'Activate'} confirmText={'Change account status for '+selected.fullName+'?'}><input type="hidden" name="userId" value={selected.id}/><input type="hidden" name="status" value={selected.status==='ACTIVE'?'INACTIVE':'ACTIVE'}/></MutationForm>
          <MutationForm url={url} method="PATCH" label="Revoke sessions" confirmText={'Sign '+selected.fullName+' out of all sessions?'}><input type="hidden" name="userId" value={selected.id}/><input type="hidden" name="action" value="revoke"/></MutationForm>
          <MutationForm url={url} method="PATCH" label="Reset password" confirmText={'Reset the password and revoke sessions for '+selected.fullName+'?'} reset><input type="hidden" name="userId" value={selected.id}/><Field label="New password"><input name="newPassword" className={input} type="password" minLength={8} autoComplete="new-password" required/></Field></MutationForm>
        </div></div> : security && actorRole === 'SUPER_ADMIN' && selected.id !== actorId && selected.status === 'ACTIVE' ? (
          <MutationForm url={url} method="PATCH" label="Revoke sessions" confirmText={'Sign '+selected.fullName+' out of every session?'}>
            <input type="hidden" name="userId" value={selected.id}/><input type="hidden" name="action" value="revoke"/>
          </MutationForm>
        ) : <p className="text-sm">This role is protected from staff account changes.</p>}
    </section>}
    {selected && <AdminToasts account/>}
    </dialog>
  </div>;
}
