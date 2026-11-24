import React, { Suspense } from 'react';
import EvidenceVaultHub from '@/components/accreditation/EvidenceVaultHub';

export default function AccreditationEvidencePage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center bg-white rounded-3xl border border-slate-200">
          <p className="text-sm font-semibold text-slate-600">Loading Evidence Repository...</p>
        </div>
      }
    >
      <EvidenceVaultHub />
    </Suspense>
  );
}
