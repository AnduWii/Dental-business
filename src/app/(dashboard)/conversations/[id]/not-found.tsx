import { EmptyState } from "@/components/ui/EmptyState";

// The link pointed at a conversation that is gone (deleted by the clinic, or a
// stale alert). Say so, and send staff back to the inbox.
export default function ConversationNotFound() {
  return (
    <EmptyState
      title="This conversation isn't here anymore"
      body="It may have been deleted. The caller's missed calls are still in the call log."
      actionHref="/dashboard"
      actionLabel="Back to the inbox"
    />
  );
}
