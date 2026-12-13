import type { ViewId } from '../navigation.ts';
import { CHEAT_SECTIONS } from '../../evaluation/cheats.ts';
import { ChevronIcon, DownloadIcon } from '../shell/icons.tsx';

export function CheatSheetsView({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  return (
    <div className="phase-view cheat-view" data-testid="cheat-sheets-view">
      <header className="phase-head">
        <div>
          <p className="eyebrow">Evaluate · printable revision</p>
          <h1>Cheat sheets</h1>
          <p className="phase-summary">
            Concise definitions and formulas. Each card links to the live computation, so the sheet is a
            memory aid rather than a replacement for the engine.
          </p>
        </div>
        <button type="button" className="button small" onClick={() => window.print()}>
          <DownloadIcon />
          Print / save PDF
        </button>
      </header>

      <div className="cheat-grid">
        {CHEAT_SECTIONS.map((section) => (
          <section className="panel cheat-card" key={section.id}>
            <div className="panel-head">
              <h2>{section.title}</h2>
              <button type="button" className="button small" onClick={() => onNavigate(section.route)}>
                Open live page
                <ChevronIcon />
              </button>
            </div>
            <dl className="cheat-list">
              {section.rows.map((row) => (
                <div key={row.term}>
                  <dt>{row.term}</dt>
                  <dd>{row.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>

      <section className="panel">
        <h2>Course coverage map (inherited)</h2>
        <p className="muted">
          The W1–W16 map in the master plan is inherited from the supplied plan. It is not independently
          verified against the teacher’s syllabus until Q3 is answered.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Week</th>
                <th>Topic</th>
                <th>Live route</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['W1', 'Phases of a compiler', 'home'],
                ['W2', 'Errors, symbols, lexical analysis', 'master-dfa'],
                ['W3', 'Ambiguity, precedence, associativity', 'ambiguity'],
                ['W4', 'Left recursion and factoring', 'recursion'],
                ['W5', 'Recursive descent, FIRST/FOLLOW, LL(1)', 'first-follow'],
                ['W6', 'Closure/GOTO, LR(0), SLR(1)', 'lr0'],
                ['W7', 'CLR, LALR, operator precedence', 'parser-comparison'],
                ['W9', 'SDD and binary-to-decimal lab', 'sdd'],
                ['W10', 'SDT, symbol table, TAC, runtime environment', 'tac'],
                ['W11', 'Activation records and TAC forms', 'activation'],
                ['W12', 'Quadruples, triples, backpatching', 'backpatching'],
                ['W13', 'DAG, optimization, loops', 'dag'],
                ['W14', 'Loop jamming, folding, peephole, idioms', 'machine-idioms'],
                ['W15', 'File handling, liveness, target generation', 'liveness'],
                ['W16', 'Project / PBL demonstration', 'demo'],
              ].map(([week, topic, route]) => (
                <tr key={week}>
                  <td>{week}</td>
                  <td>{topic}</td>
                  <td>
                    <button
                      type="button"
                      className="button small"
                      onClick={() => onNavigate(route as ViewId)}
                    >
                      {route}
                    </button>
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
