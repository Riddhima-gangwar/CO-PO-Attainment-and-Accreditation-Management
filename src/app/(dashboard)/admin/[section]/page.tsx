import { AdminSection } from '../sections';

export default async function Page({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return <AdminSection section={(await params).section}
    year={typeof query.year === 'string' ? query.year : undefined}
    departmentId={typeof query.department === 'string' ? query.department : undefined}/>;
}
