import rawKeywords from '../../data/keywords.json' with { type: 'json' };

export const KEYWORD_CATEGORIES = [
  'Declarations',
  'Types',
  'Selection',
  'Loops and jumps',
  'Error handling',
  'Boolean values',
  'Graphics',
  'Colors',
  'Program and utility',
  'Built-in variables',
] as const;

export type KeywordCategory = (typeof KEYWORD_CATEGORIES)[number];

export interface KeywordRecord {
  word: string;
  token: string;
  category: KeywordCategory;
  meaning: string;
  syntax: string;
  example: string;
  grammarRule: string;
  docsAnchor: string;
}

export const EXPECTED_KEYWORD_COUNT = 37;

export const KEYWORDS: readonly KeywordRecord[] = rawKeywords as KeywordRecord[];

export const KEYWORD_BY_WORD: ReadonlyMap<string, KeywordRecord> = new Map(
  KEYWORDS.map((entry) => [entry.word, entry]),
);

export const KEYWORD_BY_TOKEN: ReadonlyMap<string, KeywordRecord> = new Map(
  KEYWORDS.map((entry) => [entry.token, entry]),
);

export function isKeyword(word: string): boolean {
  return KEYWORD_BY_WORD.has(word);
}

export type WordClass = 'keyword' | 'identifier';

/**
 * Used by the editor and tests to prove lexical priority: `let` is a keyword,
 * `letx` is an identifier. The real scanner in Phase 2 uses the same registry.
 */
export function classifyIdentifier(word: string): WordClass {
  return isKeyword(word) ? 'keyword' : 'identifier';
}

export function keywordsByCategory(
  category: KeywordCategory,
): readonly KeywordRecord[] {
  return KEYWORDS.filter((entry) => entry.category === category);
}

export function groupKeywords(): ReadonlyMap<KeywordCategory, readonly KeywordRecord[]> {
  const grouped = new Map<KeywordCategory, KeywordRecord[]>();
  for (const category of KEYWORD_CATEGORIES) {
    grouped.set(category, []);
  }
  for (const entry of KEYWORDS) {
    grouped.get(entry.category)?.push(entry);
  }
  return grouped;
}

export function keywordRegistryProblems(
  records: readonly KeywordRecord[] = KEYWORDS,
): string[] {
  const problems: string[] = [];
  if (records.length !== EXPECTED_KEYWORD_COUNT) {
    problems.push(`expected ${EXPECTED_KEYWORD_COUNT} keywords, found ${records.length}`);
  }
  const words = new Set<string>();
  const tokens = new Set<string>();
  for (const entry of records) {
    if (words.has(entry.word)) problems.push(`duplicate word: ${entry.word}`);
    if (tokens.has(entry.token)) problems.push(`duplicate token: ${entry.token}`);
    if (entry.token !== `KW_${entry.word.toUpperCase()}`) {
      problems.push(`token mismatch for ${entry.word}: ${entry.token}`);
    }
    if (!(KEYWORD_CATEGORIES as readonly string[]).includes(entry.category)) {
      problems.push(`unknown category for ${entry.word}: ${entry.category}`);
    }
    for (const field of ['meaning', 'syntax', 'example', 'grammarRule', 'docsAnchor'] as const) {
      if (!entry[field]) problems.push(`empty ${field} for ${entry.word}`);
    }
    words.add(entry.word);
    tokens.add(entry.token);
  }
  return problems;
}
