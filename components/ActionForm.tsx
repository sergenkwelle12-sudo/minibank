'use client';
import { createContext, startTransition, useActionState, useContext, useEffect, useRef } from 'react';
import { useFormStatus } from 'react-dom';

export type FormState = { error?: string; ok?: string } | null;

const Pending = createContext(false);

/**
 * A form that sends to a server action and shows the result under it
 * (replaces the alert() + page reload of the PHP version).
 */
export function ActionForm({ action, children, className, resetOnSuccess = true }: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <Pending.Provider value={pending}>{children}</Pending.Provider>
      {state?.error && <p className="msg error" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg ok" role="status">{state.ok}</p>}
    </form>
  );
}

export function Submit({ children, className }: { children: React.ReactNode; className?: string }) {
  const fromForm = useContext(Pending);
  const status = useFormStatus();
  const pending = fromForm || status.pending;
  return <button className={className} disabled={pending}>{pending ? '…' : children}</button>;
}
