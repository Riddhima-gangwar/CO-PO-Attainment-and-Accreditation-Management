import Link from 'next/link';
import prisma from '@/lib/prisma';
import { Field } from './controls';
import { button, input, panel } from './styles';

export async function academicSummary(institutionId: string, year?: string, departmentId?: string) {
  const [departments, years] = await Promise.all([
    prisma.department.findMany({ where: { institutionId }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    prisma.courseOffering.findMany({ where: { course: { program: { department: { institutionId } } } },
      select: { academicYear: true }, distinct: ['academicYear'], orderBy: { academicYear: 'desc' } }),
  ]);
  const programs = await prisma.program.findMany({
    where: { department: { institutionId }, departmentId: departmentId || undefined },
    orderBy: { name: 'asc' },
    select: { id: true, name: true, departmentId: true, courses: {
      orderBy: { code: 'asc' }, select: { id: true, code: true, name: true, offerings: {
        where: { academicYear: year || undefined }, orderBy: [{ academicYear: 'desc' }, { semester: 'asc' }, { section: 'asc' }],
        select: { id: true, academicYear: true, semester: true, section: true, attainmentRuns: {
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 1, select: { status: true, overallScore: true },
        } },
      } },
    } },
  });
  const visible = departments.filter(d => !departmentId || d.id === departmentId);
  return <div className="space-y-4">
    <form className={panel + ' flex flex-wrap items-end gap-3'}>
      <Field label="Academic year"><select name="year" className={input} defaultValue={year || ''}>
        <option value="">All academic years</option>{years.map(y => <option key={y.academicYear}>{y.academicYear}</option>)}
      </select></Field>
      <Field label="Department"><select name="department" className={input} defaultValue={departmentId || ''}>
        <option value="">All departments</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select></Field>
      <button className={button}>Apply filters</button><Link href="/admin/academics" className="text-sm underline">Clear filters</Link>
    </form>
    {!visible.length && <p className={panel}>No matching departments.</p>}
    {visible.map(d => {
      const items = programs.filter(p => p.departmentId === d.id);
      const courses = items.flatMap(p => p.courses);
      const offerings = courses.flatMap(c => c.offerings);
      const results = offerings.flatMap(o => o.attainmentRuns);
      const verified = results.filter(r => ['LOCKED','APPROVED','VERIFIED'].includes(r.status)).length;
      return <section key={d.id} className={panel}>
        <h2 className="font-bold">{d.name}</h2>
        <p className="my-2 text-sm">{items.length} programs · {courses.length} catalog courses · {offerings.length} matching offerings</p>
        <p className="text-sm">{verified} approved or locked · {offerings.length - verified} awaiting approval</p>
        <p className="my-2 text-xs text-slate-600">Mean latest CO attainment per offering: {results.length
          ? (results.reduce((sum, r) => sum + r.overallScore, 0) / results.length).toFixed(2) : 'No runs recorded'}</p>
        {items.map(p => <details className="border-t border-slate-200 py-2" key={p.id}>
          <summary className="cursor-pointer text-sm font-bold">{p.name}</summary>
          {!p.courses.length && <p className="py-2 text-sm">No courses configured.</p>}
          {p.courses.map(c => <div className="mt-3 text-sm" key={c.id}>
            <strong>{c.code} · {c.name}</strong>
            {!c.offerings.length && <p>No matching offerings.</p>}
            {c.offerings.map(o => <p key={o.id}>{o.academicYear} · Semester {o.semester} · Section {o.section} · {o.attainmentRuns[0]
              ? o.attainmentRuns[0].status + ' · CO score ' + o.attainmentRuns[0].overallScore.toFixed(2) : 'Awaiting calculation'}</p>)}
          </div>)}
        </details>)}
      </section>;
    })}
  </div>;
}
