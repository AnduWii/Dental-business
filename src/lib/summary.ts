// The end-of-intake summary paged to the front desk. Pure, unit-tested.
import { formatPhone } from "@/lib/format";
import type { BookingIntent, UrgencyLevel } from "@/lib/types";

const INTENT_LABEL: Record<BookingIntent, string> = {
  unknown: "not sure yet",
  new_patient: "book (new patient)",
  existing_patient: "book (existing patient)",
  reschedule: "reschedule",
  question: "just a question",
  not_interested: "no booking",
};

export function leadSummary(lead: {
  name: string | null;
  phone: string;
  reason: string | null;
  urgency: UrgencyLevel;
  intent: BookingIntent;
  preferredTime?: string | null;
  requestedLabel?: string | null;
  email?: string | null;
}): string {
  const lines = [
    `Name: ${lead.name || "not given"}`,
    `Phone: ${formatPhone(lead.phone)}`,
    `Reason: ${lead.reason || "not given"}`,
    `Urgency: ${lead.urgency === "unknown" ? "not given" : lead.urgency}`,
    `Wants: ${INTENT_LABEL[lead.intent]}`,
  ];
  if (lead.preferredTime && !lead.requestedLabel) lines.push(`Prefers: ${lead.preferredTime}`);
  if (lead.requestedLabel) {
    lines.push(`Requested time: ${lead.requestedLabel} (pending, confirm or decline in Catchline)`);
  }
  if (lead.email) lines.push(`Email: ${lead.email}`);
  return lines.join("\n");
}
