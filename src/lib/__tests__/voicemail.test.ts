import { describe, expect, it } from "vitest";
import { voicemailTwiml, HANGUP_TWIML } from "@/lib/twilio";
import { voicemailMessageBody } from "@/lib/voicemail";

const cb = "https://example.com/api/twilio/recording";

describe("voicemailTwiml", () => {
  it("mentions the text and records a voicemail when the text-back went out", () => {
    const xml = voicemailTwiml("Smile Dental", { textbackSent: true, callbackUrl: cb });
    expect(xml).toContain("We've just sent you a text message");
    expect(xml).toContain("<Record ");
    expect(xml).toContain(`action="${cb}"`);
    expect(xml).toContain(`transcribeCallback="${cb}"`);
    expect(xml).toContain('transcribe="true"');
  });

  it("only offers voicemail when no text was sent", () => {
    const xml = voicemailTwiml("Smile Dental", { textbackSent: false, callbackUrl: cb });
    expect(xml).not.toContain("text message");
    expect(xml).toContain("leave your name");
  });

  it("strips XML-breaking characters from the clinic name", () => {
    const xml = voicemailTwiml('A&B <Dental> "x"', { textbackSent: true, callbackUrl: cb });
    expect(xml).toContain("AB Dental x");
  });

  it("contains no em dash", () => {
    for (const sent of [true, false]) {
      expect(voicemailTwiml("X", { textbackSent: sent, callbackUrl: cb })).not.toContain("\u2014");
    }
    expect(HANGUP_TWIML).toContain("<Hangup/>");
  });
});

describe("voicemailMessageBody", () => {
  it("prefixes a completed transcript", () => {
    expect(voicemailMessageBody("completed", "Hi it's Andrew, my tooth hurts")).toBe(
      "Voicemail: Hi it's Andrew, my tooth hurts",
    );
  });

  it("falls back when transcription failed or is empty", () => {
    expect(voicemailMessageBody("failed", "")).toMatch(/transcription unavailable/);
    expect(voicemailMessageBody("completed", "   ")).toMatch(/transcription unavailable/);
  });
});
