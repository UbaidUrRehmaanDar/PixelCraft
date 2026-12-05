import { existsSync, readFileSync, statSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  RELEASE_CHECKS,
  RELEASE_LIMITATIONS,
  RELEASE_MANIFEST,
  RELEASE_STATUS_LABELS,
} from '../../evaluation/release.ts';
import { ReleaseView } from '../../ui/views/ReleaseView.tsx';

describe('release evidence', () => {
  it('keeps teacher/presentation items out of the passed count', () => {
    expect(RELEASE_CHECKS.filter((check) => check.status === 'pending-teacher')).toHaveLength(0);
    // The three external rows are closed by a recorded owner decision, never as teacher approval.
    expect(RELEASE_CHECKS.filter((check) => check.status === 'owner-decided')).toHaveLength(3);
    expect(RELEASE_CHECKS.filter((check) => check.status === 'not-tested')).toHaveLength(0);
    expect(RELEASE_CHECKS.filter((check) => check.status === 'partial')).toHaveLength(0);
    // Everything that is not awaiting the real lecturer must be passed.
    const external = RELEASE_CHECKS.filter((check) => check.status === 'owner-decided');
    expect(RELEASE_CHECKS.filter((check) => !external.includes(check)).every((check) => check.status === 'passed')).toBe(
      true,
    );
    expect(RELEASE_LIMITATIONS.length).toBeGreaterThanOrEqual(8);
    expect(RELEASE_MANIFEST.unitTests).toBeGreaterThan(0);
    expect(RELEASE_MANIFEST.e2eTests).toBeGreaterThan(0);
  });

  it('ships real, non-empty release sample artifacts', () => {
    for (const file of [
      'public/release/d1-shapes.pxl',
      'public/release/d1-shapes.pasm',
      'public/release/d1-shapes.js',
      'public/release/d1-shapes.html',
      'public/release/d5-animation.pxl',
      'public/release/d5-animation.pasm',
      'public/release/d5-animation.js',
      'public/release/d5-animation.html',
      'doc/report.md',
      'doc/accessibility.md',
    ]) {
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeGreaterThan(50);
    }
  });

  it('renders the release page with the incomplete-acceptance warning', () => {
    render(<ReleaseView onNavigate={() => {}} />);
    expect(screen.getByTestId('release-view')).toBeVisible();
    expect(screen.getByTestId('release-view')).toHaveTextContent('G13 acceptance incomplete');
    expect(screen.getByTestId('release-count-owner-decided')).toHaveTextContent('3');
    expect(screen.getByTestId('release-table')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Download manifest/i })).toHaveAttribute(
      'href',
      '/release/test-manifest.json',
    );
    expect(screen.getByRole('link', { name: /D5 standalone HTML/i })).toHaveAttribute(
      'href',
      '/release/d5-animation.html',
    );
  });

  it('keeps the shipped manifest identical to the counts the page renders', () => {
    const disk = JSON.parse(readFileSync('doc/test-manifest.json', 'utf8')) as {
      unitTests: number;
      unitFiles: number;
      e2eTests: number;
      skipped: number;
      commands: Array<{ command: string; status: string }>;
    };
    const published = JSON.parse(readFileSync('public/release/test-manifest.json', 'utf8')) as typeof disk;
    expect(published).toEqual(disk);
    expect(disk.unitTests).toBe(RELEASE_MANIFEST.unitTests);
    expect(disk.unitFiles).toBe(RELEASE_MANIFEST.unitFiles);
    expect(disk.e2eTests).toBe(RELEASE_MANIFEST.e2eTests);
    expect(disk.skipped).toBe(0);
    for (const entry of disk.commands) expect(entry.status, entry.command).toBe('passed');
  });

  it('keeps release check ids unique and every row evidenced', () => {
    const ids = RELEASE_CHECKS.map((check) => check.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const check of RELEASE_CHECKS) {
      expect(check.requirement.length, check.id).toBeGreaterThan(10);
      expect(check.evidence.length, check.id).toBeGreaterThan(3);
      expect(RELEASE_STATUS_LABELS[check.status], check.id).toBeTruthy();
    }
  });
});
