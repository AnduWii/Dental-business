// Voicemail helpers for /api/twilio/recording. Pure, so they are unit-tested.
import { sanitizeText, LIMITS } from "@/lib/validation";

// Body stored on the conversation for a voicemail.
export function voicemailMessageBody(status: string | undefined, text: string | undefined): string {
  const clean = sanitizeText(text, LIMITS.smsBody);
  if (status === "completed" && clean) return `Voicemail: ${clean}`;
  return "Voicemail left (transcription unavailable). Listen to it in the Twilio console under Call Logs.";
}
