import { useMemo, useState } from 'react';
import type { ViewId } from '../navigation.ts';
import type { NodeAnnotation, SemanticResult, TypedAstNode } from '../../core/semantic/model.ts';
import { evaluateBinarySdd } from '../../core/semantic/binarySdd.ts';
import { binaryResult, unaryResult, type SemanticType } from '../../core/semantic/types.ts';
import { flowText } from '../../core/semantic/model.ts';
import { symbolKindLabel } from '../../core/semantic/symbols.ts';

export type SemanticMode =
  | 'sdd'
  | 'annotated-tree'
  | 'ast'
  | 'symbol-table'
  | 'type-trace'
  | 'activation'
  | 'semantic-errors';

const MODE_TITLES: Record<SemanticMode, string> = {
  sdd: 'SDD / SDT',
  'annotated-tree': 'Annotated tree',
  ast: 'Typed AST',
  'symbol-table': 'Symbol table and scopes',
  'type-trace': 'Type checking',
  activation: 'Activation records',
  'semantic-errors': 'Semantic and type errors',
};

const MODE_INTRO: Record<SemanticMode, string> = {
  sdd: 'Declarative attributes are computed by the real semantic traversal; SDT actions are the actual visit points.',
  'annotated-tree': 'The original AST is unchanged. Types, symbol IDs and constant values live in an immutable side table.',
  ast: 'A separate typed projection of the AST. Every identifier reference shown here has a resolved symbol ID.',
  'symbol-table': 'Scopes retain their parent links and closed history. Shadowed declarations receive different symbol IDs.',
  'type-trace': 'Every expression type is logged with its expected type, plus a computed operator matrix from the same rules.',
  activation: 'Conceptual frames only: slot offsets, spills and saved registers are finalized after liveness analysis.',
  'semantic-errors': 'Only diagnostics produced by the semantic and type phases. Warnings do not mark the phase failed.',
};

const VALUE_TYPES: SemanticType[] = ['int', 'float', 'string', 'bool', 'color'];
const BINARY_OPS = ['+', '-', '*', '/', '%', '==', '!=', '<', '<=', '>', '>=', '&&', '||'];

function spanText(span: { line: number; col: number }): string {
  return `${span.line}:${span.col}`;
}

function typeBadge(type: SemanticType): string {
  return type === 'error' ? 'error' : type;
}

function statusClass(result: SemanticResult): string {
  return result.status === 'ok' ? 'badge ok' : 'badge warning';
}

function firstAnnotation(result: SemanticResult | null): NodeAnnotation | null {
  if (!result) return null;
  return result.sdd.length > 0 ? result.annotations.get(result.sdd[0].nodeId) ?? null : null;
}

function AttributeCard({ annotation }: { annotation: NodeAnnotation | null }) {
  if (!annotation) {
    return <p className="honest-note">Select a node to inspect its attributes.</p>;
  }
  return (
    <div className="sdd-card">
      <div className="sdd-card-head">
        <div>
          <p className="eyebrow">Node {annotation.nodeId}</p>
          <h3>{annotation.rule}</h3>
        </div>
        <span className="badge">{typeBadge(annotation.type)}</span>
      </div>
      <p className="result-count">Evaluation order #{annotation.order}</p>
      <p>{annotation.sdd.action}</p>
      <div className="two-col">
        <div>
          <h4>Inherited</h4>
          <dl className="attribute-list">
            {Object.entries(annotation.sdd.inherited).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd><code>{value}</code></dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h4>Synthesized</h4>
          <dl className="attribute-list">
            {Object.entries(annotation.sdd.synthesized).map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd><code>{value}</code></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <p className="result-count">
        Depends on: {annotation.dependencies.length > 0 ? annotation.dependencies.join(', ') : '(leaf)'}
      </p>
      <p className="honest-note">
        <code>place</code> and <code>code</code> are intentionally deferred to ICG (G6); no temporary IDs
        are invented in the semantic phase.
      </p>
    </div>
  );
}

function TreeRow({
  node,
  result,
  selectedId,
  onSelect,
  depth,
}: {
  node: TypedAstNode;
  result: SemanticResult;
  selectedId: string | null;
  onSelect: (id: string) => void;
  depth: number;
}) {
  const annotation = result.annotations.get(node.id);
  const [expanded, setExpanded] = useState(depth < 4);
  const hasChildren = node.children.length > 0;
  const selected = selectedId === node.id;
  // Two sibling controls, never nested: a disclosure button and a select button.
  // (A focusable control inside <summary> is an accessibility violation.)
  return (
    <li>
      <div className={selected ? 'tree-row selected-row' : 'tree-row'}>
        {hasChildren ? (
          <button
            type="button"
            className="tree-toggle"
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.kind}`}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? '▾' : '▸'}
          </button>
        ) : (
          <span className="tree-toggle-spacer" aria-hidden="true" />
        )}
        <button
          type="button"
          className="tree-select"
          aria-pressed={selected}
          onClick={() => onSelect(node.id)}
        >
          <span className="tree-label">{node.kind}</span>
          <span className="type-pill">{typeBadge(annotation?.type ?? node.type)}</span>
          {annotation?.symbolId ? <span className="symbol-pill">{annotation.symbolId}</span> : null}
          {annotation?.constantValue !== undefined ? (
            <span className="tree-meta">= {String(annotation.constantValue)}</span>
          ) : null}
          <span className="tree-meta">{spanText(node.span)}</span>
        </button>
      </div>
      {hasChildren && expanded ? (
        <ul>
          {node.children.map((child) => (
            <TreeRow
              key={child.id}
              node={child}
              result={result}
              selectedId={selectedId}
              onSelect={onSelect}
              depth={depth + 1}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

function SddPanel({
  result,
  selected,
  selectedAnnotation,
  onSelect,
  onNavigate,
}: {
  result: SemanticResult;
  selected: string | null;
  selectedAnnotation: NodeAnnotation | null;
  onSelect: (id: string) => void;
  onNavigate?: (view: ViewId) => void;
}) {
  const [binaryInput, setBinaryInput] = useState('1011');
  const [query, setQuery] = useState('');
  const binary = useMemo(() => evaluateBinarySdd(binaryInput), [binaryInput]);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return result.sdd.filter(
      (record) =>
        !needle ||
        record.rule.toLowerCase().includes(needle) ||
        record.action.toLowerCase().includes(needle) ||
        record.synthesized.type.toLowerCase().includes(needle),
    );
  }, [result.sdd, query]);

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Attribute evaluation</h2>
            <p>
              {result.sdd.length} real attribute records were produced by one traversal. Click a row
              to follow synthesized and inherited dependencies.
            </p>
          </div>
          <label className="field">
            <span className="sr-only">Filter SDD records</span>
            <input
              type="search"
              placeholder="Filter rule, action or type…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="sdd-layout">
          <div className="table-wrap sdd-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Rule / node</th>
                  <th scope="col">Action</th>
                  <th scope="col">Type</th>
                  <th scope="col">Dependencies</th>
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 300).map((record) => (
                  <tr
                    key={record.nodeId}
                    className={record.nodeId === selected ? 'selected-row' : undefined}
                    onClick={() => onSelect(record.nodeId)}
                  >
                    <td>{record.order}</td>
                    <td>
                      <code>{record.rule}</code>
                      <br />
                      <small>{record.nodeId}</small>
                    </td>
                    <td>{record.action}</td>
                    <td><code>{record.synthesized.type}</code></td>
                    <td><code>{record.dependencies.join(', ') || '—'}</code></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <AttributeCard annotation={selectedAnnotation} />
        </div>
      </section>

      <section className="panel">
        <h2>Binary-to-decimal SDD lab</h2>
        <p>
          Grammar <code>B → B bit | bit</code>, <code>bit → '0' | '1'</code>. The synthesized
          attribute is <code>B.val = 2 × B_left.val + bit.val</code>. This is a separate teaching
          derivation, not the production parser.
        </p>
        <div className="grammar-lab-actions">
          <label className="field">
            <span>Binary string</span>
            <input
              value={binaryInput}
              onChange={(event) => setBinaryInput(event.target.value)}
              spellCheck={false}
            />
          </label>
          {onNavigate ? (
            <button type="button" className="button" onClick={() => onNavigate('annotated-tree')}>
              Open annotated tree
            </button>
          ) : null}
        </div>
        {binary.status === 'error' ? (
          <p className="error-note">{binary.error}</p>
        ) : (
          <>
            <p>
              <code>{binary.input}</code> → <strong>{binary.decimal}</strong>
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">#</th>
                    <th scope="col">Prefix</th>
                    <th scope="col">Production</th>
                    <th scope="col">Previous</th>
                    <th scope="col">bit.val</th>
                    <th scope="col">B.val = 2·left + bit</th>
                  </tr>
                </thead>
                <tbody>
                  {binary.steps.map((step) => (
                    <tr key={step.index}>
                      <td>{step.index}</td>
                      <td><code>{step.derivation}</code></td>
                      <td><code>{step.production}</code></td>
                      <td>{step.previous}</td>
                      <td>{step.bit}</td>
                      <td><strong>{step.value}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="honest-note">{binary.note}</p>
          </>
        )}
      </section>
    </>
  );
}

function TreePanel({
  result,
  mode,
  selected,
  selectedAnnotation,
  onSelect,
}: {
  result: SemanticResult;
  mode: 'annotated-tree' | 'ast';
  selected: string | null;
  selectedAnnotation: NodeAnnotation | null;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>{mode === 'ast' ? 'Typed AST projection' : 'Annotated AST'}</h2>
          <p>
            {result.stats.annotationCount} annotations over {result.stats.nodeCount} AST nodes.
            {mode === 'ast'
              ? ' The original AST remains available to later phases and the optimizer oracle.'
              : ' Selecting a node shows the exact attribute record.'}
          </p>
        </div>
      </div>
      <div className="semantic-tree-layout">
        <ul className="ast-tree">
          <TreeRow
            node={result.typedAst}
            result={result}
            selectedId={selected}
            onSelect={onSelect}
            depth={0}
          />
        </ul>
        {mode === 'annotated-tree' ? <AttributeCard annotation={selectedAnnotation} /> : null}
      </div>
      {mode === 'ast' ? (
        <div className="two-col">
          <div>
            <h3>Type overlay</h3>
            <p className="honest-note">
              Types come from the semantic side table. No AST node is mutated, and no unresolved
              binding is accepted as valid.
            </p>
            <p>
              Error annotations: {result.stats.errorCount === 0 ? 'none' : result.stats.errorCount}
            </p>
          </div>
          <div>
            <h3>Binding proof</h3>
            <p className="result-count">{result.bindings.length} declaration/use/assignment bindings</p>
            <ul className="production-list">
              {result.bindings.slice(0, 12).map((binding) => (
                <li key={`${binding.nodeId}-${binding.symbolId}-${binding.kind}`}>
                  <code>{binding.kind}</code> {binding.name} → <code>{binding.symbolId}</code>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function SemanticView({
  mode,
  result,
  onBack,
  onNavigate,
}: {
  mode: SemanticMode;
  result: SemanticResult | null;
  onBack: () => void;
  onNavigate?: (view: ViewId) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedAnnotation = useMemo(() => {
    if (!result) return null;
    return result.annotations.get(selectedId ?? '') ?? firstAnnotation(result);
  }, [result, selectedId]);

  if (!result) {
    return (
      <div className="phase-view">
        <div className="phase-head">
          <div>
            <p className="eyebrow">Semantic · Phase 5</p>
            <h1>{MODE_TITLES[mode]}</h1>
          </div>
          <button type="button" className="button small" onClick={onBack}>
            Back to overview
          </button>
        </div>
        <section className="panel">
          <h2>Semantic analysis has not run</h2>
          <p className="honest-note">
            Press Compile. Lexical and syntax analysis must succeed first; no typed AST, symbols or
            activation frames are invented when an earlier phase fails.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Semantic · Phase 5</p>
          <h1>{MODE_TITLES[mode]}</h1>
        </div>
        <div className="hero-actions">
          <span className={statusClass(result)}>{result.status}</span>
          <button type="button" className="button small" onClick={onBack}>
            Back to overview
          </button>
        </div>
      </div>
      <p className="honest-note">{MODE_INTRO[mode]}</p>

      <section className="panel">
        <div className="semantic-stat-grid">
          <div><span>Typed nodes</span><strong>{result.stats.annotationCount}</strong></div>
          <div><span>Symbols</span><strong>{result.stats.symbolCount}</strong></div>
          <div><span>Scopes</span><strong>{result.stats.scopeCount}</strong></div>
          <div><span>Frames</span><strong>{result.stats.frameCount}</strong></div>
          <div><span>Errors</span><strong>{result.stats.errorCount}</strong></div>
          <div><span>Warnings</span><strong>{result.stats.warningCount}</strong></div>
        </div>
      </section>

      {mode === 'sdd' ? (
        <SddPanel
          result={result}
          selected={selectedId}
          selectedAnnotation={selectedAnnotation}
          onSelect={setSelectedId}
          onNavigate={onNavigate}
        />
      ) : mode === 'annotated-tree' || mode === 'ast' ? (
        <TreePanel
          result={result}
          mode={mode}
          selected={selectedId}
          selectedAnnotation={selectedAnnotation}
          onSelect={setSelectedId}
        />
      ) : mode === 'symbol-table' ? (
        <SymbolPanel result={result} />
      ) : mode === 'type-trace' ? (
        <TypePanel result={result} />
      ) : mode === 'activation' ? (
        <ActivationPanel result={result} />
      ) : (
        <ErrorPanel result={result} onNavigate={onNavigate} />
      )}
    </div>
  );
}

function ScopeBranch({
  scopeId,
  result,
  depth,
  selectedSymbol,
  onSelect,
}: {
  scopeId: string;
  result: SemanticResult;
  depth: number;
  selectedSymbol: string | null;
  onSelect: (symbolId: string) => void;
}) {
  const scope = result.scopes.find((candidate) => candidate.id === scopeId);
  if (!scope) return null;
  const children = result.scopes.filter((candidate) => candidate.parentId === scopeId);
  const symbols = scope.symbols
    .map((id) => result.symbols.find((symbol) => symbol.id === id))
    .filter((symbol): symbol is NonNullable<typeof symbol> => Boolean(symbol));
  return (
    <li>
      <details open={depth < 3}>
        <summary>
          <code>{scope.id}</code> <span className="badge">{scope.kind}</span>
          <span className="tree-meta">{symbols.length} symbol(s)</span>
          {scope.closed ? <span className="tree-meta">closed</span> : null}
        </summary>
        <ul>
          {symbols.map((symbol) => (
            <li key={symbol.id}>
              <button
                type="button"
                className={selectedSymbol === symbol.id ? 'symbol-row selected-row' : 'symbol-row'}
                onClick={() => onSelect(symbol.id)}
              >
                <code>{symbol.name}</code>
                <span>{symbolKindLabel(symbol)}</span>
                <span className="type-pill">{symbol.type}</span>
              </button>
            </li>
          ))}
          {children.map((child) => (
            <ScopeBranch
              key={child.id}
              scopeId={child.id}
              result={result}
              depth={depth + 1}
              selectedSymbol={selectedSymbol}
              onSelect={onSelect}
            />
          ))}
        </ul>
      </details>
    </li>
  );
}

function SymbolPanel({ result }: { result: SemanticResult }) {
  const [filter, setFilter] = useState<'all' | 'global' | 'functions' | 'locals' | 'const'>('all');
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const selected =
    result.symbols.find((symbol) => symbol.id === selectedSymbol) ?? result.symbols[0] ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return result.symbols.filter((symbol) => {
      if (needle && !symbol.name.toLowerCase().includes(needle)) return false;
      if (filter === 'global') return symbol.storageClass === 'global';
      if (filter === 'functions') return symbol.kind === 'function';
      if (filter === 'locals') return symbol.storageClass === 'local' || symbol.storageClass === 'catch';
      if (filter === 'const') return symbol.kind === 'constant';
      return true;
    });
  }, [result.symbols, filter, query]);

  const lookupSteps = result.steps.filter(
    (step) => step.event === 'sem.lookup' || step.event === 'sem.declare',
  );

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Scope tree</h2>
            <p>
              {result.stats.scopeCount} scopes, depth {result.stats.maxScopeDepth}. Closed scopes
              stay in history; a reference resolves by symbol ID, not by name.
            </p>
          </div>
          <label className="field">
            <span className="sr-only">Filter symbols</span>
            <input
              type="search"
              placeholder="Search symbols…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
        </div>
        <div className="scope-layout">
          <ul className="scope-tree">
            <ScopeBranch
              scopeId={result.scopes[0]?.id ?? ''}
              result={result}
              depth={0}
              selectedSymbol={selected?.id ?? null}
              onSelect={setSelectedSymbol}
            />
          </ul>
          <div className="sdd-card">
            <h3>{selected?.name ?? 'No symbols'}</h3>
            {selected ? (
              <>
                <dl className="attribute-list">
                  <div><dt>Symbol</dt><dd><code>{selected.id}</code></dd></div>
                  <div><dt>Kind</dt><dd>{symbolKindLabel(selected)}</dd></div>
                  <div><dt>Type</dt><dd><code>{selected.type}</code></dd></div>
                  <div><dt>Scope</dt><dd><code>{selected.scopeId}</code> at depth {selected.depth}</dd></div>
                  <div><dt>Mutable</dt><dd>{selected.mutable ? 'yes' : 'no'}</dd></div>
                  <div><dt>Declared</dt><dd>{spanText(selected.declSpan)}</dd></div>
                  {selected.paramTypes ? (
                    <div><dt>Parameters</dt><dd><code>{selected.paramTypes.join(', ')}</code></dd></div>
                  ) : null}
                  {selected.returnType ? (
                    <div><dt>Return</dt><dd><code>{selected.returnType}</code></dd></div>
                  ) : null}
                </dl>
                <h4>Uses ({selected.uses.length})</h4>
                <ul className="production-list">
                  {selected.uses.map((use, index) => (
                    <li key={`${use.start}-${index}`}>line {spanText(use)}</li>
                  ))}
                  {selected.uses.length === 0 ? <li>No uses recorded.</li> : null}
                </ul>
              </>
            ) : (
              <p>No user symbols; built-ins live in a separate fixed registry.</p>
            )}
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Symbol entries</h2>
            <p>{filtered.length} of {result.symbols.length} symbols shown.</p>
          </div>
          <label className="field">
            <span className="sr-only">Filter symbol category</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value as typeof filter)}>
              <option value="all">All symbols</option>
              <option value="global">Globals only</option>
              <option value="functions">Functions only</option>
              <option value="locals">Locals and catch bindings</option>
              <option value="const">Constants only</option>
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Name</th>
                <th scope="col">Kind</th>
                <th scope="col">Type</th>
                <th scope="col">Scope</th>
                <th scope="col">Depth</th>
                <th scope="col">Mutable</th>
                <th scope="col">Uses</th>
                <th scope="col">Declared</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((symbol) => (
                <tr
                  key={symbol.id}
                  className={selected?.id === symbol.id ? 'selected-row' : undefined}
                  onClick={() => setSelectedSymbol(symbol.id)}
                >
                  <td><code>{symbol.id}</code></td>
                  <td>{symbol.name}</td>
                  <td>{symbolKindLabel(symbol)}</td>
                  <td><code>{symbol.type}</code></td>
                  <td><code>{symbol.scopeId}</code></td>
                  <td>{symbol.depth}</td>
                  <td>{symbol.mutable ? 'yes' : 'no'}</td>
                  <td>{symbol.uses.length}</td>
                  <td>{spanText(symbol.declSpan)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>Lookup and declaration trace</h2>
        <p className="result-count">{lookupSteps.length} recorded events</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Event</th>
                <th scope="col">Detail</th>
              </tr>
            </thead>
            <tbody>
              {lookupSteps.slice(0, 80).map((step, index) => (
                <tr key={step.id}>
                  <td>{index + 1}</td>
                  <td><code>{step.event}</code></td>
                  <td>{step.title} — {step.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function TypePanel({ result }: { result: SemanticResult }) {
  const [operator, setOperator] = useState('+');
  const annotations = [...result.annotations.values()].sort((a, b) => a.order - b.order);

  return (
    <>
      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Computed operator matrix</h2>
            <p>
              Generated by the same <code>binaryResult</code> and <code>unaryResult</code> rules used
              during analysis. “—” means the combination is rejected.
            </p>
          </div>
          <label className="field">
            <span className="sr-only">Binary operator</span>
            <select value={operator} onChange={(event) => setOperator(event.target.value)}>
              {BINARY_OPS.map((op) => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Left \ Right</th>
                {VALUE_TYPES.map((right) => (
                  <th key={right} scope="col"><code>{right}</code></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VALUE_TYPES.map((left) => (
                <tr key={left}>
                  <td><code>{left}</code></td>
                  {VALUE_TYPES.map((right) => {
                    const type = binaryResult(operator, left, right);
                    return (
                      <td key={right} className={type === 'error' ? 'cell-conflict' : undefined}>
                        {type === 'error' ? '—' : <code>{type}</code>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="two-col">
          <div>
            <h3>Unary</h3>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th scope="col">Operand</th><th scope="col">!x</th><th scope="col">-x</th></tr>
                </thead>
                <tbody>
                  {VALUE_TYPES.map((type) => (
                    <tr key={type}>
                      <td><code>{type}</code></td>
                      {['!', '-'].map((op) => {
                        const resultType = unaryResult(op, type);
                        return (
                          <td key={op} className={resultType === 'error' ? 'cell-conflict' : undefined}>
                            {resultType === 'error' ? '—' : <code>{resultType}</code>}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div>
            <h3>Checked completion facts</h3>
            <ul className="production-list">
              {result.completion.map((completion) => (
                <li key={completion.functionId}>
                  <strong>{completion.name}</strong>: {flowText(completion.facts)}
                  {completion.missingReturn ? ' · missing return' : ''}
                </li>
              ))}
              {result.completion.length === 0 ? <li>No user functions.</li> : null}
            </ul>
            <p className="honest-note">
              Loops are conservative: a <code>while(true)</code> body is not used as a proof that a
              non-void function always returns. A warning is not a type error.
            </p>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <h2>Expression and statement log</h2>
            <p>Every node annotation in evaluation order, including expected/actual types.</p>
          </div>
          <span className="badge">{annotations.length} records</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Node</th>
                <th scope="col">Type</th>
                <th scope="col">Expected</th>
                <th scope="col">Symbol</th>
                <th scope="col">Constant</th>
              </tr>
            </thead>
            <tbody>
              {annotations.slice(0, 400).map((annotation) => (
                <tr key={annotation.nodeId}>
                  <td>{annotation.order}</td>
                  <td><code>{annotation.rule}</code> <small>{annotation.nodeId}</small></td>
                  <td><span className="type-pill">{annotation.type}</span></td>
                  <td>{annotation.expectedType ?? '—'}</td>
                  <td>{annotation.symbolId ? <code>{annotation.symbolId}</code> : '—'}</td>
                  <td>{annotation.constantValue !== undefined ? <code>{String(annotation.constantValue)}</code> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function ActivationPanel({ result }: { result: SemanticResult }) {
  return (
    <>
      <section className="panel">
        <h2>Conceptual activation frames</h2>
        <p>
          Slots are logical symbol IDs, not byte addresses. Offsets, spills and saved registers are a
          later target-analysis result. Functions have no static link because PixelCraft has no nested
          functions.
        </p>
        <div className="frame-grid">
          {result.frames.map((frame) => (
            <article key={frame.id} className="frame-card">
              <div className="panel-head">
                <div>
                  <h3>{frame.name}</h3>
                  <p className="result-count">
                    {frame.kind === 'render' ? 'fresh host frame each tick' : 'fresh frame each call'} · returns <code>{frame.returnType}</code>
                  </p>
                </div>
                <span className="badge">{frame.kind}</span>
              </div>
              <dl className="attribute-list">
                <div><dt>Function ID</dt><dd><code>{frame.functionId}</code></dd></div>
                <div><dt>Dynamic link</dt><dd>{frame.dynamicLink}</dd></div>
                <div><dt>Return location</dt><dd>{frame.returnLocation}</dd></div>
              </dl>
              <div className="two-col">
                <div>
                  <h4>Parameters</h4>
                  <ul className="production-list">
                    {frame.params.map((slot) => (
                      <li key={slot.symbolId}><code>{slot.name}</code>: {slot.type} <small>{slot.symbolId}</small></li>
                    ))}
                    {frame.params.length === 0 ? <li>None</li> : null}
                  </ul>
                </div>
                <div>
                  <h4>Locals</h4>
                  <ul className="production-list">
                    {frame.locals.map((slot) => (
                      <li key={slot.symbolId}><code>{slot.name}</code>: {slot.type} <small>{slot.symbolId}</small></li>
                    ))}
                    {frame.locals.length === 0 ? <li>None</li> : null}
                  </ul>
                </div>
              </div>
              <p className="honest-note">{frame.note}</p>
            </article>
          ))}
        </div>
        {result.frames.length === 0 ? (
          <p className="honest-note">No functions or render block; only the implicit top-level frame exists.</p>
        ) : null}
      </section>

      <section className="panel">
        <h2>Globals (separate storage)</h2>
        {result.activation.globals.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th scope="col">Symbol</th><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Mutable</th></tr>
              </thead>
              <tbody>
                {result.activation.globals.map((slot) => (
                  <tr key={slot.symbolId}>
                    <td><code>{slot.symbolId}</code></td>
                    <td>{slot.name}</td>
                    <td><code>{slot.type}</code></td>
                    <td>{slot.mutable ? 'yes' : 'no'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="honest-note">No globals.</p>
        )}
        <p className="honest-note">{result.activation.note}</p>
      </section>
    </>
  );
}

function ErrorPanel({
  result,
  onNavigate,
}: {
  result: SemanticResult;
  onNavigate?: (view: ViewId) => void;
}) {
  const semanticDiagnostics = result.diagnostics.filter(
    (diagnostic) => diagnostic.phase === 'semantic' || diagnostic.phase === 'type',
  );
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>Semantic and type diagnostics</h2>
          <p>
            {semanticDiagnostics.length} diagnostics; {result.stats.errorCount} error(s),{' '}
            {result.stats.warningCount} warning(s). Blocking errors stop later phases.
          </p>
        </div>
        {onNavigate ? (
          <button type="button" className="button" onClick={() => onNavigate('type-trace')}>
            Open type trace
          </button>
        ) : null}
      </div>
      {semanticDiagnostics.length === 0 ? (
        <p className="honest-note">No semantic or type errors in this run.</p>
      ) : (
        <ul className="diagnostic-list">
          {semanticDiagnostics.map((diagnostic) => (
            <li className="diagnostic" key={diagnostic.id}>
              <div className="diagnostic-head">
                <code>{diagnostic.code}</code>
                <span className={`badge ${diagnostic.severity === 'warning' ? 'warning' : ''}`}>
                  {diagnostic.severity}
                </span>
                {diagnostic.span ? (
                  <span className="tree-meta">
                    line {diagnostic.span.line}, col {diagnostic.span.col}
                  </span>
                ) : null}
              </div>
              <p>{diagnostic.message}</p>
              {diagnostic.hint ? <p className="honest-note">{diagnostic.hint}</p> : null}
              {diagnostic.related ? (
                <ul className="production-list">
                  {diagnostic.related.map((related, index) => (
                    <li key={`${related.span.start}-${index}`}>
                      line {related.span.line}: {related.message}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
