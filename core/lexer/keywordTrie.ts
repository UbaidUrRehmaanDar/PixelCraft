import { KEYWORDS } from '../common/keywords.ts';
import type { KeywordRecord } from '../common/keywords.ts';

/**
 * Keyword trie derived from the same registry as the lexer. The scanner uses
 * the map for lookup; this trie is the algorithmic view and is tested to agree
 * with the map on every keyword and on identifier fallbacks.
 */

export interface KeywordTrieNode {
  id: string;
  prefix: string;
  depth: number;
  terminal: boolean;
  keyword?: KeywordRecord;
  children: Record<string, string>;
}

export interface KeywordTrieEdge {
  from: string;
  to: string;
  char: string;
}

export interface KeywordTrie {
  rootId: string;
  nodes: KeywordTrieNode[];
  edges: KeywordTrieEdge[];
}

export function buildKeywordTrie(
  records: readonly KeywordRecord[] = KEYWORDS,
): KeywordTrie {
  const nodes: KeywordTrieNode[] = [];
  const edges: KeywordTrieEdge[] = [];
  const root: KeywordTrieNode = {
    id: 'k0',
    prefix: '',
    depth: 0,
    terminal: false,
    children: {},
  };
  nodes.push(root);

  for (const record of [...records].sort((a, b) => a.word.localeCompare(b.word))) {
    let current = root;
    for (const char of record.word) {
      const childId = current.children[char];
      if (childId) {
        current = nodes.find((node) => node.id === childId) as KeywordTrieNode;
        continue;
      }
      const node: KeywordTrieNode = {
        id: `k${nodes.length}`,
        prefix: current.prefix + char,
        depth: current.depth + 1,
        terminal: false,
        children: {},
      };
      nodes.push(node);
      current.children[char] = node.id;
      edges.push({ from: current.id, to: node.id, char });
      current = node;
    }
    current.terminal = true;
    current.keyword = record;
  }

  return { rootId: root.id, nodes, edges };
}

export function trieLookup(trie: KeywordTrie, word: string): KeywordRecord | null {
  let node: KeywordTrieNode | undefined = trie.nodes.find(
    (candidate) => candidate.id === trie.rootId,
  );
  if (!node) return null;
  for (const char of word) {
    const childId: string | undefined = node.children[char];
    if (!childId) return null;
    const child: KeywordTrieNode | undefined = trie.nodes.find(
      (candidate) => candidate.id === childId,
    );
    if (!child) return null;
    node = child;
  }
  return node.terminal ? (node.keyword ?? null) : null;
}

export function trieDepth(trie: KeywordTrie): number {
  return trie.nodes.reduce((max, node) => Math.max(max, node.depth), 0);
}
