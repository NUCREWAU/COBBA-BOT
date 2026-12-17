"use client";

import { useActionState, type ReactNode } from "react";

type State = { message: string } | null;
type Action = (state: State, formData: FormData) => Promise<State>;

export function ActionForm({
  action,
  children,
  submit,
  className = "desk-form",
  buttonClass = "desk-button",
}: {
  action: Action;
  children: ReactNode;
  submit: string;
  className?: string;
  buttonClass?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form className={className} action={formAction}>
      {children}
      {state?.message ? <p className="form-note">{state.message}</p> : null}
      <button className={buttonClass} type="submit" disabled={pending}>
        {pending ? "Saving…" : submit}
      </button>
    </form>
  );
}
