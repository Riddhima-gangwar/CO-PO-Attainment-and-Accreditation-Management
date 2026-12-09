'use client';
export default function AdminError({ reset }: { reset: () => void }) {
  return <section role="alert" className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="font-bold">Administration data is unavailable</h2><p className="my-3 text-sm">Check the database connection and retry.</p><button onClick={reset} className="font-bold text-[#EA580C]">Retry</button></section>;
}
