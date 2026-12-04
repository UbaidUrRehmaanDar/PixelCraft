import { describe, expect, it } from 'vitest';
import { KEYWORDS, KEYWORD_BY_WORD } from '../../core/common/keywords.ts';
import {
  buildKeywordTrie,
  trieDepth,
  trieLookup,
} from '../../core/lexer/keywordTrie.ts';

const trie = buildKeywordTrie();

describe('keyword trie', () => {
  it('looks up every keyword and agrees with the registry', () => {
    for (const record of KEYWORDS) {
      expect(trieLookup(trie, record.word)?.token).toBe(record.token);
      expect(KEYWORD_BY_WORD.get(record.word)?.token).toBe(record.token);
    }
  });

  it('falls back to identifier for prefixes and extensions', () => {
    expect(trieLookup(trie, 'le')).toBeNull();
    expect(trieLookup(trie, 'letx')).toBeNull();
    expect(trieLookup(trie, 'on_render')).not.toBeNull();
    expect(trieLookup(trie, 'on_renderx')).toBeNull();
    expect(trieLookup(trie, '')).toBeNull();
  });

  it('shares prefixes instead of duplicating them', () => {
    const letNode = trie.nodes.find((node) => node.prefix === 'let');
    expect(letNode?.terminal).toBe(true);
    expect(letNode?.keyword?.word).toBe('let');
    const onNode = trie.nodes.find((node) => node.prefix === 'on');
    expect(onNode?.children['_']).toBeDefined();
    expect(trieDepth(trie)).toBeGreaterThanOrEqual('on_render'.length);
  });

  it('has one terminal per keyword and no terminal without a record', () => {
    const terminals = trie.nodes.filter((node) => node.terminal);
    expect(terminals).toHaveLength(KEYWORDS.length);
    for (const node of terminals) {
      expect(node.keyword).toBeDefined();
      expect(KEYWORD_BY_WORD.get(node.prefix)?.token).toBe(node.keyword?.token);
    }
  });

  it('marks every non-terminal node as non-accepting', () => {
    for (const node of trie.nodes) {
      if (!node.terminal) expect(node.keyword).toBeUndefined();
    }
  });
});
