import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REQUIREMENT_ROWS } from '../../evaluation/requirements.ts';

/**
 * The recorded ruling requires every requirement to point at its implementation
 * *and* its test, and forbids counting documentation as completion. This test
 * enforces that mechanically: each row must name at least one source file and at
 * least one test file, and every named file must exist in the repository.
 */
describe('requirement traceability', () => {
  const sourcePath = /^(?:core|ui|cli|data|evaluation|runtime|scripts)\//;
  const testPath = /^tests\//;

  it('has unique ids and a non-empty topic for every row', () => {
    const ids = REQUIREMENT_ROWS.map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const row of REQUIREMENT_ROWS) {
      expect(row.topic.trim().length, row.id).toBeGreaterThan(8);
      expect(row.note.trim().length, row.id).toBeGreaterThan(10);
    }
  });

  it('links every implemented row to an implementation file and a test file that exist', () => {
    // Rows that record an external dependency (teacher confirmation, course
    // materials) have nothing in this repository to implement or test.
    const implemented = REQUIREMENT_ROWS.filter((row) => row.status !== 'pending-teacher');
    expect(implemented.length).toBe(REQUIREMENT_ROWS.length - 3);
    for (const row of implemented) {
      const paths = row.evidence
        .split(';')
        .map((part) => part.trim())
        .filter((part) => /^(?:core|ui|cli|data|evaluation|runtime|scripts|tests)\//.test(part));

      const implementation = paths.filter((path) => sourcePath.test(path));
      const tests = paths.filter((path) => testPath.test(path) || /\{.*\}/.test(path));

      expect(implementation.length, `${row.id} needs an implementation path`).toBeGreaterThan(0);
      expect(tests.length, `${row.id} needs a test path`).toBeGreaterThan(0);

      for (const path of paths) {
        // Globs such as tests/e2e/* are checked by prefix only.
        if (path.includes('*') || path.includes('{')) {
          expect(existsSync(path.split('/').slice(0, 2).join('/')), `${row.id}: ${path}`).toBe(true);
          continue;
        }
        expect(existsSync(path), `${row.id}: ${path} does not exist`).toBe(true);
      }
    }
  });
});
