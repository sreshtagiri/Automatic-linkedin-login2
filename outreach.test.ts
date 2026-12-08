import { describe, expect, it } from "vitest";
import { fillTemplate, isDemoEmail, isUSLocation, isWithin24h, matchesKeywords } from "@/lib/outreach";

const now = new Date("2026-12-05T12:00:00Z");
describe("pipeline filters", () => {
  it("keeps posts from the last 24 hours only", () => {
    expect(isWithin24h("2026-12-05T01:00:00Z", now)).toBe(true);
    expect(isWithin24h("2026-12-04T11:00:00Z", now)).toBe(false);
  });
  it("keeps US-based jobs only", () => {
    expect(isUSLocation("Dallas, TX", "")).toBe(true);
    expect(isUSLocation("Toronto, ON", "Canada")).toBe(false);
    expect(isUSLocation("Bengaluru, India", "")).toBe(false);
  });
  it("matches the required keywords", () => {
    expect(matchesKeywords({ title: "Daily Hotlist", content: "", keyword: "" }, ["Hotlist"])).toBe(true);
    expect(matchesKeywords({ title: "Nurse", content: "", keyword: "" }, ["W2"])).toBe(false);
  });
  it("never treats demo addresses as deliverable", () => {
    expect(isDemoEmail("a@example.com")).toBe(true);
    expect(isDemoEmail("a@gmail.com")).toBe(false);
  });
  it("fills recruiter details into the template", () => {
    expect(fillTemplate("Hi {{recruiter_name}} at {{company}}", { recruiter_name: "Priya", company: "Apex", job_title: "", location: "", post_url: "" })).toBe("Hi Priya at Apex");
  });
});
