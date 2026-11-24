'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MarksRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/student-marks');
  }, [router]);

  return (
    <div className="p-8 text-center text-slate-500 text-sm">
      Redirecting to Student Marks Ledger...
    </div>
  );
}
