const STOPWORDS_IT = new Set([
  "il", "lo", "la", "i", "gli", "le", "un", "uno", "una",
  "di", "a", "da", "in", "con", "su", "per", "tra", "fra",
  "e", "o", "ma", "che", "non", "si", "ci", "ne", "se",
  "come", "anche", "dove", "quando", "questo", "quello",
  "sono", "è", "ha", "hanno", "essere", "avere", "del", "della",
  "dei", "delle", "al", "alla", "ai", "alle", "dal", "dalla",
  "mio", "mia", "miei", "mie", "tuo", "tua", "suo", "sua",
  "chi", "cui", "poi", "già", "più", "molto", "ogni", "tutto",
]);

export function splitSentences(text: string): string[] {
  if (!text.trim()) return [];
  const matches = text.match(/[^.!?]+[.!?]+/g) ?? [];
  const withPunctuation = matches.map((s) => s.trim());
  // Handle trailing text without terminal punctuation by finding last terminal char
  const lastMatch = matches[matches.length - 1];
  const lastIndex = lastMatch ? text.lastIndexOf(lastMatch) + lastMatch.length : 0;
  const remainder = text.slice(lastIndex).trim();
  if (remainder) withPunctuation.push(remainder);
  return withPunctuation.filter(Boolean);
}

export function splitParagraphs(text: string): string[] {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function extractKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\sàèéìòù]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS_IT.has(w));
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  const intersection = new Set([...a].filter((x) => b.has(x)));
  const union = new Set([...a, ...b]);
  return intersection.size / union.size;
}

export function countInText(text: string, pattern: RegExp): number {
  const global = pattern.flags.includes("g") ? pattern : new RegExp(pattern.source, pattern.flags + "g");
  return (text.match(global) ?? []).length;
}

export function getSentencesFromRange(text: string, startPct: number, endPct: number): string[] {
  const start = Math.floor(text.length * startPct);
  const end = Math.floor(text.length * endPct);
  return splitSentences(text.slice(start, end));
}
