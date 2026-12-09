import Link from 'next/link';
import { Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { portalActor } from '../context';
import { panel, input, button } from '../styles';
import { Field, RefreshAuditLog } from '../controls';

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  const actor=await portalActor();
  if (!actor.institutionId) return <p>Institution assignment required.</p>;
  const institutionId=actor.institutionId;
  const filters=await searchParams;
  const param=(key:string)=>typeof filters[key]==='string'?filters[key] as string:'';
  const action=param('action'), who=param('actor'), target=param('target'), from=param('from'), until=param('until');
  const date=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s))?new Date(s):undefined;
  const end=date(until);
  const where:Prisma.AuditLogWhereInput={institutionId,action:action || undefined,userId:who || undefined,entityType:target ? 'USER' : undefined,entityId:target || undefined,createdAt:{gte:date(from),lt:end?new Date(end.getTime()+86400000):undefined}};
  const [actions,actors,total]=await Promise.all([prisma.auditLog.findMany({where:{institutionId},distinct:['action'],select:{action:true},orderBy:{action:'asc'}}),prisma.user.findMany({where:{institutionId},select:{id:true,fullName:true},orderBy:{fullName:'asc'}}),prisma.auditLog.count({where})]);
  const pages=Math.max(1,Math.ceil(total/25)), page=Math.min(pages,Math.max(1,Math.floor(Number(param('page')))||1));
  const logs=await prisma.auditLog.findMany({where,orderBy:[{createdAt:'desc'},{id:'desc'}],skip:(page-1)*25,take:25,include:{user:{select:{fullName:true}}}});
  const departmentIds = logs.flatMap(log => log.entityType === 'DEPARTMENT' && log.entityId ? [log.entityId] : []);
  const departments = departmentIds.length ? await prisma.department.findMany({
    where: { institutionId, id: { in: departmentIds } }, select: { id: true, name: true, code: true },
  }) : [];
  const departmentNames = new Map(departments.map(d => [d.id, d.name + ' (' + d.code + ')']));
  const accountNames = new Map(actors.map(a => [a.id, a.fullName]));
  function subject(type: string, id: string | null) {
    if (!id) return '—';
    if (type === 'USER') return accountNames.get(id) || id;
    if (type === 'DEPARTMENT') return departmentNames.get(id) || id;
    return id;
  }
  const url=(n:number)=>'/admin/audit-logs?'+new URLSearchParams({action,actor:who,target,from,until,page:String(n)});
  return <main className="space-y-4 py-4"><div className="flex items-center justify-between"><h1 className="text-2xl font-black">Audit logs</h1><RefreshAuditLog/></div><form className={panel+' grid items-end gap-2 sm:grid-cols-3 lg:grid-cols-5'}>
    <Field label="Action"><select className={input} name="action" defaultValue={action}><option value="">All actions</option>{actions.map(a=><option key={a.action}>{a.action}</option>)}</select></Field>
    <Field label="Actor"><select className={input} name="actor" defaultValue={who}><option value="">All actors</option>{actors.map(a=><option value={a.id} key={a.id}>{a.fullName}</option>)}</select></Field>
    <Field label="Affected account"><select className={input} name="target" defaultValue={target}><option value="">All accounts</option>{actors.map(a=><option value={a.id} key={a.id}>{a.fullName}</option>)}</select></Field>
    <Field label="From (UTC)"><input name="from" type="date" className={input} defaultValue={from}/></Field><Field label="Through (UTC)"><input name="until" type="date" className={input} defaultValue={until}/></Field><button className={button}>Apply filters</button>{(action || who || target || from || until || page > 1) && <Link href="/admin/audit-logs">Show latest events</Link>}</form>
    <section className={panel}>{logs.map(log=><article key={log.id} className="border-b border-slate-100 py-3"><p className="font-bold">{log.action.replaceAll('_',' ')} <span className="text-xs font-normal">{log.createdAt.toISOString()}</span></p><p className="break-all text-sm">{log.entityType} · {subject(log.entityType, log.entityId)} · By {log.user?.fullName || 'System / unavailable'}</p>{log.details && ['UPDATE_USER','ACCESS_REVIEW','UPDATE_DEPARTMENT','ASSIGN_HOD','UPDATE_INSTITUTION_PROFILE'].includes(log.action) && <p className="break-words text-xs text-slate-500">{log.details}</p>}</article>)}{!logs.length && <p>No events match these filters.</p>}
    <nav className="mt-4 flex gap-4 text-sm">{page>1 && <Link href={url(page-1)}>Previous</Link>}<span>{total} events · Page {page} of {pages}</span>{page<pages && <Link href={url(page+1)}>Next</Link>}</nav></section></main>;
}
