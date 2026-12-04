import { useMemo, useState } from 'react';
import type { AssembledProgram, JsArtifact } from '../../core/target/index.ts';

export type JsMode = 'asm-js-map' | 'generated-js';

interface JsViewProps {
  mode: JsMode;
  js: JsArtifact;
  program: AssembledProgram;
}

function CodePane({
  title,
  lines,
  highlight,
}: {
  title: string;
  lines: string[];
  highlight: { start: number; end: number } | null;
}) {
  return (
    <section className="panel">
      <h3>{title}</h3>
      <div className="table-wrap">
        <table className="asm-lines">
          <tbody>
            {lines.map((line, index) => {
              const lineNumber = index + 1;
              const selected =
                highlight !== null && lineNumber >= highlight.start && lineNumber <= highlight.end;
              return (
                <tr key={lineNumber} className={selected ? 'selected-row' : undefined}>
                  <td className="asm-line-number">{lineNumber}</td>
                  <td><code>{line || ' '}</code></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function JsView({ mode, js, program }: JsViewProps) {
  const [selected, setSelected] = useState<number | null>(null);
  const mapping = js.debugMap;
  const selectedEntry = selected === null ? null : mapping[selected] ?? null;
  const assemblyLines = useMemo(() => program.text.split(/\r\n|\r|\n/), [program.text]);
  const jsLines = useMemo(() => js.lines, [js.lines]);

  const exportJs = () => {
    const blob = new Blob([js.source], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'pixelcraft-program.js';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (js.status === 'error') {
    return (
      <div className="view-stack">
        <header className="view-header">
          <div>
            <span className="eyebrow">Target · Phase 10</span>
            <h1>JavaScript backend blocked</h1>
            <p>The generator refused invalid or unmapped assembly. No JavaScript artifact exists.</p>
          </div>
          <span className="status-pill error">ERROR</span>
        </header>
        <section className="panel">
          <ul className="diagnostic-list">
            {js.diagnostics.map((diagnostic) => (
              <li key={diagnostic.id} className={diagnostic.severity}><strong>{diagnostic.code}</strong> {diagnostic.message}</li>
            ))}
          </ul>
        </section>
      </div>
    );
  }

  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <span className="eyebrow">Target · Phase 10</span>
          <h1>{mode === 'asm-js-map' ? 'Assembly → JavaScript map' : 'Generated JavaScript'}</h1>
          <p>
            {mode === 'asm-js-map'
              ? 'Every generated JS case is derived from the verified decoded PCASM program. The assembly text is the only backend input; AST and TAC are not imported here.'
              : 'Deterministic generated module exposing createProgram(host). It executes explicit register/slot/PC cases, not a hidden source compiler.'}
          </p>
        </div>
        <span className="status-pill ok">MAPPED</span>
      </header>

      <section className="panel">
        <div className="semantic-stat-grid">
          <div><span>Backend</span><strong>{js.metadata.backend}</strong></div>
          <div><span>Functions</span><strong>{js.metadata.functionCount}</strong></div>
          <div><span>Instructions</span><strong>{js.metadata.instructionCount}</strong></div>
          <div><span>Assembly hash</span><strong><code>{js.metadata.assemblyTextHash.slice(0, 12)}…</code></strong></div>
          <div><span>JS hash</span><strong><code>{js.metadata.sourceHash.slice(0, 12)}…</code></strong></div>
          <div><span>Line map</span><strong>{js.debugMap.length}</strong></div>
        </div>
        <div className="grammar-lab-actions">
          <button type="button" onClick={exportJs}>Download .js</button>
          <span className="panel-meta">
            Export is the generated module itself; the source editor is not interpolated into it.
          </span>
        </div>
      </section>

      {mode === 'asm-js-map' ? (
        <>
          <section className="panel">
            <h2>Instruction mapping</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Function</th>
                    <th scope="col">PC</th>
                    <th scope="col">Opcode</th>
                    <th scope="col">Assembly</th>
                    <th scope="col">JS lines</th>
                    <th scope="col">TAC origin</th>
                  </tr>
                </thead>
                <tbody>
                  {mapping.map((entry, index) => (
                    <tr
                      key={`${entry.functionName}:${entry.pc}`}
                      className={index === selected ? 'selected-row' : undefined}
                      onClick={() => setSelected(index)}
                    >
                      <td>{entry.functionName}</td>
                      <td>{entry.pc}</td>
                      <td><code>{entry.opcode}</code></td>
                      <td>{entry.assemblyLine}</td>
                      <td>{entry.jsStartLine}–{entry.jsEndLine}</td>
                      <td><code>{entry.tacId ?? '—'}</code>{entry.sourceLine ? ` @${entry.sourceLine}:${entry.sourceColumn}` : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="honest-note">
              Select a row to synchronize both panes. JS line ranges are real generated lines; the assembly line is the
              original listing line, including comments.
            </p>
          </section>
          <div className="two-col">
            <CodePane
              title="Assembly (PCASM)"
              lines={assemblyLines}
              highlight={selectedEntry ? { start: selectedEntry.assemblyLine, end: selectedEntry.assemblyLine } : null}
            />
            <CodePane
              title="Generated JavaScript"
              lines={jsLines}
              highlight={selectedEntry ? { start: selectedEntry.jsStartLine, end: selectedEntry.jsEndLine } : null}
            />
          </div>
        </>
      ) : (
        <section className="panel">
          <h2>Generated module</h2>
          <CodePane title="pixelcraft-program.js" lines={jsLines} highlight={null} />
          <p className="honest-note">
            The module contains a dispatcher case for every assembly instruction, explicit PC transitions and a
            trampoline frame stack. It does not parse PixelCraft source and does not call the TAC interpreter.
          </p>
        </section>
      )}
    </div>
  );
}
