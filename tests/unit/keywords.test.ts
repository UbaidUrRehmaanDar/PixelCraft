import { describe, expect, it } from 'vitest';
import {
  EXPECTED_KEYWORD_COUNT,
  KEYWORDS,
  KEYWORD_BY_TOKEN,
  KEYWORD_BY_WORD,
  classifyIdentifier,
  groupKeywords,
  keywordRegistryProblems,
  keywordsByCategory,
} from '../../core/common/keywords.ts';

describe('keyword registry', () => {
  it('contains exactly 37 reserved words', () => {
    expect(KEYWORDS).toHaveLength(EXPECTED_KEYWORD_COUNT);
    expect(KEYWORDS).toHaveLength(37);
  });

  it('has no duplicates, no unknown categories and a KW_ token for every word', () => {
    expect(keywordRegistryProblems()).toEqual([]);
  });

  it('locks the category totals', () => {
    expect(keywordsByCategory('Declarations')).toHaveLength(4);
    expect(keywordsByCategory('Types')).toHaveLength(6);
    expect(keywordsByCategory('Selection')).toHaveLength(5);
    expect(keywordsByCategory('Loops and jumps')).toHaveLength(4);
    expect(keywordsByCategory('Error handling')).toHaveLength(3);
    expect(keywordsByCategory('Boolean values')).toHaveLength(2);
    expect(keywordsByCategory('Graphics')).toHaveLength(6);
    expect(keywordsByCategory('Colors')).toHaveLength(2);
    expect(keywordsByCategory('Program and utility')).toHaveLength(3);
    expect(keywordsByCategory('Built-in variables')).toHaveLength(2);
    expect([...groupKeywords().values()].reduce((sum, list) => sum + list.length, 0)).toBe(37);
  });

  it('distinguishes let from letx (longest identifier match, then keyword lookup)', () => {
    expect(classifyIdentifier('let')).toBe('keyword');
    expect(classifyIdentifier('letx')).toBe('identifier');
    expect(classifyIdentifier('on_render')).toBe('keyword');
    expect(classifyIdentifier('on_renderx')).toBe('identifier');
    expect(classifyIdentifier('frame')).toBe('keyword');
    expect(classifyIdentifier('frameCount')).toBe('identifier');
  });

  it('maps both spellings and token kinds', () => {
    expect(KEYWORD_BY_WORD.get('switch')?.token).toBe('KW_SWITCH');
    expect(KEYWORD_BY_WORD.get('on_render')?.token).toBe('KW_ON_RENDER');
    expect(KEYWORD_BY_TOKEN.get('KW_RGBA')?.word).toBe('rgba');
    expect(KEYWORD_BY_WORD.get('else if')).toBeUndefined();
  });

  it('gives every keyword a real explanation, syntax, example, rule and anchor', () => {
    for (const entry of KEYWORDS) {
      expect(entry.meaning.length).toBeGreaterThan(8);
      expect(entry.syntax.length).toBeGreaterThan(2);
      expect(entry.example.length).toBeGreaterThan(2);
      expect(entry.grammarRule).toMatch(/^[A-Za-z]/);
      expect(entry.docsAnchor).toMatch(/^spec-/);
    }
  });
});
