import { useMemo, useState } from 'react';
import {
  EBNF_TEXT,
  PRODUCTIONS,
  bnfText,
  productionsFor,
} from '../../core/grammar/grammar.ts';

export function GrammarView({
  onNavigate,
}: {
  onNavigate: (view: 'first-follow' | 'll1') => void;
}) {
  const [selected, setSelected] = useState('Program');
  const [query, setQuery] = useState('');

  const rules = useMemo(() => {
    const names = [...new Set(PRODUCTIONS.map((production) => production.lhs))];
    const needle = query.trim().toLowerCase();
    if (!needle) return names;
    return names.filter((name) => name.toLowerCase().includes(needle));
  }, [query]);

  const selectedProductions = productionsFor(selected);

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Syntax · Phase 3</p>
          <h1>Grammar and BNF</h1>
        </div>
        <div className="hero-actions">
          <button type="button" className="button small" onClick={() => onNavigate('first-follow')}>
            FIRST / FOLLOW (G4)
          </button>
          <button type="button" className="button small" onClick={() => onNavigate('ll1')}>
            LL(1) table (G4)
          </button>
        </div>
      </div>

      <section className="panel">
        <h2>Production registry</h2>
        <p>
          {PRODUCTIONS.length} productions over {rules.length} nonterminals. The registry is the
          single source used by the grammar page, the BNF generator and the Phase 4 analyses.
          The recursive-descent parser mirrors these rules and a test requires every scanner
          token kind used by the parser to be declared as a terminal here.
        </p>
        <div className="keyword-controls">
          <label className="field">
            <span className="sr-only">Search nonterminals</span>
            <input
              type="search"
              placeholder="Filter nonterminals…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="grammar-layout">
          <ul className="rule-list" aria-label="Nonterminals">
            {rules.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  className={name === selected ? 'rule-button active' : 'rule-button'}
                  onClick={() => setSelected(name)}
                >
                  {name}
                  <span>{productionsFor(name).length}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="rule-detail">
            <h3>{selected}</h3>
            {selectedProductions.map((production) => (
              <p key={production.id} className="production-row">
                <span className="production-id">P{production.id}</span>
                <code>
                  {production.lhs} →{' '}
                  {production.rhs.length === 0
                    ? 'ε'
                    : production.rhs
                        .map((symbol) =>
                          symbol.kind === 'terminal'
                            ? `"${symbol.name}"`
                            : symbol.name,
                        )
                        .join(' ')}
                </code>
              </p>
            ))}
            <p className="result-count">EBNF origin: {selectedProductions[0]?.origin}</p>
          </div>
        </div>
      </section>

      <section className="panel">
        <h2>EBNF (authoritative surface)</h2>
        <pre className="code-block">
          <code>{EBNF_TEXT}</code>
        </pre>
      </section>

      <section className="panel">
        <h2>Generated BNF</h2>
        <p>
          Generated programmatically from the registry; helper nonterminals make repetition and
          option explicit. This is the input for FIRST/FOLLOW and LL(1) in Phase 4.
        </p>
        <pre className="code-block">
          <code>{bnfText()}</code>
        </pre>
      </section>
    </div>
  );
}
