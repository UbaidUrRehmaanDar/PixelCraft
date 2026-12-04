import { useMemo, useState } from 'react';
import { KEYWORDS, KEYWORD_CATEGORIES } from '../../core/common/keywords.ts';
import {
  buildKeywordTrie,
  trieDepth,
} from '../../core/lexer/keywordTrie.ts';
import { AutomatonGraph, type GraphEdge, type GraphNode } from '../diagrams/AutomatonGraph.tsx';

export function KeywordTrieView({ onBack }: { onBack: () => void }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('All');

  const records = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return KEYWORDS.filter((record) => {
      if (category !== 'All' && record.category !== category) return false;
      if (!needle) return true;
      return (
        record.word.toLowerCase().includes(needle) ||
        record.token.toLowerCase().includes(needle) ||
        record.meaning.toLowerCase().includes(needle)
      );
    });
  }, [category, query]);

  const trie = useMemo(() => buildKeywordTrie(records), [records]);

  const nodes = useMemo<GraphNode[]>(
    () =>
      trie.nodes.map((node) => ({
        id: node.id,
        label: node.prefix === '' ? 'root' : node.prefix,
        category: node.terminal ? 'terminal' : 'plain',
        accepting: node.terminal,
        title: node.terminal
          ? `${node.prefix} → ${node.keyword?.token ?? ''}`
          : `prefix ${node.prefix}`,
      })),
    [trie],
  );

  const edges = useMemo<GraphEdge[]>(
    () =>
      trie.edges.map((edge) => ({
        from: edge.from,
        to: edge.to,
        label: edge.char,
      })),
    [trie],
  );

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Lexical · Phase 2</p>
          <h1>Keyword trie / DFA</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2 data-testid="keyword-count">{records.length} of {KEYWORDS.length} keywords</h2>
            <p>
              The trie is built from the same registry used by the scanner. Keyword lookup
              happens only after a complete identifier, so <code>letx</code> falls back to
              IDENT. Double borders mark accepting keyword terminals.
            </p>
            <p className="result-count">
              {trie.nodes.length} trie states · {trie.edges.length} edges · max depth {trieDepth(trie)}
            </p>
          </div>
          <div className="keyword-controls">
            <label className="field">
              <span className="sr-only">Search keywords</span>
              <input
                type="search"
                placeholder="Search words, tokens or meaning…"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </label>
            <label className="field">
              <span className="sr-only">Filter keyword category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="All">All categories</option>
                {KEYWORD_CATEGORIES.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <AutomatonGraph
          title="Keyword trie (a DFA over keyword spellings)"
          startId={trie.rootId}
          nodes={nodes}
          edges={edges}
          emptyMessage="No keyword matches the current filter."
        />
      </section>

      <section className="panel">
        <h2>Keyword terminals</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Word</th>
                <th scope="col">Token</th>
                <th scope="col">Category</th>
                <th scope="col">Grammar rule</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.word}>
                  <td>
                    <code>{record.word}</code>
                  </td>
                  <td>
                    <code>{record.token}</code>
                  </td>
                  <td>{record.category}</td>
                  <td>
                    <code>{record.grammarRule}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
