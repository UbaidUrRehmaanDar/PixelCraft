import { useEffect, useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { GraphCategory, GraphEdge, GraphNode } from './AutomatonGraph.tsx';
import {
  elkLayout,
  layeredLayout,
  type LayoutDirection,
  type LayoutPosition,
} from './elkLayout.ts';
import './flow.css';

export interface FlowGraphNode extends GraphNode {
  /** `circle` is used for finite automata; `rect` for blocks, trees and DAGs. */
  shape?: 'rect' | 'circle';
}

export interface FlowGraphEdge extends GraphEdge {
  id?: string;
}

export interface FlowGraphProps {
  title: string;
  startId: string;
  nodes: readonly FlowGraphNode[];
  edges: readonly FlowGraphEdge[];
  emptyMessage?: string;
  direction?: LayoutDirection;
  height?: number;
  activeNodeIds?: readonly string[];
  activeEdgeKey?: string | null;
  onNodeSelect?: (node: FlowGraphNode | null) => void;
  onEdgeSelect?: (edge: FlowGraphEdge | null) => void;
}

const CATEGORY_COLOR: Record<GraphCategory, string> = {
  start: 'var(--graph-edge-active)',
  accepting: 'var(--graph-edge-accepting)',
  error: 'var(--graph-edge-error)',
  operator: 'var(--graph-edge-operator)',
  trivia: 'var(--graph-edge)',
  identifier: 'var(--graph-edge)',
  number: 'var(--graph-edge)',
  string: 'var(--graph-edge-accepting)',
  terminal: 'var(--graph-edge)',
  plain: 'var(--graph-edge)',
};

/** Stable identity for an edge in the graph, used for selection and highlighting. */
export function flowEdgeKey(
  edge: { from: string; to: string; label?: string },
  index: number,
): string {
  return `${edge.from}->${edge.to}:${index}`;
}

/** React Flow and ELK need a browser layout engine; jsdom tests use the fallback. */
export function supportsInteractiveFlow(): boolean {
  return (
    typeof window !== 'undefined' &&
    'ResizeObserver' in window &&
    'DOMMatrixReadOnly' in window
  );
}

function nodeSize(node: FlowGraphNode): { width: number; height: number } {
  if (node.shape === 'circle') return { width: 84, height: 84 };
  const width = Math.min(240, Math.max(116, 58 + node.label.length * 7.2));
  return { width, height: 48 };
}

interface FlowNodeData extends Record<string, unknown> {
  label: string;
  nodeId: string;
  category: GraphCategory;
  accepting: boolean;
  isStart: boolean;
  active: boolean;
  title?: string;
  shape: 'rect' | 'circle';
  direction: LayoutDirection;
}

type FlowRfNode = Node<FlowNodeData, 'compilerNode'>;

function CompilerNode({ data }: NodeProps<FlowRfNode>) {
  const shape = data.shape;
  const className = [
    'flow-node',
    shape === 'circle' ? 'is-circle' : 'is-rect',
    `flow-node-${data.category}`,
    data.isStart ? 'is-start' : '',
    data.accepting ? 'is-accepting' : '',
    data.active ? 'is-active' : '',
    data.direction === 'DOWN' ? 'is-down' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const source = data.direction === 'DOWN' ? Position.Bottom : Position.Right;
  const target = data.direction === 'DOWN' ? Position.Top : Position.Left;
  return (
    <div className={className} title={data.title} data-node-id={data.nodeId}>
      {data.isStart ? <span className="flow-start-arrow" aria-hidden="true" /> : null}
      {data.accepting && shape === 'circle' ? (
        <span className="flow-double-ring" aria-hidden="true" />
      ) : null}
      <Handle type="target" position={target} id="t" className="flow-handle" />
      <span className="flow-node-label">{data.label}</span>
      <Handle type="source" position={source} id="s" className="flow-handle" />
    </div>
  );
}

const NODE_TYPES = { compilerNode: CompilerNode };

function toRfNodes(
  nodes: readonly FlowGraphNode[],
  positions: ReadonlyMap<string, LayoutPosition>,
  startId: string,
  active: ReadonlySet<string>,
  selectedId: string | null,
  direction: LayoutDirection,
): FlowRfNode[] {
  return nodes.map((node) => {
    const size = nodeSize(node);
    const position = positions.get(node.id) ?? { x: 0, y: 0 };
    return {
      id: node.id,
      type: 'compilerNode',
      position: { x: position.x, y: position.y },
      width: size.width,
      height: size.height,
      draggable: false,
      selectable: true,
      className: [
        active.has(node.id) ? 'is-active' : '',
        selectedId === node.id ? 'is-selected' : '',
      ]
        .filter(Boolean)
        .join(' ') || undefined,
      data: {
        label: node.label,
        nodeId: node.id,
        category: node.category ?? 'plain',
        accepting: node.accepting ?? false,
        isStart: node.id === startId,
        active: active.has(node.id),
        title: node.title,
        shape: node.shape ?? 'rect',
        direction,
      },
    };
  });
}

function toRfEdges(
  edges: readonly FlowGraphEdge[],
  activeEdgeKey: string | null,
  selectedEdgeId: string | null,
): Edge[] {
  return edges.map((edge, index) => {
    const key = edge.id ?? flowEdgeKey(edge, index);
    const category = edge.category ?? 'plain';
    const active = activeEdgeKey === key;
    const selected = selectedEdgeId === key;
    const color = active
      ? 'var(--graph-edge-active)'
      : category === 'error'
        ? 'var(--graph-edge-error)'
        : category === 'operator'
          ? 'var(--graph-edge-operator)'
          : category === 'accepting'
            ? 'var(--graph-edge-accepting)'
            : 'var(--graph-edge)';
    return {
      id: key,
      source: edge.from,
      target: edge.to,
      sourceHandle: 's',
      targetHandle: 't',
      type: 'default',
      label: edge.label,
      animated: active,
      className: [
        'flow-edge',
        `flow-edge-${category}`,
        active ? 'is-active' : '',
        selected ? 'is-selected' : '',
      ]
        .filter(Boolean)
        .join(' '),
      markerEnd: { type: MarkerType.ArrowClosed, width: 16, height: 16, color },
      labelStyle: {
        fill: active ? 'var(--accent-strong)' : 'var(--text-2)',
        fontSize: 10,
        fontWeight: active ? 700 : 500,
      },
      labelBgStyle: {
        fill: active ? 'var(--graph-label-active-bg)' : 'var(--graph-label-bg)',
        fillOpacity: 0.92,
      },
      labelBgPadding: [4, 2] as [number, number],
      labelBgBorderRadius: 3,
      style: { stroke: color, strokeWidth: active ? 2.4 : 1.3, opacity: active ? 1 : 0.9 },
      pathOptions: { curvature: 0.22 + (index % 4) * 0.12 },
      interactionWidth: 10,
      zIndex: active ? 10 : 0,
    };
  });
}

function GraphInspector({
  selectedNode,
  selectedEdge,
  edges,
}: {
  selectedNode: FlowGraphNode | null;
  selectedEdge: FlowGraphEdge | null;
  edges: readonly FlowGraphEdge[];
}) {
  if (!selectedNode && !selectedEdge) {
    return (
      <div className="flow-inspector" data-testid="flow-inspector">
        <h3>Inspector</h3>
        <p className="honest-note">Select a node or transition to inspect its details.</p>
      </div>
    );
  }
  if (selectedEdge) {
    return (
      <div className="flow-inspector" data-testid="flow-inspector">
        <h3>Transition</h3>
        <dl className="flow-facts">
          <div><dt>From</dt><dd><code>{selectedEdge.from}</code></dd></div>
          <div><dt>To</dt><dd><code>{selectedEdge.to}</code></dd></div>
          <div><dt>Label</dt><dd>{selectedEdge.label ?? '—'}</dd></div>
          <div><dt>Category</dt><dd>{selectedEdge.category ?? 'plain'}</dd></div>
        </dl>
      </div>
    );
  }
  if (!selectedNode) return null;
  const outgoing = edges.filter((edge) => edge.from === selectedNode.id);
  const incoming = edges.filter((edge) => edge.to === selectedNode.id);
  return (
    <div className="flow-inspector" data-testid="flow-inspector">
      <h3>State {selectedNode.label}</h3>
      <dl className="flow-facts">
        <div><dt>ID</dt><dd><code>{selectedNode.id}</code></dd></div>
        <div><dt>Category</dt><dd>{selectedNode.category ?? 'plain'}</dd></div>
        <div><dt>Accepting</dt><dd>{selectedNode.accepting ? 'yes' : 'no'}</dd></div>
        <div><dt>Incoming</dt><dd>{incoming.length}</dd></div>
        <div><dt>Outgoing</dt><dd>{outgoing.length}</dd></div>
      </dl>
      {selectedNode.title ? <p className="flow-description">{selectedNode.title}</p> : null}
      {outgoing.length > 0 ? (
        <>
          <h4>Outgoing transitions</h4>
          <ul className="flow-transition-list">
            {outgoing.map((edge, index) => (
              <li key={`out-${index}`}>
                {edge.label ?? '—'} → <code>{edge.to}</code>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {incoming.length > 0 ? (
        <>
          <h4>Incoming transitions</h4>
          <ul className="flow-transition-list">
            {incoming.map((edge, index) => (
              <li key={`in-${index}`}>
                <code>{edge.from}</code> → {edge.label ?? '—'}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

function AccessibleEdgeList({ edges }: { edges: readonly FlowGraphEdge[] }) {
  return (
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
  );
}

function FlowGraphFallback(props: FlowGraphProps) {
  const {
    title,
    nodes,
    edges,
    emptyMessage = 'No graph to display.',
    startId,
  } = props;
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  if (nodes.length === 0) {
    return <p className="honest-note">{emptyMessage}</p>;
  }
  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedEdge =
    edges.find((edge, index) => (edge.id ?? flowEdgeKey(edge, index)) === selectedEdgeId) ?? null;
  return (
    <figure className="graph-figure flow-graph">
      <figcaption>{title}</figcaption>
      <div className="flow-fallback">
        <div className="flow-fallback-group">
          <h3>Nodes</h3>
          <div className="chip-row">
            {nodes.map((node) => (
              <button
                key={node.id}
                type="button"
                className={`chip flow-chip${node.id === selectedNodeId ? ' selected' : ''}`}
                onClick={() => {
                  setSelectedEdgeId(null);
                  setSelectedNodeId(node.id);
                  props.onNodeSelect?.(node);
                }}
              >
                {node.id === startId ? '▶ ' : ''}
                {node.label}
                {node.accepting ? ' ◎' : ''}
              </button>
            ))}
          </div>
        </div>
        <div className="flow-fallback-group">
          <h3>Transitions</h3>
          <div className="chip-row">
            {edges.map((edge, index) => {
              const key = edge.id ?? flowEdgeKey(edge, index);
              return (
                <button
                  key={key}
                  type="button"
                  className={`chip flow-chip${key === selectedEdgeId ? ' selected' : ''}`}
                  onClick={() => {
                    setSelectedNodeId(null);
                    setSelectedEdgeId(key);
                    props.onEdgeSelect?.(edge);
                  }}
                >
                  {edge.from} → {edge.to}
                  {edge.label ? ` · ${edge.label}` : ''}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <GraphInspector
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        edges={edges}
      />
      <AccessibleEdgeList edges={edges} />
    </figure>
  );
}

function FlowGraphCanvas(props: FlowGraphProps) {
  const {
    title,
    startId,
    nodes,
    edges,
    emptyMessage = 'No graph to display.',
    direction = 'RIGHT',
    height = 420,
    activeNodeIds = [],
    activeEdgeKey = null,
  } = props;
  const [positions, setPositions] = useState<Map<string, LayoutPosition>>(() =>
    layeredLayout(
      nodes.map((node) => ({ id: node.id, ...nodeSize(node) })),
      edges,
      direction,
    ),
  );
  const [layingOut, setLayingOut] = useState(false);
  const [rfNodes, setRfNodes] = useState<FlowRfNode[]>([]);
  const [rfEdges, setRfEdges] = useState<Edge[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const { fitView } = useReactFlow();

  const nodesKey = useMemo(
    () =>
      nodes
        .map((node) => `${node.id}:${node.label}:${node.category ?? ''}:${node.shape ?? ''}`)
        .join('|'),
    [nodes],
  );
  const edgesKey = useMemo(
    () =>
      edges
        .map((edge, index) => `${edge.from}>${edge.to}:${edge.label ?? ''}:${edge.category ?? ''}:${index}`)
        .join('|'),
    [edges],
  );
  const activeNodesKey = activeNodeIds.join('|');

  useEffect(() => {
    const inputNodes = nodes.map((node) => ({ id: node.id, ...nodeSize(node) }));
    setPositions(layeredLayout(inputNodes, edges, direction));
    if (inputNodes.length === 0) return undefined;
    // Large automata and deep trees use the deterministic layered layout
    // immediately; ELK is reserved for graphs where it stays interactive.
    if (inputNodes.length > 80 || edges.length > 220) return undefined;
    let cancelled = false;
    let settled = false;
    setLayingOut(true);
    const timeout = window.setTimeout(() => {
      if (cancelled || settled) return;
      settled = true;
      setLayingOut(false);
    }, 4000);
    elkLayout(inputNodes, edges, direction)
      .then((next) => {
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeout);
        if (next.size > 0) setPositions(next);
        setLayingOut(false);
      })
      .catch(() => {
        if (cancelled || settled) return;
        settled = true;
        window.clearTimeout(timeout);
        setLayingOut(false);
      });
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [nodesKey, edgesKey, direction]);

  useEffect(() => {
    const active = new Set(activeNodeIds);
    setRfNodes(toRfNodes(nodes, positions, startId, active, selectedNodeId, direction));
  }, [nodesKey, positions, startId, activeNodesKey, selectedNodeId, direction]);

  useEffect(() => {
    setRfEdges(toRfEdges(edges, activeEdgeKey, selectedEdgeId));
  }, [edgesKey, activeEdgeKey, selectedEdgeId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fitView({ padding: 0.16, duration: 220 });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [fitView, nodesKey, edgesKey, positions]);

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedEdge =
    edges.find((edge, index) => (edge.id ?? flowEdgeKey(edge, index)) === selectedEdgeId) ?? null;

  if (nodes.length === 0) {
    return <p className="honest-note">{emptyMessage}</p>;
  }

  return (
    <figure className="graph-figure flow-graph">
      <figcaption>
        {title}
        {layingOut ? (
          <span className="badge warning flow-layout-badge" data-testid="flow-layout-busy">
            Laying out…
          </span>
        ) : null}
      </figcaption>
      <div className="flow-graph-canvas" style={{ height }}>
        <ReactFlow<FlowRfNode, Edge>
          nodes={rfNodes}
          edges={rfEdges}
          nodeTypes={NODE_TYPES}
          onNodeClick={(_event, node) => {
            setSelectedNodeId(node.id);
            setSelectedEdgeId(null);
            props.onNodeSelect?.(nodes.find((candidate) => candidate.id === node.id) ?? null);
          }}
          onEdgeClick={(_event, edge) => {
            setSelectedEdgeId(edge.id);
            setSelectedNodeId(null);
            const picked =
              edges.find(
                (candidate, index) =>
                  (candidate.id ?? flowEdgeKey(candidate, index)) === edge.id,
              ) ?? null;
            props.onEdgeSelect?.(picked);
          }}
          onPaneClick={() => {
            setSelectedNodeId(null);
            setSelectedEdgeId(null);
            props.onNodeSelect?.(null);
            props.onEdgeSelect?.(null);
          }}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.15}
          maxZoom={2.5}
          nodesConnectable={false}
          nodesDraggable={false}
          elementsSelectable
        >
          <Background gap={22} size={1} color="var(--graph-grid)" />
          <Controls showInteractive={false} />
          <MiniMap
            pannable
            zoomable
            nodeColor={(node) =>
              CATEGORY_COLOR[(node.data as FlowNodeData | undefined)?.category ?? 'plain'] ??
              'var(--graph-edge)'
            }
            maskColor="var(--graph-minimap-mask)"
          />
        </ReactFlow>
      </div>
      <GraphInspector
        selectedNode={selectedNode}
        selectedEdge={selectedEdge}
        edges={edges}
      />
      <AccessibleEdgeList edges={edges} />
    </figure>
  );
}

export function FlowGraph(props: FlowGraphProps) {
  if (props.nodes.length === 0) {
    return <p className="honest-note">{props.emptyMessage ?? 'No graph to display.'}</p>;
  }
  if (!supportsInteractiveFlow()) {
    return <FlowGraphFallback {...props} />;
  }
  return (
    <ReactFlowProvider>
      <FlowGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}
