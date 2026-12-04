import type { Span } from '../common/span.ts';
import type { Diagnostic } from '../common/diagnostic.ts';
import type { Step } from '../common/trace.ts';
import type { Program } from '../ast/nodes.ts';

export interface CstToken {
  kind: 'token';
  id: string;
  tokenId: string;
  tokenKind: string;
  lexeme: string;
  span: Span;
}

export interface CstNode {
  kind: 'node';
  id: string;
  rule: string;
  children: CstChild[];
  span: Span;
}

export type CstChild = CstNode | CstToken;

export interface ParseResult {
  status: 'ok' | 'error';
  cst: CstNode;
  ast: Program;
  diagnostics: Diagnostic[];
  steps: Step[];
  traceTruncated: boolean;
  tokenCount: number;
  tokensConsumed: number;
  cstNodeCount: number;
  astNodeCount: number;
}

export interface ParserOptions {
  maxErrors?: number;
  maxSteps?: number;
}

export function countCstNodes(root: CstNode): number {
  let count = 1;
  for (const child of root.children) {
    if (child.kind === 'node') count += countCstNodes(child);
  }
  return count;
}

export function collectTokenIds(root: CstNode): string[] {
  const ids: string[] = [];
  const walk = (node: CstNode): void => {
    for (const child of node.children) {
      if (child.kind === 'token') ids.push(child.tokenId);
      else walk(child);
    }
  };
  walk(root);
  return ids;
}

export function cstToText(root: CstNode, indent = 0): string {
  const pad = '  '.repeat(indent);
  const lines: string[] = [`${pad}${root.rule}`];
  for (const child of root.children) {
    if (child.kind === 'token') {
      lines.push(`${pad}  ${child.tokenKind} ${JSON.stringify(child.lexeme)}`);
    } else {
      lines.push(cstToText(child, indent + 1));
    }
  }
  return lines.join('\n');
}
