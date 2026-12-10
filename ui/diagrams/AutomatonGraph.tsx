import { useMemo } from 'react';

export type GraphCategory =
  | 'start'
  | 'accepting'
  | 'error'
  | 'operator'
  | 'trivia'
  | 'identifier'
  | 'number'
  | 'string'
  | 'terminal'
  | 'plain';

export interface GraphNode {
  id: string;
  label: string;
  category?: GraphCategory;
  accepting?: boolean;
  title?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  label?: string;
  category?: GraphCategory;
}

export interface AutomatonGraphProps {
  title: string;
  startId: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  emptyMessage?: string;
}

const NODE_W = 92;
const NODE_H = 34;
const X_GAP = 176;
const Y_GAP = 74;

const FILL: Record<GraphCategory, string> = {
  start: '#eff6ff',
  accepting: '#ecfdf3',
  error: '#fef2f2',
  operator: '#f5f3ff',
  trivia: '#f1f5f9',
  identifier: '#ecfeff',
  number: '#fffbeb',
  string: '#f0fdf4',
  terminal: '#eff6ff',
  plain: '#f8fafc',
};

const STROKE: Record<GraphCategory, string> = {
  start: '#1078ff',
  accepting: '#15803d',
  error: '#c02626',
  operator: '#7c3aed',
  trivia: '#94a3b8',
  identifier: '#0891b2',
  number: '#b45309',
  string: '#15803d',
  terminal: '#1d4ed8',
  plain: '#64748b',
};

/**
 * Deterministic layered SVG layout. It is a real projection of the supplied
 * nodes/edges; the accessible alternative is always the table next to it.
 */
export function AutomatonGraph({
  title,
  startId,
  nodes,
  edges,
  emptyMessage = 'No automaton to display.',
}: AutomatonGraphProps) {
  const layout = useMemo(() => {
    const ids = new Set(nodes.map((node) => node.id));
    const forward = new Map<string, string[]>();
    for (const edge of edges) {
      if (!ids.has(edge.from) || !ids.has(edge.to)) continue;
      const list = forward.get(edge.from) ?? [];
      if (!list.includes(edge.to)) list.push(edge.to);
      forward.set(edge.from, list);
    }

    const depth = new Map<string, number>();
    if (ids.has(startId)) depth.set(startId, 0);
    const queue = [...depth.keys()];
    while (queue.length > 0) {
      const id = queue.shift() as string;
      const current = depth.get(id) ?? 0;
      for (const next of forward.get(id) ?? []) {
        if (depth.has(next)) continue;
        depth.set(next, current + 1);
        queue.push(next);
      }
    }
    let maxDepth = 0;
    for (const value of depth.values()) maxDepth = Math.max(maxDepth, value);
    for (const node of nodes) {
      if (!depth.has(node.id)) {
        maxDepth += 1;
        depth.set(node.id, maxDepth);
      }
    }

    const columns = new Map<number, GraphNode[]>();
    for (const node of nodes) {
      const d = depth.get(node.id) ?? 0;
      const column = columns.get(d) ?? [];
      column.push(node);
      columns.set(d, column);
    }

    const width = 90 + (maxDepth + 1) * X_GAP;
    let maxRows = 1;
    for (const column of columns.values()) maxRows = Math.max(maxRows, column.length);
    const height = Math.max(220, 70 + maxRows * Y_GAP);

    const positions = new Map<string, { x: number; y: number }>();
    for (const [d, column] of columns) {
      const offset = (maxRows - column.length) / 2;
      column.forEach((node, index) => {
        positions.set(node.id, {
          x: 90 + d * X_GAP,
          y: 60 + (index + offset) * Y_GAP,
        });
      });
    }
    return { width, height, positions, maxDepth };
  }, [edges, nodes, startId]);

  if (nodes.length === 0) {
    return <p className="honest-note">{emptyMessage}</p>;
  }

  return (
    <figure className="graph-figure">
      <figcaption>{title}</figcaption>
      <div className="graph-scroll" tabIndex={0} role="region" aria-label={`${title} diagram, scrollable`}>
        <svg
          className="automaton-graph"
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={layout.width}
          height={layout.height}
          role="img"
          aria-label={`${title}. ${nodes.length} states, ${edges.length} transitions. A transition table follows.`}
        >
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
            </marker>
            <marker id="arrow-start" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#1078ff" />
            </marker>
          </defs>
          {edges.map((edge, index) => {
            const from = layout.positions.get(edge.from);
            const to = layout.positions.get(edge.to);
            if (!from || !to) return null;
            const isStartEdge = edge.from === startId && edge.category === 'start';
            const marker = isStartEdge ? 'arrow-start' : 'arrow';
            const stroke = isStartEdge ? '#1078ff' : edge.category === 'error' ? '#c02626' : '#94a3b8';
            if (edge.from === edge.to) {
              const loop = `M ${from.x - 10} ${from.y - NODE_H / 2} C ${from.x - 34} ${from.y - NODE_H - 24}, ${from.x + 34} ${from.y - NODE_H - 24}, ${from.x + 10} ${from.y - NODE_H / 2}`;
              return (
                <g key={`${edge.from}-${edge.to}-${index}`}>
                  <path d={loop} fill="none" stroke={stroke} strokeWidth={1.2} markerEnd={`url(#${marker})`} opacity={0.8} />
                  {edge.label ? (
                    <text x={from.x} y={from.y - NODE_H - 8} className="graph-edge-label" textAnchor="middle">
                      {edge.label}
                    </text>
                  ) : null}
                </g>
              );
            }
            const sx = from.x + NODE_W / 2;
            const sy = from.y;
            const tx = to.x - NODE_W / 2;
            const ty = to.y;
            const curve = tx > sx ? 30 : 0;
            const d =
              tx > sx
                ? `M ${sx} ${sy} C ${sx + curve} ${sy}, ${tx - curve} ${ty}, ${tx} ${ty}`
                : `M ${sx} ${sy} C ${sx + 56} ${sy - 46}, ${tx - 56} ${ty + 46}, ${tx} ${ty}`;
            const mx = (sx + tx) / 2;
            const my = (sy + ty) / 2 - (tx > sx ? 4 : 30);
            return (
              <g key={`${edge.from}-${edge.to}-${index}`}>
                <path d={d} fill="none" stroke={stroke} strokeWidth={1.2} markerEnd={`url(#${marker})`} opacity={0.85} />
                {edge.label ? (
                  <text x={mx} y={my} className="graph-edge-label" textAnchor="middle">
                    {edge.label}
                  </text>
                ) : null}
              </g>
            );
          })}
          {nodes.map((node) => {
            const position = layout.positions.get(node.id);
            if (!position) return null;
            const category = node.category ?? 'plain';
            return (
              <g key={node.id} transform={`translate(${position.x}, ${position.y})`}>
                <title>{node.title ?? node.label}</title>
                {node.accepting ? (
                  <rect
                    x={-NODE_W / 2 + 3}
                    y={-NODE_H / 2 + 3}
                    width={NODE_W - 6}
                    height={NODE_H - 6}
                    rx={9}
                    fill="none"
                    stroke={STROKE[category]}
                    strokeWidth={1}
                    opacity={0.7}
                  />
                ) : null}
                <rect
                  x={-NODE_W / 2}
                  y={-NODE_H / 2}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  fill={FILL[category]}
                  stroke={STROKE[category]}
                  strokeWidth={node.id === startId ? 2 : 1.2}
                />
                <text className="graph-node-label" textAnchor="middle" dy="4">
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <details className="graph-a11y">
        <summary>Accessible transition list</summary>
        <ul>
          {edges.map((edge, index) => (
            <li key={`${edge.from}-${edge.to}-${index}`}>
              <code>{edge.from}</code> → <code>{edge.to}</code>
              {edge.label ? ` on ${edge.label}` : ''}
            </li>
          ))}
        </ul>
      </details>
    </figure>
  );
}
