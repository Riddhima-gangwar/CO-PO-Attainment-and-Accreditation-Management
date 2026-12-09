import type { ReactNode } from 'react';
import { AdminToasts } from './controls';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}<AdminToasts/></>;
}
