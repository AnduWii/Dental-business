"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteConversation } from "@/app/(dashboard)/actions";

// Sits at the bottom of the conversation side panel, away from the everyday
// controls, and asks before deleting because it can't be undone.
export function DeleteConversationButton({
  conversationId,
  who,
}: {
  conversationId: string;
  who: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onDelete() {
    const ok = window.confirm(
      `Delete this conversation with ${who}?\n\n` +
        "Its messages, any appointment request from it and its alerts are removed for good. " +
        "This can't be undone.",
    );
    if (!ok) return;
    setError(null);
    startTransition(async () => {
      const result = await deleteConversation(conversationId);
      if (result.ok) {
        router.push("/dashboard");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="mt-8 border-t border-slate-100 pt-5">
      <button
        type="button"
        onClick={onDelete}
        disabled={pending}
        className="rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors duration-150 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
      >
        {pending ? "Deleting..." : "Delete conversation"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
