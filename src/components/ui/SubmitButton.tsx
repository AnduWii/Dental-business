"use client";

import { useFormStatus } from "react-dom";

// A form's submit button that says it is working while the server action runs,
// and can't be clicked twice. Use inside a <form action={serverAction}>.
export function SubmitButton({
  children,
  pendingLabel,
  className = "",
}: {
  children: React.ReactNode;
  pendingLabel: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} className={`${className} disabled:opacity-60`}>
      {pending ? pendingLabel : children}
    </button>
  );
}
