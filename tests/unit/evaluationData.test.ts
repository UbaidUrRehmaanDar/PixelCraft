import { describe, expect, it } from 'vitest';
import { REQUIREMENT_ROWS } from '../../evaluation/requirements.ts';
import { VIVA_QUESTIONS } from '../../evaluation/viva.ts';
import { SELF_TEST_QUESTIONS } from '../../evaluation/selfTest.ts';
import { DEMO_STEPS } from '../../evaluation/demo.ts';
import { CHEAT_SECTIONS } from '../../evaluation/cheats.ts';
import { NAV_GROUPS } from '../../ui/navigation.ts';

const routes = new Set(NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id)));

describe('evaluation content', () => {
  it('keeps requirement statuses honest and routes valid', () => {
    expect(REQUIREMENT_ROWS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(REQUIREMENT_ROWS.map((row) => row.id)).size).toBe(REQUIREMENT_ROWS.length);
    // Every implemented row is passed; the only exceptions are the three rows
    // that need the real lecturer's written answer. Nothing is left partial.
    const external = REQUIREMENT_ROWS.filter((row) => row.status === 'owner-decided');
    expect(external).toHaveLength(3);
    expect(REQUIREMENT_ROWS.some((row) => row.status === 'pending-teacher')).toBe(false);
    const implemented = REQUIREMENT_ROWS.filter((row) => !external.includes(row));
    expect(implemented.every((row) => row.status === 'passed')).toBe(true);
    expect(REQUIREMENT_ROWS.some((row) => row.status === 'partial')).toBe(false);
    expect(REQUIREMENT_ROWS.some((row) => row.status === 'not-tested')).toBe(false);
    for (const row of REQUIREMENT_ROWS) expect(routes.has(row.route)).toBe(true);
  });

  it('provides more than 50 unique, non-empty viva questions with valid routes', () => {
    expect(VIVA_QUESTIONS.length).toBeGreaterThanOrEqual(50);
    expect(new Set(VIVA_QUESTIONS.map((question) => question.id)).size).toBe(VIVA_QUESTIONS.length);
    expect(new Set(VIVA_QUESTIONS.map((question) => question.question)).size).toBe(VIVA_QUESTIONS.length);
    for (const question of VIVA_QUESTIONS) {
      expect(question.answer.length).toBeGreaterThan(40);
      expect(question.followUp.length).toBeGreaterThan(10);
      expect(routes.has(question.route)).toBe(true);
    }
    expect(new Set(VIVA_QUESTIONS.map((question) => question.phase)).size).toBeGreaterThanOrEqual(10);
  });

  it('has deterministic self-test answers that point at real pages', () => {
    expect(SELF_TEST_QUESTIONS.length).toBeGreaterThanOrEqual(10);
    for (const question of SELF_TEST_QUESTIONS) {
      expect(question.options.length).toBeGreaterThanOrEqual(4);
      expect(question.correct).toBeGreaterThanOrEqual(0);
      expect(question.correct).toBeLessThan(question.options.length);
      expect(question.rationale.length).toBeGreaterThan(20);
      expect(routes.has(question.route)).toBe(true);
    }
  });

  it('has an ordered demo and printable cheat sheets linked to live routes', () => {
    expect(DEMO_STEPS).toHaveLength(12);
    expect(DEMO_STEPS[0].route).toBe('home');
    for (const step of DEMO_STEPS) {
      expect(step.action.length).toBeGreaterThan(10);
      expect(routes.has(step.route)).toBe(true);
    }
    expect(CHEAT_SECTIONS.length).toBeGreaterThanOrEqual(6);
    for (const section of CHEAT_SECTIONS) {
      expect(section.rows.length).toBeGreaterThanOrEqual(4);
      expect(routes.has(section.route)).toBe(true);
    }
  });
});
