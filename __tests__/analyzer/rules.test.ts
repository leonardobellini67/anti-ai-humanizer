import { rules } from "@/lib/analyzer/rules";

function findRule(id: string) {
  return rules.find((r) => r.id === id)!;
}

describe("vocab_panorama", () => {
  const rule = findRule("vocab_panorama");

  it("detects 'Nel panorama digitale'", () => {
    const findings = rule.detect("Nel panorama digitale odierno si nota un cambiamento.");
    expect(findings.length).toBe(1);
    expect(findings[0].severity).toBe("critical");
    expect(findings[0].matched_text).toContain("Nel panorama");
  });

  it("does not flag text without the pattern", () => {
    const findings = rule.detect("Ho analizzato 200 profili LinkedIn.");
    expect(findings.length).toBe(0);
  });
});

describe("vocab_sfruttare", () => {
  const rule = findRule("vocab_sfruttare");

  it("detects 'sfruttare' without data context", () => {
    const findings = rule.detect("Bisogna sfruttare le opportunità del mercato.");
    expect(findings.length).toBe(1);
  });

  it("does not flag when specific data is present in same sentence", () => {
    const findings = rule.detect("Ho sfruttato il 40% del budget per il targeting.");
    expect(findings.length).toBe(0);
  });
});

describe("struct_liste_simmetriche", () => {
  const rule = findRule("struct_liste_simmetriche");

  it("detects 5 symmetric bullet points", () => {
    const text = "Ecco cinque punti:\n• Primo punto della lista\n• Secondo punto della lista\n• Terzo punto della lista\n• Quarto punto della lista\n• Quinto punto della lista";
    const findings = rule.detect(text);
    expect(findings.length).toBe(1);
  });

  it("does not flag 3 items of different lengths", () => {
    const text = "• Ho buttato €15K prima di capirlo.\n• Le campagne con video costano meno (CPC -32%) ma convertono peggio.\n• Il copy più performante? Quello che pensavo fosse troppo diretto.";
    const findings = rule.detect(text);
    expect(findings.length).toBe(0);
  });
});

describe("struct_hook_banale", () => {
  const rule = findRule("struct_hook_banale");

  it("detects 'Vuoi migliorare..?'", () => {
    const findings = rule.detect("Vuoi migliorare il tuo profilo LinkedIn? Ecco come fare.");
    expect(findings.length).toBe(1);
  });

  it("does not flag a specific hook", () => {
    const findings = rule.detect("Ho speso €12.000 in LinkedIn Ads il mese scorso.");
    expect(findings.length).toBe(0);
  });
});

describe("spec_no_numeri", () => {
  const rule = findRule("spec_no_numeri");

  it("flags text with zero numbers", () => {
    const findings = rule.detect("Ho aiutato diverse aziende a migliorare i risultati in modo significativo.");
    expect(findings.length).toBe(1);
  });

  it("does not flag text with numbers", () => {
    const findings = rule.detect("Ho aiutato 4 aziende SaaS B2B con un budget di €50K.");
    expect(findings.length).toBe(0);
  });
});

describe("tone_no_prima_persona", () => {
  const rule = findRule("tone_no_prima_persona");

  it("flags text with no first person", () => {
    const findings = rule.detect("Il content marketing è fondamentale per la crescita aziendale. Le strategie devono essere implementate con attenzione. I risultati arrivano nel tempo.");
    expect(findings.length).toBe(1);
  });

  it("does not flag first-person text", () => {
    const findings = rule.detect("Ho analizzato 500 profili. Il mio approccio ha funzionato. Mi sono reso conto che il targeting era sbagliato.");
    expect(findings.length).toBe(0);
  });
});

describe("all rules have required fields", () => {
  it("every rule has id, category, severity, radar_axis, detect", () => {
    rules.forEach((rule) => {
      expect(rule.id).toBeTruthy();
      expect(rule.category).toBeTruthy();
      expect(rule.severity).toMatch(/^(warning|critical)$/);
      expect(rule.radar_axis).toBeTruthy();
      expect(typeof rule.detect).toBe("function");
    });
  });

  it("has exactly 25 rules", () => {
    expect(rules.length).toBe(25);
  });
});
