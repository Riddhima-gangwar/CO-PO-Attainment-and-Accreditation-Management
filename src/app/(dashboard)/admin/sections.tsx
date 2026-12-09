import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { userFields } from '@/lib/admin/governance';
import { academicSummary } from './academic-summary';
import { RolePermissions } from './role-permissions';
import { RefreshChecks } from './controls';
import { StaffDirectory } from './staff';
import { MutationForm, Field, DepartmentNameInput } from './controls';
import { panel, input } from './styles';
import { portalActor } from './context';

const titles: Record<string,string> = {
  dashboard:'Administration overview', staff:'Staff & roles', departments:'Departments',
  institution:'Institution settings', reviews:'Access reviews', security:'Security center',
  academics:'Academic overview', health:'System health',
};
const linkStyle = 'text-sm font-bold text-[#EA580C] hover:underline';
const human = (text: string) => text.replaceAll('_',' ').toLowerCase();
function Metrics({ values }: { values: [string,number][] }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{values.map(([name,value])=><div className={panel} key={name}><p className="text-xs font-semibold text-slate-500">{name}</p><p className="mt-2 text-3xl font-black text-[#233876]">{value}</p></div>)}</div>;
}

async function content(section: string, institutionId: string, actorId: string, role: string, year?: string, departmentId?: string) {
  if (section==='health') {
    const start=Date.now();
    await prisma.$queryRaw`SELECT 1`;
    return <div className={panel}><h2 className="font-bold">Operational checks</h2><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><dt>Application</dt><dd>Responding</dd><dt>Database query</dt><dd>Passed in {Date.now()-start} ms</dd><dt>Checked at</dt><dd>{new Date().toISOString()}</dd><dt>Backup monitoring</dt><dd>Not configured</dd><dt>Incident monitoring</dt><dd>Not configured</dd></dl><RefreshChecks/></div>;
  }
  if (section==='institution') {
    const inst=await prisma.institution.findUniqueOrThrow({where:{id:institutionId}});
    const fields = { name:'Institution name',code:'Institution code',legalName:'Legal name',contactEmail:'Administrative email',contactPhone:'Contact phone',address:'Address',website:'Website' } as const;
    return <div className={panel}><MutationForm url="/api/institutions" method="PUT" label="Save institution settings"><div className="grid gap-4 sm:grid-cols-2">{(Object.keys(fields) as (keyof typeof fields)[]).map(k=><Field key={k} label={fields[k]}><input className={input} name={k} defaultValue={inst[k] || ''} type={k==='contactEmail'?'email':k==='website'?'url':'text'} required={['name','code','contactEmail'].includes(k)}/></Field>)}</div></MutationForm></div>;
  }
  if (section === 'academics') return academicSummary(institutionId, year, departmentId);
  const departments=await prisma.department.findMany({where:{institutionId},orderBy:{name:'asc'},select:{id:true,name:true,code:true,status:true,_count:{select:{programs:true,students:true}}}});
  const users=await prisma.user.findMany({where:{institutionId,role:{not:'STUDENT'}},select:userFields,orderBy:{fullName:'asc'}});
  if (section==='staff' || section==='security') return <div className="space-y-4">{section==='security' && <Metrics values={[['Active accounts',users.filter(u=>u.status==='ACTIVE').length],['Inactive accounts',users.filter(u=>u.status==='INACTIVE').length],['Administrators',users.filter(u=>u.role.endsWith('ADMIN')).length]]}/>}{section==='staff' && <RolePermissions/>}<StaffDirectory users={users} departments={departments} actorId={actorId} actorRole={role} security={section==='security'}/></div>;
  if (section==='departments') return <div className="space-y-4"><details className={panel}><summary className="cursor-pointer font-bold">Add department</summary><MutationForm url="/api/departments" method="POST" label="Create department" reset><div className="mt-3 grid gap-2 sm:grid-cols-2"><Field label="Department name"><DepartmentNameInput/></Field><Field label="Code"><input className={input} name="code" required/></Field></div></MutationForm></details>
    {departments.map(d=>{
      const staff=users.filter(u=>u.departmentId===d.id);
      const eligible=staff.filter(u=>u.status==='ACTIVE' && ['HOD','FACULTY'].includes(u.role));
      const heads=eligible.filter(u=>u.role==='HOD');
      return <details className={panel} key={d.id}><summary className="cursor-pointer"><strong>{d.code} · {d.name}</strong><span className="ml-2 text-xs">{d.status} · {staff.length} staff · {staff.filter(u=>u.role==='FACULTY').length} faculty</span></summary>
      <p className="my-3 text-sm">HOD: {heads.map(u=>u.fullName).join(', ') || 'Unassigned'} · {d._count.programs} programs · {d._count.students} students</p>
      <MutationForm url="/api/departments" method="PUT" label="Save department"><input type="hidden" name="id" value={d.id}/><div className="grid gap-3 sm:grid-cols-3"><Field label="Name"><input className={input} name="name" defaultValue={d.name} required/></Field><Field label="Code"><input className={input} name="code" defaultValue={d.code} required/></Field><Field label="Status"><select className={input} name="status" defaultValue={d.status}><option>ACTIVE</option><option>INACTIVE</option></select></Field></div></MutationForm>
      {d.status==='ACTIVE' && (eligible.length ? <div className="mt-4 border-t border-slate-200 pt-3"><MutationForm url="/api/departments" method="PUT" label="Assign or replace HOD" confirmText="Assign this person as HOD? Other active HODs in this department will become Faculty and affected sessions will be revoked."><input type="hidden" name="id" value={d.id}/><Field label="Department head"><select className={input} name="hodId" defaultValue={heads.length === 1 ? heads[0].id : ''} required><option value="" disabled>Select the HOD to keep or appoint</option>{eligible.map(u=><option value={u.id} key={u.id}>{u.fullName}</option>)}</select></Field></MutationForm></div> : <p className="mt-4 text-sm">Assign active staff to this department to select an HOD.</p>)}</details>;
    })}{!departments.length && <p>No departments configured.</p>}</div>;
  const events=await prisma.auditLog.findMany({where:{institutionId,action:'ACCESS_REVIEW',entityType:'USER'},distinct:['entityId'],orderBy:{createdAt:'desc'},select:{entityId:true,createdAt:true,user:{select:{fullName:true}}}});
  const reviews=new Map(events.map(e=>[e.entityId,e]));
  const accessChanges=await prisma.auditLog.groupBy({by:['entityId'],where:{institutionId,entityType:'USER',action:{in:['CREATE_USER','UPDATE_USER','ACTIVATE_USER','DEACTIVATE_USER','ACCEPT_STAFF_INVITATION']}},_max:{createdAt:true}});
  const changed=new Map(accessChanges.map(e=>[e.entityId,e._max.createdAt]));
  const pending=users.filter(u=>u.status==='ACTIVE' && (!reviews.has(u.id) || reviews.get(u.id)!.createdAt < (changed.get(u.id) || new Date(0)) || Date.now()-reviews.get(u.id)!.createdAt.getTime()>90*86400000));
  if (section==='reviews') return <div className={panel}><h2 className="font-bold">Account access review</h2><p className="my-3 text-sm text-slate-600">Review active accounts every 90 days and after access changes.</p>{users.filter(u=>u.status==='ACTIVE').map(u=><article className="grid gap-2 border-t border-slate-200 py-3 sm:grid-cols-2" key={u.id}><div><strong>{u.fullName}</strong><p className="text-sm">{human(u.role)} · {u.department?.code || 'Institution'} · {pending.includes(u)?'Due for review':'Reviewed'}</p><p className="text-xs text-slate-500">{reviews.get(u.id)?.user?.fullName} {reviews.get(u.id)?.createdAt.toLocaleDateString()}</p></div>{actorId!==u.id && (role==='SUPER_ADMIN' || ['HOD','FACULTY'].includes(u.role)) ? <MutationForm url="/api/admin/users" method="PATCH" label="Confirm access" confirmText={'Confirm that '+u.fullName+' still requires this role and department access?'}><input type="hidden" name="userId" value={u.id}/><input type="hidden" name="action" value="review"/><input type="hidden" name="reviewedRole" value={u.role}/><input type="hidden" name="reviewedDepartment" value={u.departmentId || ''}/></MutationForm> : <span className="text-xs">Requires another authorized reviewer</span>}</article>)}{!users.some(u=>u.status==='ACTIVE') && <p>No active accounts to review.</p>}</div>;
  const counts=new Map<string,number>();
  for(const u of users) counts.set(u.role,(counts.get(u.role)||0)+1);
  const missing=departments.filter(d=>d.status==='ACTIVE' && !users.some(u=>u.departmentId===d.id && u.role==='HOD' && u.status==='ACTIVE'));
  const logs=await prisma.auditLog.findMany({where:{institutionId,entityType:{in:['USER','DEPARTMENT','INSTITUTION','AUTH']}},take:6,orderBy:{createdAt:'desc'},include:{user:{select:{fullName:true}}}});
  return <div className="space-y-4"><Metrics values={[['Staff accounts',users.length],['Active staff',users.filter(u=>u.status==='ACTIVE').length],['Inactive staff',users.filter(u=>u.status==='INACTIVE').length],['Departments',departments.length],['Faculty',counts.get('FACULTY')||0],['HODs',counts.get('HOD')||0],['Departments without HOD',missing.length],['Access reviews due',pending.length]]}/>
    <div className="grid gap-4 md:grid-cols-2"><section className={panel}><h2 className="font-bold">Administrative actions</h2><div className="my-3 flex flex-wrap gap-4"><Link className={linkStyle} href="/admin/staff">Manage staff</Link><Link className={linkStyle} href="/admin/departments">Assign HOD</Link><Link className={linkStyle} href="/admin/reviews">Review access</Link></div><p className="text-sm">{missing.length?'HOD assignment needed: '+missing.map(d=>d.code).join(', '):'All active departments have an assigned HOD.'}</p></section>
    <section className={panel}><h2 className="font-bold">Staff by role</h2>{[...counts].map(([r,n])=><div className="mt-1 flex justify-between text-sm capitalize" key={r}>{human(r)}<strong>{n}</strong></div>)}{!counts.size && <p>No staff accounts.</p>}</section></div>
    <section className={panel}><div className="flex justify-between"><h2 className="font-bold">Recent administrative activity</h2><Link className={linkStyle} href="/admin/audit-logs">Audit logs</Link></div>{logs.map(l=><p key={l.id} className="mt-2 border-t border-slate-100 pt-2 text-sm">{l.user?.fullName || 'System'} · {human(l.action)} · {l.createdAt.toLocaleString()}</p>)}{!logs.length && <p>No administrative events recorded.</p>}</section></div>;
}

export async function AdminSection({section,year,departmentId}:{section:string;year?:string;departmentId?:string}) {
  if (!Object.hasOwn(titles,section)) notFound();
  const actor=await portalActor();
  if (!actor.institutionId) return <p className={panel}>An institution assignment is required to open administration.</p>;
  const institution=await prisma.institution.findUniqueOrThrow({where:{id:actor.institutionId},select:{name:true}});
  return <main className="space-y-5 py-4 text-slate-900"><header className={panel}><p className="text-xs font-bold uppercase tracking-wider text-[#EA580C]">{institution.name} · {human(actor.role)}</p><h1 className="mt-2 text-2xl font-black">{titles[section]}</h1></header>{await content(section,actor.institutionId,actor.userId,actor.role,year,departmentId)}</main>;
}

