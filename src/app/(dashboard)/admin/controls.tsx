'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from 'react';

import { toast, ToastContainer } from 'react-toastify';
import { button, input } from './styles';
import { capitalizeDepartmentName } from '@/lib/admin/department-name';

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="grid gap-1 text-xs font-bold text-slate-600">{label}{children}</label>;
}

export function DepartmentNameInput() {
  function format(field: HTMLInputElement) {
    const value = field.value;
    const formatted = capitalizeDepartmentName(value);
    if (formatted === value) return;
    const start = field.selectionStart ?? value.length;
    const end = field.selectionEnd ?? start;
    field.value = formatted;
    field.setSelectionRange(capitalizeDepartmentName(value.slice(0, start)).length,
      capitalizeDepartmentName(value.slice(0, end)).length);
  }
  return <input className={input} name="name" required autoCapitalize="sentences"
    onChange={event => {
      if (!(event.nativeEvent as InputEvent).isComposing) format(event.currentTarget);
    }}
    onCompositionEnd={event => format(event.currentTarget)} />;
}

export function AdminToasts({ account = false }: { account?: boolean }) {
  return <ToastContainer containerId={account ? 'account-confirmations' : 'admin-confirmations'}
    position="top-center" autoClose={false} closeButton={false} closeOnClick={false}
    draggable={false} hideProgressBar hotKeys={() => false} />;
}

export function MutationForm({ url, method, label, children, confirmText, reset }: {
  url: string; method: string; label: string; children?: ReactNode; confirmText?: string; reset?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const toastId = useId();
  const active = useRef(false);
  useEffect(() => () => { toast.dismiss(toastId); }, [toastId]);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (active.current) return;
    const form = e.currentTarget;
    const payload = Object.fromEntries(new FormData(form));
    active.current = true;
    if (!confirmText) {
      void save(form, payload);
      return;
    }

    // Keep the toast inside the account dialog's top layer when it is open.
    const dialog = form.closest('dialog');
    const trigger = (e.nativeEvent as SubmitEvent).submitter;
    let confirmed = false;
    let cancelled = false;
    toast(({ closeToast }) => (
      <div className="w-full space-y-3 text-sm text-slate-900">
        <strong>{label}</strong>
        <p>{confirmText}</p>
        <div className="flex justify-end gap-2">
          <button type="button" autoFocus className="rounded-xl border border-slate-300 px-3 py-2" onClick={() => { cancelled = true; closeToast(); }}>Cancel</button>
          <button type="button" className={button} onClick={() => {
            if (cancelled || confirmed || !form.isConnected || (dialog && !dialog.open)) return;
            confirmed = true;
            closeToast();
            void save(form, payload);
          }}>Confirm</button>
        </div>
      </div>
    ), {
      toastId, containerId: dialog ? 'account-confirmations' : 'admin-confirmations',
      role: 'status', ariaLabel: label,
      onClose: () => {
        if (!confirmed) active.current = false;
        if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
      },
    });
  }

  async function save(form: HTMLFormElement, payload: Record<string, FormDataEntryValue>) {
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not save changes.');
      if (reset) form.reset();
      setMessage(data.message || 'Saved successfully.');
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Request failed.');
    } finally { active.current = false; setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-3">
    {children}<button className={button} disabled={busy}>{busy ? 'Saving…' : label}</button>
    <span role="status" className="ml-2 text-xs text-slate-600">{message}</span>
  </form>;
}

export function RefreshChecks() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <button className={button + ' mt-4'} disabled={pending} onClick={() => startTransition(() => router.refresh())}>
    {pending ? 'Checking…' : 'Run checks again'}
  </button>;
}

export function RefreshAuditLog() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    const timer = window.setInterval(refresh, 30000);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.clearInterval(timer);
    };
  }, [router]);
  return <button type="button" className={button} disabled={pending}
    onClick={() => startTransition(() => router.refresh())}>{pending ? 'Refreshing…' : 'Refresh events'}</button>;
}
