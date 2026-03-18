import { buildSystemPrompt, buildUserMessage } from "@/lib/humanizer/prompt";
import type { Finding } from "@/lib/analyzer/types";

describe("buildSystemPrompt", () => {
  it("contains all banned vocabulary", () => {
    const prompt = buildSystemPrompt();
    expect(prompt).toContain("nel panorama");
    expect(prompt).toContain("sfruttare");
    expect(prompt).toContain("Test del caffe");
  });
});

describe("buildUserMessage", () => {
  it("includes the original text and findings summary", () => {
    const findings: Finding[] = [{
      rule_id: "vocab_panorama", start_index: 0, end_index: 20,
      matched_text: "Nel panorama digitale", severity: "critical",
      explanation: "Segnale AI", suggestion: "Usa dato specifico",
    }];
    const msg = buildUserMessage("Nel panorama digitale...", findings);
    expect(msg).toContain("Nel panorama digitale...");
    expect(msg).toContain("vocab_panorama");
  });
});
