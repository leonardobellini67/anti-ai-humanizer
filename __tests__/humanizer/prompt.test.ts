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

describe("buildSystemPrompt with findings", () => {
  it("injects findings summary into system prompt", () => {
    const findings: Finding[] = [{
      rule_id: "vocab_panorama", start_index: 0, end_index: 20,
      matched_text: "Nel panorama digitale", severity: "critical",
      explanation: "Segnale AI", suggestion: "Usa dato specifico",
    }];
    const prompt = buildSystemPrompt(findings);
    expect(prompt).toContain("vocab_panorama");
    expect(prompt).toContain("Nel panorama digitale");
    expect(prompt).not.toContain("{findings_summary}");
  });
});

describe("buildUserMessage", () => {
  it("includes the original text", () => {
    const findings: Finding[] = [{
      rule_id: "vocab_panorama", start_index: 0, end_index: 20,
      matched_text: "Nel panorama digitale", severity: "critical",
      explanation: "Segnale AI", suggestion: "Usa dato specifico",
    }];
    const msg = buildUserMessage("Nel panorama digitale...", findings);
    expect(msg).toContain("Nel panorama digitale...");
  });
});
