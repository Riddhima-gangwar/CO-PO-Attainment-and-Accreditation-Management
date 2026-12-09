import Link from 'next/link';
import prisma from '@/lib/prisma';
import { portalActor } from '../context';
import { panel } from '../styles';

export default async function InstitutionOverviewPage() {
  const actor = await portalActor();
  if (!actor.institutionId) {
    return <p className={panel}>Assign an institution to this administrator to view its overview.</p>;
  }

  const institution = await prisma.institution.findUniqueOrThrow({
    where: { id: actor.institutionId },
    select: {
      name: true, code: true, status: true, contactEmail: true,
      _count: { select: { users: { where: { role: { not: 'STUDENT' } } }, students: true } },
      departments: {
        orderBy: { name: 'asc' },
        select: { id: true, name: true, code: true, status: true, _count: { select: { programs: true } } },
      },
    },
  });

  return (
    <div className="space-y-5 py-4 text-slate-900">
      <header className={panel}>
        <h1 className="text-2xl font-black">Institution Overview</h1>
        <p className="mt-2 font-bold">{institution.name}</p>
        <p className="text-sm text-slate-600">{institution.code} · {institution.status} · {institution.contactEmail}</p>
      </header>
      <section className={panel}>
        <h2 className="font-bold">Departments ({institution.departments.length})</h2>
        <p className="my-3 text-sm text-slate-600">{institution._count.users} staff accounts · {institution._count.students} students</p>
        <ul className="divide-y divide-slate-100">
          {institution.departments.map(department => (
            <li key={department.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <strong>{department.code} · {department.name}</strong>
              <span>{department.status} · Programs: {department._count.programs}</span>
            </li>
          ))}
        </ul>
        {!institution.departments.length && <p>No departments configured.</p>}
      </section>
      <nav aria-label="Institution administration" className="flex flex-wrap gap-5 text-sm font-bold text-[#EA580C]">
        <Link href="/admin/institution">Institution settings</Link>
        <Link href="/admin/departments">Manage departments</Link>
        <Link href="/admin/academics">View academic results</Link>
      </nav>
    </div>
  );
}
