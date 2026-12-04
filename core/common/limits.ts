/**
 * Concrete limits from docs/runtime-and-limits.md. These are product defaults,
 * not suggestions: every enforcement point reports a registry diagnostic when
 * a cap is reached, and a capped result is never presented as a rejection.
 */
export interface Limits {
  sourceBytes: number;
  tokens: number;
  lexicalErrors: number;
  syntaxErrors: number;
  semanticErrors: number;
  stringBytes: number;
  identifierChars: number;
  tacInstructionsPerFunction: number;
  assemblyBytes: number;
  compileMs: number;
  grammarProductions: number;
  grammarSymbolsPerProduction: number;
  grammarStates: number;
  grammarItems: number;
  grammarMs: number;
  ambiguityStringLength: number;
  ambiguityTrees: number;
  instructionBudget: number;
  callDepth: number;
  frameStackBytes: number;
  canvasMin: number;
  canvasMax: number;
  drawPerTick: number;
  consoleLines: number;
  consoleBytes: number;
  runtimeStringBytes: number;
  ticksCatchUp: number;
  messageRows: number;
  messageBytes: number;
  outputBytes: number;
  jsBytes: number;
}

export const DEFAULT_LIMITS: Readonly<Limits> = Object.freeze({
  sourceBytes: 256 * 1024,
  tokens: 100_000,
  lexicalErrors: 20,
  syntaxErrors: 20,
  semanticErrors: 20,
  stringBytes: 1024 * 1024,
  identifierChars: 255,
  tacInstructionsPerFunction: 100_000,
  assemblyBytes: 8 * 1024 * 1024,
  compileMs: 10_000,
  grammarProductions: 200,
  grammarSymbolsPerProduction: 64,
  grammarStates: 10_000,
  grammarItems: 100_000,
  grammarMs: 5_000,
  ambiguityStringLength: 8,
  ambiguityTrees: 10_000,
  instructionBudget: 100_000,
  callDepth: 256,
  frameStackBytes: 8 * 1024 * 1024,
  canvasMin: 1,
  canvasMax: 4096,
  drawPerTick: 10_000,
  consoleLines: 2_000,
  consoleBytes: 1024 * 1024,
  runtimeStringBytes: 1024 * 1024,
  ticksCatchUp: 5,
  messageRows: 1_000,
  messageBytes: 1024 * 1024,
  outputBytes: 16 * 1024 * 1024,
  jsBytes: 16 * 1024 * 1024,
});

export const HARD_LIMITS: Readonly<Limits> = Object.freeze({
  ...DEFAULT_LIMITS,
  sourceBytes: 1024 * 1024,
  tokens: 250_000,
  stringBytes: 4 * 1024 * 1024,
  tacInstructionsPerFunction: 250_000,
  assemblyBytes: 32 * 1024 * 1024,
  compileMs: 60_000,
  grammarProductions: 1_000,
  grammarSymbolsPerProduction: 256,
  grammarStates: 50_000,
  grammarItems: 500_000,
  grammarMs: 30_000,
  ambiguityStringLength: 12,
  ambiguityTrees: 100_000,
  instructionBudget: 1_000_000,
  callDepth: 1024,
  frameStackBytes: 32 * 1024 * 1024,
  drawPerTick: 50_000,
  consoleLines: 10_000,
  consoleBytes: 4 * 1024 * 1024,
  runtimeStringBytes: 4 * 1024 * 1024,
  messageRows: 5_000,
  messageBytes: 4 * 1024 * 1024,
  outputBytes: 64 * 1024 * 1024,
  jsBytes: 64 * 1024 * 1024,
});

export function clampLimits(limits: Partial<Limits>): Limits {
  const merged = { ...DEFAULT_LIMITS, ...limits };
  const result = { ...merged };
  for (const key of Object.keys(result) as (keyof Limits)[]) {
    const hard = HARD_LIMITS[key];
    result[key] = Math.min(Math.max(1, Math.trunc(merged[key])), hard);
  }
  return result;
}
