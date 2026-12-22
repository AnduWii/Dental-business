// Opt-out and opt-in wording for texts (CASL). Twilio handles the bare
// keywords itself; this also catches punctuation, the French keyword and
// plain-language asks, which Twilio does not, so those callers are marked opted
// out and nothing more is sent to them.
const STOP_KEYWORD = /^(stop|stopall|stop all|unsubscribe|cancel|end|quit|arr[êe]t|arr[êe]tez)$/i;
const START_KEYWORD = /^(start|yes|unstop)$/i;
const STOP_PHRASE =
  /\b(stop|quit)\s+(texting|messaging|contacting|sending\s+me)\b|\b(don'?t|do not)\s+(text|message|contact)\s+(me|this number)\b(?!\s+(before|after|until|till|at|on|during|today|tonight|tomorrow))|\bunsubscribe\s+me\b|\b(take|remove)\s+me\s+(off|from)\s+(your|this|the)\s+(text\s+|texting\s+|contact\s+)?list\b/i;

const bare = (body: string) => body.replace(/[’]/g, "'").trim().replace(/[\s.!]+$/, "");

export function isStopRequest(body: string): boolean {
  const text = bare(body);
  return STOP_KEYWORD.test(text) || STOP_PHRASE.test(text);
}

export function isStartRequest(body: string): boolean {
  return START_KEYWORD.test(bare(body));
}
