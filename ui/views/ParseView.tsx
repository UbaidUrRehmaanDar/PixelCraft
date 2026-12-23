import { useMemo, useState } from 'react';
import type { ParseResult, CstNode } from '../../core/parsers/cst.ts';
import { FlowGraph, type FlowGraphEdge, type FlowGraphNode } from '../diagrams/FlowGraph.tsx';

export type ParseMode = 'rd-trace' | 'parse-tree' | 'syntax-errors';

export interface ParseViewProps {
  mode: ParseMode;
  result: ParseResult | null;
  onBack: () => void;
}

interface TreeChild {
  label: string;
  children: TreeChild[];
  meta?: string;
}

const IGNORED_KEYS = new Set(['id', 'span', 'kind']);

function astToTree(value: unknown, label = 'root'): TreeChild | null {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) {
    return {
      label,
      children: value
        .map((item, index) => astToTree(item, `[${index}]`))
        .filter((child): child is TreeChild => child !== null),
    };
  }
  if (typeof value !== 'object') {
    return { label, meta: JSON.stringify(value), children: [] };
  }
  const record = value as Record<string, unknown>;
  if (typeof record.kind === 'string' && typeof record.id === 'string') {
    const span = record.span as { line?: number; col?: number } | undefined;
    const children: TreeChild[] = [];
    for (const [key, child] of Object.entries(record)) {
      if (IGNORED_KEYS.has(key)) continue;
      const node = astToTree(child, key);
      if (node) children.push(node);
    }
    return {
      label: record.kind,
      meta: span ? `line ${span.line}:${span.col}` : undefined,
      children,
    };
  }
  const children: TreeChild[] = [];
  for (const [key, child] of Object.entries(record)) {
    if (IGNORED_KEYS.has(key)) continue;
    const node = astToTree(child, key);
    if (node) children.push(node);
  }
  return { label, children };
}

function cstToTree(node: CstNode): TreeChild {
  const children: TreeChild[] = node.children.map((child) =>
    child.kind === 'token'
      ? {
          label: `${child.tokenKind} ${JSON.stringify(child.lexeme)}`,
          meta: `line ${child.span.line}:${child.span.col}`,
          children: [],
        }
      : cstToTree(child),
  );
  return {
    label: node.rule,
    meta: `line ${node.span.line}:${node.span.col}`,
    children,
  };
}

interface TreeGraph {
  nodes: FlowGraphNode[];
  edges: FlowGraphEdge[];
  truncated: boolean;
}

function treeToGraph(root: TreeChild, limit = 240): TreeGraph {
  const nodes: FlowGraphNode[] = [];
  const edges: FlowGraphEdge[] = [];
  let truncated = false;
  let nextId = 1;
  const queue: Array<{ node: TreeChild; id: string; depth: number }> = [
    { node: root, id: 'n0', depth: 0 },
  ];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const { node, id, depth } = current;
    const label = node.label.length > 30 ? `${node.label.slice(0, 28)}…` : node.label;
    nodes.push({
      id,
      label,
      category: depth === 0 ? 'start' : node.children.length === 0 ? 'terminal' : 'plain',
      title: node.meta ? `${node.label} · ${node.meta}` : node.label,
      shape: 'rect',
    });
    for (const child of node.children) {
      if (nextId > limit) {
        truncated = true;
        break;
      }
      const childId = `n${nextId}`;
      nextId += 1;
      edges.push({ id: `${id}->${childId}`, from: id, to: childId });
      queue.push({ node: child, id: childId, depth: depth + 1 });
    }
  }
  return { nodes, edges, truncated };
}

function TreeNode({ node, depth = 0 }: { node: TreeChild; depth?: number }) {
  if (node.children.length === 0) {
    return (
      <li className="tree-leaf" style={{ paddingLeft: depth * 14 }}>
        <span className="tree-label">{node.label}</span>
        {node.meta ? <span className="tree-meta">{node.meta}</span> : null}
      </li>
    );
  }
  return (
    <li>
      <details open={depth < 3} style={{ marginLeft: depth > 0 ? 14 : 0 }}>
        <summary>
          <span className="tree-label">{node.label}</span>
          {node.meta ? <span className="tree-meta">{node.meta}</span> : null}
        </summary>
        <ul>
          {node.children.map((child, index) => (
            <TreeNode key={`${child.label}-${index}`} node={child} depth={0} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export function ParseView({ mode, result, onBack }: ParseViewProps) {
  const [treeKind, setTreeKind] = useState<'ast' | 'cst'>('ast');
  const [stepQuery, setStepQuery] = useState('');

  const steps = useMemo(() => {
    if (!result) return [];
    const needle = stepQuery.trim().toLowerCase();
    return result.steps.filter((step) => {
      if (!needle) return true;
      return (
        step.title.toLowerCase().includes(needle) ||
        step.detail.toLowerCase().includes(needle) ||
        step.event.toLowerCase().includes(needle)
      );
    });
  }, [result, stepQuery]);

  const tree = useMemo(() => {
    if (!result) return null;
    if (treeKind === 'ast') return astToTree(result.ast, 'Program');
    return cstToTree(result.cst);
  }, [result, treeKind]);

  const treeGraph = useMemo(() => (tree ? treeToGraph(tree) : null), [tree]);

  const title =
    mode === 'rd-trace'
      ? 'Recursive-descent trace'
      : mode === 'parse-tree'
        ? 'CST / AST'
        : 'Syntax errors';

  return (
    <div className="phase-view">
      <div className="phase-head">
        <div>
          <p className="eyebrow">Syntax · Phase 3</p>
          <h1>{title}</h1>
        </div>
        <button type="button" className="button small" onClick={onBack}>
          Back to overview
        </button>
      </div>

      {!result ? (
        <section className="panel">
          <h2>No parse yet</h2>
          <p className="honest-note">
            Press Compile. The lexer runs first; the parser runs only if lexical analysis has no
            errors. No parse tree is invented.
          </p>
        </section>
      ) : (
        <>
          <section className="panel">
            <h2>Current parse</h2>
            <dl className="status-grid">
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={result.status === 'ok' ? 'badge ok' : 'badge warning'}>
                    {result.status}
                  </span>
                </dd>
              </div>
              <div>
                <dt>Tokens consumed</dt>
                <dd>
                  {result.tokensConsumed} / {result.tokenCount}
                </dd>
              </div>
              <div>
                <dt>AST nodes</dt>
                <dd>{result.astNodeCount}</dd>
              </div>
              <div>
                <dt>CST nodes</dt>
                <dd>{result.cstNodeCount}</dd>
              </div>
              <div>
                <dt>Diagnostics</dt>
                <dd>{result.diagnostics.length}</dd>
              </div>
              <div>
                <dt>Trace</dt>
                <dd>
                  {result.steps.length} steps{result.traceTruncated ? ' (truncated)' : ''}
                </dd>
              </div>
            </dl>
            <p className="result-count">
              Every nontrivia token incl EOF appears exactly once in the CST; the parse result
              reports the actual consumption count.
            </p>
          </section>

          {mode === 'syntax-errors' ? (
            <section className="panel">
              <h2>Syntax diagnostics</h2>
              {result.diagnostics.length === 0 ? (
                <p className="honest-note">No syntax errors in the current source.</p>
              ) : (
                <ul className="diagnostic-list">
                  {result.diagnostics.map((diagnostic) => (
                    <li key={diagnostic.id} className="diagnostic">
                      <div className="diagnostic-head">
                        <code>{diagnostic.code}</code>
                        <span>
                          {diagnostic.span?.line ?? 1}:{diagnostic.span?.col ?? 1}
                        </span>
                      </div>
                      <p>{diagnostic.message}</p>
                      {diagnostic.hint ? <p className="hint">{diagnostic.hint}</p> : null}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {mode === 'rd-trace' ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Recorded parser calls</h2>
                  <p>
                    Real enter/consume/return/error/recover events from the parser. The trace is
                    capped; truncation is labelled.
                  </p>
                </div>
                <label className="field">
                  <span className="sr-only">Filter trace</span>
                  <input
                    type="search"
                    placeholder="Filter event, title or detail…"
                    value={stepQuery}
                    onChange={(event) => setStepQuery(event.target.value)}
                  />
                </label>
              </div>
              <ol className="step-list">
                {steps.slice(0, 2000).map((step, index) => (
                  <li key={step.id}>
                    <span className="step-index">{index + 1}</span>
                    <code className="step-event">{step.event}</code>
                    <span className="step-title">{step.title}</span>
                    <span className="step-detail">{step.detail}</span>
                  </li>
                ))}
              </ol>
              {steps.length > 2000 ? (
                <p className="result-count">Showing first 2000 of {steps.length} matching steps.</p>
              ) : null}
            </section>
          ) : null}

          {mode === 'parse-tree' ? (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>CST and AST are separate</h2>
                  <p>
                    The CST keeps punctuation, keywords and rule nodes. The AST keeps semantic
                    structure only. Spans are 1-based line:col.
                  </p>
                </div>
                <div className="segmented" role="group" aria-label="Tree kind">
                  <button
                    type="button"
                    className={treeKind === 'ast' ? 'segment active' : 'segment'}
                    onClick={() => setTreeKind('ast')}
                  >
                    AST
                  </button>
                  <button
                    type="button"
                    className={treeKind === 'cst' ? 'segment active' : 'segment'}
                    onClick={() => setTreeKind('cst')}
                  >
                    CST
                  </button>
                </div>
              </div>
              {tree ? (
                <ul className="tree-root">
                  <TreeNode node={tree} />
                </ul>
              ) : null}
              {treeGraph ? (
                <>
                  <h3>Tree diagram</h3>
                  <FlowGraph
                    title={`${treeKind.toUpperCase()} diagram · ${treeGraph.nodes.length} node(s), ${treeGraph.edges.length} edge(s)`}
                    startId="n0"
                    nodes={treeGraph.nodes}
                    edges={treeGraph.edges}
                    direction="DOWN"
                    height={460}
                    emptyMessage="No tree nodes to draw."
                  />
                  {treeGraph.truncated ? (
                    <p className="honest-note">
                      Diagram capped at {treeGraph.nodes.length} nodes; the tree list above is
                      complete.
                    </p>
                  ) : null}
                </>
              ) : null}
              <details className="graph-a11y">
                <summary>Export raw {treeKind.toUpperCase()} fact</summary>
                <pre className="code-block">
                  <code>
                    {JSON.stringify(
                      treeKind === 'ast'
                        ? { kind: result.ast.kind, items: result.ast.items.length }
                        : { rule: result.cst.rule, cstNodes: result.cstNodeCount },
                      null,
                      2,
                    )}
                  </code>
                </pre>
              </details>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
