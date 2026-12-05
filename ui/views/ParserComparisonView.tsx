import type { ViewId } from '../navigation.ts';

const ROWS = [
  {
    parser: 'LL(1)',
    table: 'Predictive table from nullability + FIRST/FOLLOW',
    lookahead: 'One token chooses one production',
    conflict: 'Multiple productions in one cell',
    live: 'll1' as ViewId,
  },
  {
    parser: 'Operator precedence',
    table: 'Precedence relations between adjacent terminals',
    lookahead: 'Terminal relations',
    conflict: 'Missing or non-antisymmetric relation',
    live: 'operator-precedence' as ViewId,
  },
  {
    parser: 'SLR(1)',
    table: 'LR(0) states + FOLLOW for reduce',
    lookahead: 'FOLLOW(A) for reductions',
    conflict: 'Shift/reduce or reduce/reduce in ACTION',
    live: 'slr' as ViewId,
  },
  {
    parser: 'CLR(1)',
    table: 'LR(1) item sets with item-specific lookaheads',
    lookahead: 'Per-item lookahead',
    conflict: 'Conflict survives canonical LR(1)',
    live: 'clr' as ViewId,
  },
  {
    parser: 'LALR(1)',
    table: 'Merge CLR states with the same LR(0) core',
    lookahead: 'Merged lookahead sets',
    conflict: 'Merge can introduce a reduce/reduce conflict',
    live: 'lalr' as ViewId,
  },
] as const;

export function ParserComparisonView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  return (
    <div className="phase-view" data-testid="parser-comparison-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Syntax · parser comparison</p>
          <h1>Parser comparison</h1>
          <p className="phase-summary">
            These are the live table constructions in the Grammar Lab. A conflict is not reported as an
            ambiguity proof; open the corresponding analysis and use a preset to verify.
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Parser</th>
                <th>Table basis</th>
                <th>Lookahead</th>
                <th>Conflict evidence</th>
                <th>Open lab</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row.parser}>
                  <td>
                    <strong>{row.parser}</strong>
                  </td>
                  <td>{row.table}</td>
                  <td>{row.lookahead}</td>
                  <td>{row.conflict}</td>
                  <td>
                    <button type="button" className="button small" onClick={() => onNavigate(row.live)}>
                      Analyze
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>What to demonstrate</h2>
        <ol className="step-list">
          <li>Open the CLR-but-not-SLR preset and show that CLR has fewer conflicts.</li>
          <li>Open the CLR-but-not-LALR preset and show the merge-induced conflict.</li>
          <li>Open the ambiguous expression preset; run ambiguity search separately.</li>
          <li>State explicitly that a bounded search can say “no witness found”, never “proved unambiguous”.</li>
        </ol>
        <button type="button" className="button primary" onClick={() => onNavigate('grammar-lab')}>
          Open Grammar Lab
        </button>
      </section>
    </div>
  );
}
