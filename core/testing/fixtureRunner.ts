/**
 * Versioned fixture contract. Fixtures carry independently authored expected
 * values; the runner never regenerates goldens from the system under test.
 */

export type FixtureKind =
  | 'lexer'
  | 'parser'
  | 'grammar'
  | 'semantic'
  | 'icg'
  | 'optimization'
  | 'target'
  | 'assembly'
  | 'jsgen'
  | 'runtime'
  | 'ui';

export interface FixtureExpectation {
  status: 'ok' | 'error' | 'partial' | 'skipped' | 'cancelled';
  codes?: string[];
  /** Ordered normalised observations, e.g. printed lines or draw commands. */
  log?: string[];
  facts?: Record<string, unknown>;
}

export interface Fixture {
  version: 1;
  id: string;
  kind: FixtureKind;
  description: string;
  input: string;
  options?: Record<string, unknown>;
  expected: FixtureExpectation;
}

export interface FixtureOutcome {
  status: FixtureExpectation['status'];
  codes: string[];
  log: string[];
  facts: Record<string, unknown>;
}

export interface FixtureCheck {
  ok: boolean;
  failures: string[];
}

export function validateFixture(fixture: Fixture): string[] {
  const problems: string[] = [];
  if (fixture.version !== 1) problems.push(`unsupported fixture version: ${fixture.version}`);
  if (!fixture.id) problems.push('fixture has no id');
  if (!fixture.kind) problems.push('fixture has no kind');
  if (!fixture.description) problems.push('fixture has no description');
  if (typeof fixture.input !== 'string') problems.push('fixture input must be a string');
  if (!fixture.expected || !fixture.expected.status) problems.push('fixture has no expected status');
  return problems;
}

export function compareOutcome(
  expected: FixtureExpectation,
  actual: FixtureOutcome,
): FixtureCheck {
  const failures: string[] = [];
  if (expected.status !== actual.status) {
    failures.push(`status: expected ${expected.status}, got ${actual.status}`);
  }
  if (expected.codes) {
    const expectedCodes = [...expected.codes].sort().join(',');
    const actualCodes = [...actual.codes].sort().join(',');
    if (expectedCodes !== actualCodes) {
      failures.push(`codes: expected [${expectedCodes}], got [${actualCodes}]`);
    }
  }
  if (expected.log) {
    const expectedLog = expected.log.join('\n');
    const actualLog = actual.log.join('\n');
    if (expectedLog !== actualLog) {
      failures.push(`log mismatch:\n--- expected\n${expectedLog}\n--- actual\n${actualLog}`);
    }
  }
  if (expected.facts) {
    for (const [key, value] of Object.entries(expected.facts)) {
      const actualValue = actual.facts[key];
      if (JSON.stringify(value) !== JSON.stringify(actualValue)) {
        failures.push(
          `fact ${key}: expected ${JSON.stringify(value)}, got ${JSON.stringify(actualValue)}`,
        );
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

/** Runs one fixture through a pure function and compares the declared outcome. */
export function runFixture(
  fixture: Fixture,
  run: (fixture: Fixture) => FixtureOutcome,
): FixtureCheck {
  const problems = validateFixture(fixture);
  if (problems.length > 0) return { ok: false, failures: problems };
  return compareOutcome(fixture.expected, run(fixture));
}
