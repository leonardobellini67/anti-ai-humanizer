import type { Rule, Finding, Severity } from "./types";
import {
  splitSentences,
  splitParagraphs,
  extractKeywords,
  jaccard,
  countInText,
  getSentencesFromRange,
} from "./utils";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeFinding(
  ruleId: string,
  severity: Severity,
  text: string,
  matchedText: string,
  startIndex: number,
  explanation: string,
  suggestion: string
): Finding {
  return {
    rule_id: ruleId,
    start_index: startIndex,
    end_index: startIndex + matchedText.length,
    matched_text: matchedText,
    severity,
    explanation,
    suggestion,
  };
}

function regexFindings(
  ruleId: string,
  severity: Severity,
  text: string,
  pattern: RegExp,
  explanation: string,
  suggestion: string
): Finding[] {
  const global = pattern.flags.includes("g")
    ? pattern
    : new RegExp(pattern.source, pattern.flags + "g");
  const findings: Finding[] = [];
  let m: RegExpExecArray | null;
  while ((m = global.exec(text)) !== null) {
    findings.push(
      makeFinding(ruleId, severity, text, m[0], m.index, explanation, suggestion)
    );
  }
  return findings;
}

function sentenceHasData(sentence: string): boolean {
  return /\d/.test(sentence) || /%/.test(sentence);
}

function sentenceHasWord(sentence: string, word: string): boolean {
  return new RegExp(`\\b${word}\\b`, "i").test(sentence);
}

function getFirstNLines(text: string, n: number): string {
  return text.split("\n").slice(0, n).join("\n");
}

function getLastNLines(text: string, n: number): string {
  const lines = text.split("\n").filter((l) => l.trim());
  return lines.slice(-n).join("\n");
}

function offsetFindings(findings: Finding[], offset: number): Finding[] {
  return findings.map((f) => ({
    ...f,
    start_index: f.start_index + offset,
    end_index: f.end_index + offset,
  }));
}

function findSentenceStart(text: string, sentence: string, cursor: number): number {
  return text.indexOf(sentence, cursor);
}

// ---------------------------------------------------------------------------
// Category 1: Banned Vocabulary (8 rules) → stereotyped_phrases
// ---------------------------------------------------------------------------

const vocab_panorama: Rule = {
  id: "vocab_panorama",
  category: "vocabulary",
  name: "Nel panorama...",
  description: "Rileva l'uso della frase stereotipata 'Nel panorama [qualsiasi cosa]'",
  example_bad: "Nel panorama digitale odierno si nota un cambiamento.",
  example_good: "Negli ultimi 6 mesi ho notato un cambiamento nel modo in cui i miei clienti usano LinkedIn.",
  severity: "critical",
  radar_axis: "stereotyped_phrases",
  detect: (text) =>
    regexFindings(
      "vocab_panorama",
      "critical",
      text,
      /nel panorama\b/gi,
      "La frase 'Nel panorama...' è un tipico segnale di testo generato da AI.",
      "Sostituisci con un'esperienza concreta o un dato specifico."
    ),
};

const vocab_sfruttare: Rule = {
  id: "vocab_sfruttare",
  category: "vocabulary",
  name: "Sfruttare/Massimizzare/Ottimizzare generico",
  description: "Rileva l'uso di sfruttare/massimizzare/ottimizzare senza contesto specifico",
  example_bad: "Bisogna sfruttare le opportunità del mercato.",
  example_good: "Ho sfruttato il 40% del budget per il targeting su LinkedIn.",
  severity: "warning",
  radar_axis: "stereotyped_phrases",
  detect: (text) => {
    const findings: Finding[] = [];
    const sentences = splitSentences(text);
    const pattern = /\b(sfruttare|sfruttato|sfruttando|massimizzare|massimizzato|ottimizzare|ottimizzato)\b/gi;
    let cursor = 0;
    for (const sentence of sentences) {
      const sentenceStart = findSentenceStart(text, sentence, cursor);
      if (sentenceStart >= 0) cursor = sentenceStart + sentence.length;
      if (sentenceHasData(sentence)) continue;
      let m: RegExpExecArray | null;
      const p = new RegExp(pattern.source, "gi");
      while ((m = p.exec(sentence)) !== null) {
        const idx = (sentenceStart >= 0 ? sentenceStart : 0) + m.index;
        findings.push(
          makeFinding(
            "vocab_sfruttare",
            "warning",
            text,
            m[0],
            idx,
            "Verbo generico senza dati specifici a supporto.",
            "Aggiungi numeri, percentuali o esempi concreti nella stessa frase."
          )
        );
      }
    }
    return findings;
  },
};

const vocab_fondamentale: Rule = {
  id: "vocab_fondamentale",
  category: "vocabulary",
  name: "Fondamentale/Essenziale/Cruciale senza spiegazione",
  description: "Rileva aggettivi assoluti senza una spiegazione del perché",
  example_bad: "Il content marketing è fondamentale per la crescita.",
  example_good: "Il content marketing è fondamentale perché il 73% dei buyer B2B legge almeno 3 post prima di contattare un vendor.",
  severity: "warning",
  radar_axis: "stereotyped_phrases",
  detect: (text) => {
    const findings: Finding[] = [];
    const sentences = splitSentences(text);
    const pattern = /\b(fondamentale|essenziale|cruciale)\b/gi;
    let cursor = 0;
    for (const sentence of sentences) {
      const sentenceStart = findSentenceStart(text, sentence, cursor);
      if (sentenceStart >= 0) cursor = sentenceStart + sentence.length;
      if (/perch[eé]/i.test(sentence)) continue;
      let m: RegExpExecArray | null;
      const p = new RegExp(pattern.source, "gi");
      while ((m = p.exec(sentence)) !== null) {
        const idx = (sentenceStart >= 0 ? sentenceStart : 0) + m.index;
        findings.push(
          makeFinding(
            "vocab_fondamentale",
            "warning",
            text,
            m[0],
            idx,
            "Aggettivo assoluto usato senza spiegare il perché.",
            "Aggiungi 'perché...' con un dato o esperienza concreta."
          )
        );
      }
    }
    return findings;
  },
};

const vocab_frontiere: Rule = {
  id: "vocab_frontiere",
  category: "vocabulary",
  name: "Esplorare nuove frontiere",
  description: "Rileva la frase cliché 'esplorare nuove frontiere'",
  example_bad: "Dobbiamo esplorare nuove frontiere nel marketing digitale.",
  example_good: "Il mese scorso ho testato 3 nuovi formati di contenuto su LinkedIn.",
  severity: "critical",
  radar_axis: "stereotyped_phrases",
  detect: (text) =>
    regexFindings(
      "vocab_frontiere",
      "critical",
      text,
      /esplorare nuove frontiere/gi,
      "Frase cliché tipica di testi generati da AI.",
      "Descrivi concretamente cosa hai esplorato o testato."
    ),
};

const vocab_mondo_evoluzione: Rule = {
  id: "vocab_mondo_evoluzione",
  category: "vocabulary",
  name: "In un mondo in continua evoluzione",
  description: "Rileva la frase stereotipata 'in un mondo in continua evoluzione'",
  example_bad: "In un mondo in continua evoluzione, le aziende devono adattarsi.",
  example_good: "Negli ultimi 2 anni, il costo per lead su LinkedIn è aumentato del 47%.",
  severity: "critical",
  radar_axis: "stereotyped_phrases",
  detect: (text) =>
    regexFindings(
      "vocab_mondo_evoluzione",
      "critical",
      text,
      /in un mondo in continua evoluzione/gi,
      "Frase stereotipata tipica di testi AI.",
      "Sostituisci con un dato o trend specifico che hai osservato."
    ),
};

const vocab_innovativo: Rule = {
  id: "vocab_innovativo",
  category: "vocabulary",
  name: "Innovativo/Rivoluzionario/Disruptive senza evidenze",
  description: "Rileva aggettivi sensazionalistici senza dati a supporto",
  example_bad: "La nostra soluzione innovativa trasformerà il settore.",
  example_good: "La nostra soluzione ha ridotto i tempi di risposta del 60% in 3 mesi.",
  severity: "warning",
  radar_axis: "stereotyped_phrases",
  detect: (text) => {
    const findings: Finding[] = [];
    const sentences = splitSentences(text);
    const pattern = /\b(innovativ[aoie]|rivoluzionari[aoie]|disruptive)\b/gi;
    let cursor = 0;
    for (const sentence of sentences) {
      const sentenceStart = findSentenceStart(text, sentence, cursor);
      if (sentenceStart >= 0) cursor = sentenceStart + sentence.length;
      if (sentenceHasData(sentence)) continue;
      let m: RegExpExecArray | null;
      const p = new RegExp(pattern.source, "gi");
      while ((m = p.exec(sentence)) !== null) {
        const idx = (sentenceStart >= 0 ? sentenceStart : 0) + m.index;
        findings.push(
          makeFinding(
            "vocab_innovativo",
            "warning",
            text,
            m[0],
            idx,
            "Aggettivo sensazionalistico senza dati concreti.",
            "Sostituisci con risultati misurabili o esempi specifici."
          )
        );
      }
    }
    return findings;
  },
};

const vocab_implementare: Rule = {
  id: "vocab_implementare",
  category: "vocabulary",
  name: "Potenziare/Implementare/Integrare senza specifiche",
  description: "Rileva verbi generici senza spiegare come",
  example_bad: "Bisogna implementare una strategia efficace.",
  example_good: "Ho implementato una strategia basata su 3 touchpoint: email, LinkedIn DM e contenuti.",
  severity: "warning",
  radar_axis: "stereotyped_phrases",
  detect: (text) => {
    const findings: Finding[] = [];
    const sentences = splitSentences(text);
    const pattern = /\b(potenziare|potenziato|implementare|implementato|integrare|integrato)\b/gi;
    let cursor = 0;
    for (const sentence of sentences) {
      const sentenceStart = findSentenceStart(text, sentence, cursor);
      if (sentenceStart >= 0) cursor = sentenceStart + sentence.length;
      if (/\bcome\b/i.test(sentence)) continue;
      let m: RegExpExecArray | null;
      const p = new RegExp(pattern.source, "gi");
      while ((m = p.exec(sentence)) !== null) {
        const idx = (sentenceStart >= 0 ? sentenceStart : 0) + m.index;
        findings.push(
          makeFinding(
            "vocab_implementare",
            "warning",
            text,
            m[0],
            idx,
            "Verbo generico senza spiegare come.",
            "Aggiungi dettagli specifici su come hai implementato/integrato."
          )
        );
      }
    }
    return findings;
  },
};

const vocab_filler: Rule = {
  id: "vocab_filler",
  category: "vocabulary",
  name: "Frasi filler",
  description: "Rileva frasi riempitive tipiche dell'AI",
  example_bad: "È importante sottolineare che il marketing è cambiato.",
  example_good: "Il marketing è cambiato: il CPC medio su LinkedIn è passato da €2.30 a €4.10 in 18 mesi.",
  severity: "critical",
  radar_axis: "stereotyped_phrases",
  detect: (text) =>
    regexFindings(
      "vocab_filler",
      "critical",
      text,
      /è importante sottolineare|vale la pena notare|nel contesto attuale/gi,
      "Frase riempitiva che non aggiunge valore.",
      "Elimina la frase e vai dritto al punto con dati concreti."
    ),
};

// ---------------------------------------------------------------------------
// Category 2: Structural Patterns (5 rules) → artificial_structure
// ---------------------------------------------------------------------------

const struct_liste_simmetriche: Rule = {
  id: "struct_liste_simmetriche",
  category: "structure",
  name: "Liste simmetriche",
  description: "Rileva liste con 5+ elementi di lunghezza simile",
  example_bad: "• Punto uno\n• Punto due\n• Punto tre\n• Punto quattro\n• Punto cinque",
  example_good: "• Ho buttato €15K prima di capirlo.\n• Le campagne video costano meno (CPC -32%) ma convertono peggio.",
  severity: "warning",
  radar_axis: "artificial_structure",
  detect: (text) => {
    const lines = text.split("\n");
    const bulletItems: { text: string; index: number }[] = [];
    let pos = 0;
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^[•\-]\s/.test(trimmed)) {
        bulletItems.push({ text: trimmed, index: pos });
      }
      pos += line.length + 1; // +1 for \n
    }
    if (bulletItems.length < 5) return [];
    const lengths = bulletItems.map((b) => b.text.length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance =
      lengths.reduce((sum, l) => sum + (l - mean) ** 2, 0) / lengths.length;
    const stddev = Math.sqrt(variance);
    if (stddev < 15) {
      const matchedText = bulletItems.map((b) => b.text).join("\n");
      return [
        makeFinding(
          "struct_liste_simmetriche",
          "warning",
          text,
          matchedText,
          bulletItems[0].index,
          "Lista con elementi troppo simmetrici — tipico pattern AI.",
          "Varia la lunghezza e il formato dei punti elenco. Aggiungi dati specifici."
        ),
      ];
    }
    return [];
  },
};

const struct_voce_passiva: Rule = {
  id: "struct_voce_passiva",
  category: "structure",
  name: "Voce passiva sistematica",
  description: "Rileva uso eccessivo della voce passiva",
  example_bad: "I risultati sono stati ottenuti. Le strategie sono state implementate. I dati vengono analizzati.",
  example_good: "Ho ottenuto questi risultati. Ho implementato 3 strategie. Analizzo i dati ogni lunedì.",
  severity: "warning",
  radar_axis: "artificial_structure",
  detect: (text) => {
    const pattern = /\b(sono\s+stat[ieao]|è\s+stat[oa]|vengono\s+\w+at[ieao]|vengono\s+\w+ut[ieao]|vengono\s+\w+it[ieao])\b/gi;
    const matches: { match: string; index: number }[] = [];
    const p = new RegExp(pattern.source, "gi");
    let m: RegExpExecArray | null;
    while ((m = p.exec(text)) !== null) {
      matches.push({ match: m[0], index: m.index });
    }
    if (matches.length >= 3) {
      return [
        makeFinding(
          "struct_voce_passiva",
          "warning",
          text,
          matches.map((mm) => mm.match).join(", "),
          matches[0].index,
          "Uso sistematico della voce passiva — rende il testo impersonale.",
          "Riscrivi in prima persona: 'Ho fatto X', 'Ho ottenuto Y'."
        ),
      ];
    }
    return [];
  },
};

const struct_hook_banale: Rule = {
  id: "struct_hook_banale",
  category: "structure",
  name: "Hook banale",
  description: "Rileva aperture con domande retoriche generiche",
  example_bad: "Vuoi migliorare il tuo profilo LinkedIn? Ecco come fare.",
  example_good: "Ho speso €12.000 in LinkedIn Ads il mese scorso. Ecco cosa ho imparato.",
  severity: "critical",
  radar_axis: "artificial_structure",
  detect: (text) => {
    const firstLines = getFirstNLines(text, 2);
    return regexFindings(
      "struct_hook_banale",
      "critical",
      firstLines,
      /\b(vuoi\s+\w+.*?\?|ti sei mai chiest[oa].*?\?|sei pront[oa].*?\?|sai perch[eé].*?\?)/gi,
      "Apertura con domanda retorica generica — tipico pattern AI.",
      "Inizia con un dato concreto, un'esperienza personale o una provocazione specifica."
    ).map((f) => ({ ...f, end_index: Math.min(f.end_index, text.length) }));
  },
};

const struct_ripetizione_circolare: Rule = {
  id: "struct_ripetizione_circolare",
  category: "structure",
  name: "Ripetizione circolare",
  description: "Rileva quando apertura e chiusura ripetono lo stesso concetto",
  example_bad: "Il marketing digitale è importante. [...] In conclusione, il marketing digitale è importante.",
  example_good: "Ho speso €50K in ads. [...] Il risultato? €180K di pipeline in 90 giorni.",
  severity: "warning",
  radar_axis: "artificial_structure",
  detect: (text) => {
    const sentences = splitSentences(text);
    if (sentences.length < 2) return [];
    const first = sentences[0];
    const last = sentences[sentences.length - 1];
    const kwFirst = new Set(extractKeywords(first));
    const kwLast = new Set(extractKeywords(last));
    const sim = jaccard(kwFirst, kwLast);
    if (sim > 0.4) {
      return [
        makeFinding(
          "struct_ripetizione_circolare",
          "warning",
          text,
          last,
          text.lastIndexOf(last),
          "La chiusura ripete lo stesso concetto dell'apertura.",
          "Chiudi con un insight nuovo, un dato o una call-to-action specifica."
        ),
      ];
    }
    return [];
  },
};

const struct_cta_multiple: Rule = {
  id: "struct_cta_multiple",
  category: "structure",
  name: "CTA multiple",
  description: "Rileva più di una CTA per post",
  example_bad: "Segui il mio profilo! Commenta con la tua opinione! Scarica la guida!",
  example_good: "Se vuoi la lista completa dei 47 prompt, commenta 'LISTA'.",
  severity: "critical",
  radar_axis: "artificial_structure",
  detect: (text) => {
    const lastPart = getSentencesFromRange(text, 0.8, 1.0).join(" ");
    const ctaPattern = /\b(segui|commenta|scrivi|scarica|attiva)\b/gi;
    const p = new RegExp(ctaPattern.source, "gi");
    const matches: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = p.exec(lastPart)) !== null) {
      matches.push(m[0]);
    }
    if (matches.length >= 2) {
      return [
        makeFinding(
          "struct_cta_multiple",
          "critical",
          text,
          matches.join(", "),
          Math.floor(text.length * 0.8),
          "Troppe CTA nella chiusura — disperdono l'attenzione.",
          "Usa una sola CTA chiara e specifica."
        ),
      ];
    }
    return [];
  },
};

// ---------------------------------------------------------------------------
// Category 3: Tone and Authenticity (5 rules) → generic_tone
// ---------------------------------------------------------------------------

const tone_no_prima_persona: Rule = {
  id: "tone_no_prima_persona",
  category: "tone",
  name: "Assenza di prima persona",
  description: "Rileva testi senza uso della prima persona",
  example_bad: "Il content marketing è fondamentale per la crescita aziendale.",
  example_good: "Ho scoperto che il content marketing funziona quando ci metti la faccia.",
  severity: "warning",
  radar_axis: "generic_tone",
  detect: (text) => {
    const firstPersonPattern = /\b(io|ho|mio|mia|miei|mie|mi|me)\b/gi;
    const count = countInText(text, firstPersonPattern);
    const threshold = text.length / 200;
    if (count < threshold) {
      return [
        makeFinding(
          "tone_no_prima_persona",
          "warning",
          text,
          text.slice(0, 50),
          0,
          "Il testo non usa la prima persona — risulta impersonale e generico.",
          "Aggiungi esperienze personali: 'Ho fatto...', 'Il mio approccio...', 'Mi sono reso conto...'."
        ),
      ];
    }
    return [];
  },
};

const tone_brochure: Rule = {
  id: "tone_brochure",
  category: "tone",
  name: "Tono da brochure aziendale",
  description: "Rileva densità eccessiva di aggettivi generici",
  example_bad: "La nostra eccellente soluzione offre risultati significativi ed efficaci.",
  example_good: "La soluzione ha generato +34% di lead qualificati in 60 giorni.",
  severity: "warning",
  radar_axis: "generic_tone",
  detect: (text) => {
    const pattern = /\b(eccellente|significativ[aoie]|efficac[ei]|straordinari[oaie]?|notevol[ei]|dinamic[aoie])\b/gi;
    const count = countInText(text, pattern);
    if (count >= 3) {
      const findings = regexFindings(
        "tone_brochure",
        "warning",
        text,
        pattern,
        "Tono da brochure aziendale — troppi aggettivi generici.",
        "Sostituisci gli aggettivi con dati e risultati concreti."
      );
      return findings;
    }
    return [];
  },
};

const tone_no_voce: Rule = {
  id: "tone_no_voce",
  category: "tone",
  name: "Nessuna voce personale",
  description: "Rileva assenza di espressioni colloquiali o voce personale",
  example_bad: "La strategia di marketing deve essere pianificata con attenzione per ottenere risultati.",
  example_good: "Guarda, la verità è che ho sbagliato tutto. Ma alla fine ha funzionato.",
  severity: "warning",
  radar_axis: "generic_tone",
  detect: (text) => {
    const sentences = splitSentences(text);
    // Check for short sentences (< 5 words)
    const hasShort = sentences.some(
      (s) => s.split(/\s+/).filter(Boolean).length < 5
    );
    // Check for interjections
    const hasInterjections = /\b(guarda|ecco|beh|insomma|dai)\b/i.test(text);
    // Check for sentences starting with "E " or "Ma "
    const hasInformalStart = sentences.some((s) => /^(E |Ma )/i.test(s.trim()));
    // Check for first-person voice (sentences starting with "Ho", "Io", "Mi", "Mi sono", etc.)
    const hasFirstPerson = sentences.some((s) => /^(Ho |Io |Mi |Ho\s|Sono\s)/i.test(s.trim()));

    if (!hasShort && !hasInterjections && !hasInformalStart && !hasFirstPerson) {
      return [
        makeFinding(
          "tone_no_voce",
          "warning",
          text,
          text.slice(0, 50),
          0,
          "Il testo manca di voce personale — nessuna espressione colloquiale o frase breve.",
          "Aggiungi frasi brevi, intereiezioni ('guarda', 'ecco') o inizi informali ('E ', 'Ma ')."
        ),
      ];
    }
    return [];
  },
};

const tone_best_practice: Rule = {
  id: "tone_best_practice",
  category: "tone",
  name: "Citazione di best practice generiche",
  description: "Rileva riferimenti a best practice o esperti generici invece di esperienza personale",
  example_bad: "Secondo gli esperti, il content marketing è la strategia migliore.",
  example_good: "Dopo 200 post su LinkedIn, ho capito che il formato carousel converte 3x più del testo.",
  severity: "critical",
  radar_axis: "generic_tone",
  detect: (text) =>
    regexFindings(
      "tone_best_practice",
      "critical",
      text,
      /\b(best practice|secondo gli esperti|le ricerche dimostrano)\b/gi,
      "Citazione generica di autorità esterne invece di esperienza personale.",
      "Sostituisci con la tua esperienza diretta e dati che hai raccolto."
    ),
};

const tone_motivazionale: Rule = {
  id: "tone_motivazionale",
  category: "tone",
  name: "Chiusura motivazionale generica",
  description: "Rileva chiusure con frasi motivazionali generiche",
  example_bad: "Il successo è alla portata di tutti. Non arrenderti, inizia oggi!",
  example_good: "Se vuoi la mia checklist di 15 punti, commenta 'CHECKLIST' e te la mando in DM.",
  severity: "warning",
  radar_axis: "generic_tone",
  detect: (text) => {
    const lastLines = getLastNLines(text, 2);
    const offset = text.lastIndexOf(lastLines);
    return offsetFindings(
      regexFindings(
        "tone_motivazionale",
        "warning",
        lastLines,
        new RegExp("(?:il successo|il futuro|non arrenderti|inizia oggi)", "gi"),
        "Chiusura motivazionale generica — tipico pattern AI.",
        "Chiudi con un dato, un invito specifico o un aneddoto personale."
      ),
      offset >= 0 ? offset : 0
    );
  },
};

// ---------------------------------------------------------------------------
// Category 4: Specificity (4 rules) → abstractness
// ---------------------------------------------------------------------------

const spec_no_numeri: Rule = {
  id: "spec_no_numeri",
  category: "specificity",
  name: "Nessun numero o dato",
  description: "Rileva testi completamente privi di numeri o percentuali",
  example_bad: "Ho aiutato diverse aziende a migliorare i risultati in modo significativo.",
  example_good: "Ho aiutato 4 aziende SaaS B2B con un budget di €50K.",
  severity: "critical",
  radar_axis: "abstractness",
  detect: (text) => {
    if (/\d/.test(text) || /%/.test(text)) return [];
    return [
      makeFinding(
        "spec_no_numeri",
        "critical",
        text,
        text.slice(0, 50),
        0,
        "Il testo non contiene nessun numero o dato — risulta vago e generico.",
        "Aggiungi numeri concreti: budget, risultati, percentuali, timeline."
      ),
    ];
  },
};

const spec_claim_vago: Rule = {
  id: "spec_claim_vago",
  category: "specificity",
  name: "Claim vaghi",
  description: "Rileva affermazioni vaghe senza dati concreti",
  example_bad: "Ho aiutato diverse aziende a ottenere risultati.",
  example_good: "Ho aiutato 12 aziende SaaS a generare €2.4M di pipeline.",
  severity: "warning",
  radar_axis: "abstractness",
  detect: (text) => {
    const findings: Finding[] = [];
    const sentences = splitSentences(text);
    const pattern = /\b(diverse aziende|molti clienti|vari progetti|numerosi|tantissimi)\b/gi;
    let cursor = 0;
    for (const sentence of sentences) {
      const sentenceStart = findSentenceStart(text, sentence, cursor);
      if (sentenceStart >= 0) cursor = sentenceStart + sentence.length;
      if (sentenceHasData(sentence)) continue;
      let m: RegExpExecArray | null;
      const p = new RegExp(pattern.source, "gi");
      while ((m = p.exec(sentence)) !== null) {
        const idx = (sentenceStart >= 0 ? sentenceStart : 0) + m.index;
        findings.push(
          makeFinding(
            "spec_claim_vago",
            "warning",
            text,
            m[0],
            idx,
            "Affermazione vaga senza dati concreti a supporto.",
            "Sostituisci con numeri precisi: quante aziende, quali risultati, che budget."
          )
        );
      }
    }
    return findings;
  },
};

const spec_no_timeline: Rule = {
  id: "spec_no_timeline",
  category: "specificity",
  name: "Nessun riferimento temporale",
  description: "Rileva assenza di riferimenti temporali specifici",
  example_bad: "Il marketing digitale sta cambiando e le aziende devono adattarsi.",
  example_good: "Da gennaio 2024, il CPC medio su LinkedIn è aumentato del 23%.",
  severity: "warning",
  radar_axis: "abstractness",
  detect: (text) => {
    const timePatterns =
      /\b(ieri|oggi|domani|settimana scorsa|mese scorso|anno scorso|gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre|20\d{2})\b/i;
    if (timePatterns.test(text)) return [];
    return [
      makeFinding(
        "spec_no_timeline",
        "warning",
        text,
        text.slice(0, 50),
        0,
        "Il testo non contiene nessun riferimento temporale specifico.",
        "Aggiungi date, periodi o riferimenti temporali concreti."
      ),
    ];
  },
};

const spec_generico: Rule = {
  id: "spec_generico",
  category: "specificity",
  name: "Contenuto generico",
  description: "Rileva contenuti che potrebbero essere di chiunque",
  example_bad: "La strategia di marketing deve essere personalizzata per ogni cliente.",
  example_good: "Su HubSpot ho configurato 12 workflow per segmentare i lead da LinkedIn.",
  severity: "critical",
  radar_axis: "abstractness",
  detect: (text) => {
    // Check for known platform/tool names
    const platforms =
      /\b(LinkedIn|Google|HubSpot|Salesforce|Meta|TikTok|Instagram|Twitter|Facebook|YouTube|Slack|Notion|Figma|Canva|Mailchimp|Stripe|Shopify|WordPress|Zoom|Teams)\b/;
    if (platforms.test(text)) return [];
    // Check for proper nouns (capitalized words not at sentence start)
    const sentences = splitSentences(text);
    for (const sentence of sentences) {
      const words = sentence.trim().split(/\s+/);
      // Skip first word of each sentence
      for (let i = 1; i < words.length; i++) {
        const word = words[i].replace(/[^\wÀ-ÿ]/g, "");
        if (word.length > 1 && /^[A-Z]/.test(word) && !/^[A-Z]+$/.test(word)) {
          return [];
        }
      }
    }
    return [
      makeFinding(
        "spec_generico",
        "critical",
        text,
        text.slice(0, 50),
        0,
        "Il contenuto è troppo generico — potrebbe essere di chiunque.",
        "Aggiungi nomi specifici di tool, piattaforme, aziende o persone."
      ),
    ];
  },
};

// ---------------------------------------------------------------------------
// Category 5: CTA and Closing (2 rules) → standard_cta
// ---------------------------------------------------------------------------

const cta_generica: Rule = {
  id: "cta_generica",
  category: "cta",
  name: "CTA generica",
  description: "Rileva CTA generiche nella chiusura",
  example_bad: "Cosa ne pensi? Segui per altri contenuti!",
  example_good: "Se vuoi i miei 10 template per LinkedIn, commenta 'TEMPLATE'.",
  severity: "warning",
  radar_axis: "standard_cta",
  detect: (text) => {
    const lastLines = getLastNLines(text, 3);
    const offset = text.lastIndexOf(lastLines);
    return offsetFindings(
      regexFindings(
        "cta_generica",
        "warning",
        lastLines,
        /\b(cosa ne pensi\??|segui per altri contenuti|condividi se sei d'accordo)\b/gi,
        "CTA generica — non dà un motivo specifico per agire.",
        "Offri qualcosa di concreto: una risorsa, un template, una checklist."
      ),
      offset >= 0 ? offset : 0
    );
  },
};

const cta_chiusura_ripetuta: Rule = {
  id: "cta_chiusura_ripetuta",
  category: "cta",
  name: "Chiusura che ripete l'apertura",
  description: "Rileva quando la chiusura riformula l'apertura",
  example_bad: "Il marketing digitale è essenziale. [...] In sintesi, il marketing digitale è essenziale.",
  example_good: "Ho speso €30K in ads. [...] Il risultato: 147 lead qualificati a €204 ciascuno.",
  severity: "warning",
  radar_axis: "standard_cta",
  detect: (text) => {
    const sentences = splitSentences(text);
    if (sentences.length < 2) return [];
    const first = sentences[0];
    const last = sentences[sentences.length - 1];
    const kwFirst = new Set(extractKeywords(first));
    const kwLast = new Set(extractKeywords(last));
    const sim = jaccard(kwFirst, kwLast);
    if (sim > 0.4) {
      return [
        makeFinding(
          "cta_chiusura_ripetuta",
          "warning",
          text,
          last,
          text.lastIndexOf(last),
          "La chiusura riformula l'apertura — struttura circolare tipica dell'AI.",
          "Chiudi con un insight diverso, un dato nuovo o un invito specifico all'azione."
        ),
      ];
    }
    return [];
  },
};

// ---------------------------------------------------------------------------
// Category 6: Redundancy (1 rule) → redundancy
// ---------------------------------------------------------------------------

const redund_paragrafo_circolare: Rule = {
  id: "redund_paragrafo_circolare",
  category: "redundancy",
  name: "Paragrafo circolare",
  description: "Rileva paragrafi che aprono e chiudono con lo stesso concetto",
  example_bad: "Il marketing è importante per crescere. Le aziende devono investire. Il marketing resta fondamentale per la crescita.",
  example_good: "Ho investito €10K in marketing Q1. Le campagne LinkedIn hanno generato 45 lead. Il ROI è stato 3.2x.",
  severity: "warning",
  radar_axis: "redundancy",
  detect: (text) => {
    const findings: Finding[] = [];
    const paragraphs = splitParagraphs(text);
    for (const para of paragraphs) {
      const sentences = splitSentences(para);
      if (sentences.length < 2) continue;
      const first = sentences[0];
      const last = sentences[sentences.length - 1];
      const kwFirst = new Set(extractKeywords(first));
      const kwLast = new Set(extractKeywords(last));
      const sim = jaccard(kwFirst, kwLast);
      if (sim > 0.35) {
        const paraIndex = text.indexOf(para);
        findings.push(
          makeFinding(
            "redund_paragrafo_circolare",
            "warning",
            text,
            para,
            paraIndex,
            "Il paragrafo apre e chiude con lo stesso concetto — ridondanza tipica dell'AI.",
            "Fai progredire il ragionamento: apri con un punto e chiudi con una conclusione diversa."
          )
        );
      }
    }
    return findings;
  },
};

// ---------------------------------------------------------------------------
// Export all 25 rules
// ---------------------------------------------------------------------------

export const rules: Rule[] = [
  // Category 1: Banned Vocabulary (8)
  vocab_panorama,
  vocab_sfruttare,
  vocab_fondamentale,
  vocab_frontiere,
  vocab_mondo_evoluzione,
  vocab_innovativo,
  vocab_implementare,
  vocab_filler,
  // Category 2: Structural Patterns (5)
  struct_liste_simmetriche,
  struct_voce_passiva,
  struct_hook_banale,
  struct_ripetizione_circolare,
  struct_cta_multiple,
  // Category 3: Tone and Authenticity (5)
  tone_no_prima_persona,
  tone_brochure,
  tone_no_voce,
  tone_best_practice,
  tone_motivazionale,
  // Category 4: Specificity (4)
  spec_no_numeri,
  spec_claim_vago,
  spec_no_timeline,
  spec_generico,
  // Category 5: CTA and Closing (2)
  cta_generica,
  cta_chiusura_ripetuta,
  // Category 6: Redundancy (1)
  redund_paragrafo_circolare,
];
