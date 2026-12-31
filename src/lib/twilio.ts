// Twilio helpers, SMS sending, webhook signature validation, and TwiML.
// Server only.
import twilio from "twilio";
import { env } from "@/lib/env";
import { withRetry } from "@/lib/retry";

export function getTwilioClient() {
  return twilio(env.twilioAccountSid(), env.twilioAuthToken());
}

interface SendSmsArgs {
  to: string;
  from?: string; // a clinic's Twilio number; omit when using a Messaging Service
  body: string;
  messagingServiceSid?: string;
}

export async function sendSms({ to, from, body, messagingServiceSid }: SendSmsArgs) {
  const client = getTwilioClient();
  const serviceSid = messagingServiceSid || env.twilioMessagingServiceSid();

  const payload: { to: string; body: string; from?: string; messagingServiceSid?: string } = {
    to,
    body,
  };
  if (serviceSid) payload.messagingServiceSid = serviceSid;
  else if (from) payload.from = from;
  else throw new Error("sendSms requires either a `from` number or a Messaging Service SID");

  // Retry transient Twilio/network blips with backoff.
  return withRetry(() => client.messages.create(payload), { retries: 2, baseMs: 300 });
}

// Validate that an incoming webhook genuinely came from Twilio.
// `params` are the parsed form fields; `url` is the exact public URL Twilio hit.
export function validateTwilioSignature(
  signature: string | null,
  url: string,
  params: Record<string, string>,
): boolean {
  if (!signature) return false;
  try {
    return twilio.validateRequest(env.twilioAuthToken(), signature, url, params);
  } catch {
    return false;
  }
}

// TwiML spoken to a forwarded (missed) caller before we hang up and text them.
export function missedCallTwiml(clinicName: string): string {
  const safe = clinicName.replace(/[<>&]/g, "");
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    "<Response>" +
    `<Say voice="Polly.Joanna">Thanks for calling ${safe}. ` +
    "Sorry we couldn't take your call. We're sending you a text message right now " +
    "so we can help you from there.</Say>" +
    "<Hangup/>" +
    "</Response>"
  );
}

// Spoken message + voicemail for a forwarded (missed) caller. The text-back
// has already been sent by the time this plays, so the caller can either
// reply to the text or leave a message. If the text could not be sent
// (opted out, hidden caller ID, send error) the greeting only offers voicemail.
// The recording is transcribed by Twilio and posted to `callbackUrl`, which is
// also the <Record> action, so the call hangs up cleanly after the message.
export function voicemailTwiml(
  clinicName: string,
  opts: { textbackSent: boolean; callbackUrl: string },
): string {
  const safe = clinicName.replace(/[<>&"]/g, "");
  const url = opts.callbackUrl.replace(/&/g, "&amp;").replace(/"/g, "");
  const greeting = opts.textbackSent
    ? `Thanks for calling ${safe}. Sorry we couldn't take your call. ` +
      "We've just sent you a text message, so you can reply there and we'll help you right away. " +
      "Or, leave a short message after the tone."
    : `Thanks for calling ${safe}. Sorry we couldn't take your call. ` +
      "Please leave your name and the reason for your call after the tone, and we'll get back to you.";
  return (
    '<?xml version="1.0" encoding="UTF-8"?>' +
    "<Response>" +
    `<Say voice="Polly.Joanna">${greeting}</Say>` +
    `<Record maxLength="120" timeout="5" playBeep="true" finishOnKey="#" trim="trim-silence" ` +
    `action="${url}" transcribe="true" transcribeCallback="${url}"/>` +
    "<Hangup/>" +
    "</Response>"
  );
}

// TwiML that just ends the call (the <Record> action response).
export const HANGUP_TWIML =
  '<?xml version="1.0" encoding="UTF-8"?><Response><Hangup/></Response>';

// Empty TwiML, used when we reply to an SMS asynchronously via the REST API
// instead of inline, so Twilio doesn't also send a response.
// A clinic whose unpaid pilot has run past its grace period: the forwarded
// call is turned away with a busy signal, nothing is logged or texted.
export const PAUSED_VOICE_TWIML =
  '<?xml version="1.0" encoding="UTF-8"?><Response><Reject reason="busy"/></Response>';

export const EMPTY_TWIML =
  '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
