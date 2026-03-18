import { analyzeText } from "@/lib/analyzer/engine";

describe("analyzeText", () => {
  it("returns findings, radar_scores, and overall_score", () => {
    const result = analyzeText("Nel panorama digitale odierno, è fondamentale sfruttare le opportunità.");
    expect(result.findings.length).toBeGreaterThan(0);
    expect(result.radar_scores).toBeDefined();
    expect(typeof result.overall_score).toBe("number");
  });

  it("returns zero findings for clean human text", () => {
    const result = analyzeText("Ho analizzato 200 profili LinkedIn la settimana scorsa. Il 73% aveva lo stesso errore nell'headline.");
    expect(result.findings.length).toBe(0);
    expect(result.overall_score).toBe(0);
  });
});
