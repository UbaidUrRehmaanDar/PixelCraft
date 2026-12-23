/** The subset of the ELK API this module calls. */
interface ElkInstance {
  layout(graph: object): Promise<{
    children?: Array<{ id: string; x?: number; y?: number }>;
  }>;
}

let elkInstance: Promise<ElkInstance> | null = null;

/**
 * ELK is loaded on demand so the initial Studio bundle stays small and graph
 * pages remain fully offline (the chunk is emitted into the local build).
 */
function getElk(): Promise<ElkInstance> {
  if (!elkInstance) {
    elkInstance = import('elkjs/lib/elk.bundled.js').then((module) => {
      const loaded = module as unknown as {
        default?: new () => ElkInstance;
        ELK?: new () => ElkInstance;
      };
      const Constructor = loaded.default ?? loaded.ELK;
      if (!Constructor) throw new Error('ELK constructor is unavailable');
      return new Constructor();
    });
  }
  return elkInstance;
}

export type LayoutDirection = 'RIGHT' | 'DOWN';

export interface LayoutNode {
  id: string;
  width: number;
  height: number;
}

export interface LayoutEdge {
  id?: string;
  from: string;
  to: string;
}

export interface LayoutPosition {
  x: number;
  y: number;
}

const H_GAP = 220;
const V_GAP = 108;
const DOWN_H_GAP = 200;
const DOWN_V_GAP = 120;

/**
 * Deterministic layered fallback used before ELK finishes, when ELK fails, and
 * in environments without a browser layout engine.
 */
export function layeredLayout(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  direction: LayoutDirection,
): Map<string, LayoutPosition> {
  const positions = new Map<string, LayoutPosition>();
  if (nodes.length === 0) return positions;

  const ids = new Set(nodes.map((node) => node.id));
  const forward = new Map<string, string[]>();
  const incoming = new Map<string, number>();
  for (const node of nodes) incoming.set(node.id, 0);
  for (const edge of edges) {
    if (!ids.has(edge.from) || !ids.has(edge.to) || edge.from === edge.to) continue;
    const list = forward.get(edge.from) ?? [];
    if (!list.includes(edge.to)) list.push(edge.to);
    forward.set(edge.from, list);
    incoming.set(edge.to, (incoming.get(edge.to) ?? 0) + 1);
  }

  const depth = new Map<string, number>();
  const queue: string[] = [];
  for (const node of nodes) {
    if ((incoming.get(node.id) ?? 0) === 0) {
      depth.set(node.id, 0);
      queue.push(node.id);
    }
  }
  if (queue.length === 0) {
    depth.set(nodes[0].id, 0);
    queue.push(nodes[0].id);
  }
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

  const columns = new Map<number, string[]>();
  for (const node of nodes) {
    const d = depth.get(node.id) ?? 0;
    const column = columns.get(d) ?? [];
    column.push(node.id);
    columns.set(d, column);
  }

  for (const [d, column] of columns) {
    column.forEach((id, index) => {
      if (direction === 'DOWN') {
        positions.set(id, { x: index * DOWN_H_GAP + (Math.max(...[...columns.values()].map((c) => c.length)) - column.length) * DOWN_H_GAP * 0.5, y: d * DOWN_V_GAP });
      } else {
        const rows = Math.max(...[...columns.values()].map((c) => c.length));
        positions.set(id, { x: d * H_GAP, y: (index + (rows - column.length) / 2) * V_GAP });
      }
    });
  }
  return positions;
}

/**
 * Automatic directional layout with ELK.js. Returns only positions; callers keep
 * the compiler-derived node and edge data untouched. Throws on ELK failure so
 * callers can retain the deterministic fallback.
 */
export async function elkLayout(
  nodes: readonly LayoutNode[],
  edges: readonly LayoutEdge[],
  direction: LayoutDirection,
): Promise<Map<string, LayoutPosition>> {
  const positions = new Map<string, LayoutPosition>();
  if (nodes.length === 0) return positions;
  if (nodes.length > 80 || edges.length > 220) {
    throw new Error('graph exceeds the interactive ELK layout budget');
  }

  const elk = await getElk();
  const graph = {
    id: 'root',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': direction,
      'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
      'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
      'elk.spacing.nodeNode': '44',
      'elk.layered.spacing.nodeNodeBetweenLayers': '72',
      'elk.spacing.edgeNode': '18',
      'elk.spacing.edgeEdge': '14',
      'elk.edgeRouting': 'SPLINES',
      'elk.randomSeed': '1',
      // Wrapping keeps large automata close to a screen-friendly aspect ratio
      // instead of one very tall column.
      ...(nodes.length >= 12
        ? {
            'elk.aspectRatio': '1.6',
            'elk.layered.wrapping.strategy': 'MULTI_EDGE',
            'elk.layered.wrapping.additionalEdgeSpacing': '12',
          }
        : {}),
    },
    children: nodes.map((node) => ({ id: node.id, width: node.width, height: node.height })),
    edges: edges.map((edge, index) => ({
      id: `e${index}`,
      sources: [edge.from],
      targets: [edge.to],
    })),
  };

  const result = await elk.layout(graph);
  for (const child of result.children ?? []) {
    if (typeof child.x === 'number' && typeof child.y === 'number') {
      positions.set(child.id, { x: child.x, y: child.y });
    }
  }
  if (positions.size === 0) throw new Error('ELK produced no positions');
  return positions;
}
