// When staff take over a conversation (or a caller asks for a person), the
// thread switches to human mode and autopilot stops replying. Without a reset,
// a patient who calls or texts again weeks later would get the text-back and
// then silence. So a human-mode thread that has been quiet for this long goes
// back to autopilot the next time the patient calls or texts.
//
// "Quiet" is measured from the later of the last message and the last change
// to the conversation (taking over, handing back, staff edits), so a thread
// staff took over a few minutes ago is never reset under them.
export const AUTOPILOT_RESET_HOURS = 24;

export function shouldResumeAutopilot(
  convo: { mode: string; last_message_at: string | null; updated_at?: string | null },
  aiEnabled: boolean,
  now: Date = new Date(),
): boolean {
  if (!aiEnabled || convo.mode !== "human") return false;
  const times = [convo.last_message_at, convo.updated_at]
    .map((t) => (t ? new Date(t).getTime() : NaN))
    .filter((t) => Number.isFinite(t));
  if (times.length === 0) return false;
  const lastActivity = Math.max(...times);
  return now.getTime() - lastActivity >= AUTOPILOT_RESET_HOURS * 3_600_000;
}
