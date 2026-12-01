import { describe, expect, it } from "vitest";
import { contactEmail, parseContact } from "@/lib/contact";

const good = {
  name: "Dr. Jane Lee",
  email: "Jane@Clinic.ca",
  clinic: "Lee Dental",
  phone: "(416) 555-0142",
  topic: "Pricing",
  message: "How does the pilot work?",
};

describe("parseContact", () => {
  it("accepts a complete submission and normalizes it", () => {
    const r = parseContact(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.email).toBe("jane@clinic.ca");
      expect(r.value.phone).toBe("+14165550142");
      expect(r.value.topic).toBe("Pricing");
    }
  });

  it("allows clinic and phone to be blank", () => {
    const r = parseContact({ ...good, clinic: "", phone: "" });
    expect(r.ok && r.value.phone).toBe(null);
  });

  it.each([
    [{ name: "" }, "name"],
    [{ email: "not-an-email" }, "email"],
    [{ message: "hi" }, "message"],
    [{ phone: "12" }, "phone"],
  ])("rejects %j", (patch, field) => {
    const r = parseContact({ ...good, ...patch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.field).toBe(field);
  });

  it("falls back to 'Something else' for an unknown topic", () => {
    const r = parseContact({ ...good, topic: "<script>" });
    expect(r.ok && r.value.topic).toBe("Something else");
  });
});

describe("contactEmail", () => {
  it("puts the topic and clinic in the subject and every field in the body", () => {
    const r = parseContact(good);
    if (!r.ok) throw new Error("setup");
    const { subject, text } = contactEmail(r.value);
    expect(subject).toBe("Website question: Pricing (Lee Dental)");
    expect(text).toContain("jane@clinic.ca");
    expect(text).toContain("How does the pilot work?");
    expect(text).not.toContain("—");
  });
});
