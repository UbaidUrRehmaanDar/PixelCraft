import type { Span } from '../common/span.ts';

export type ValueType = 'int' | 'float' | 'string' | 'bool' | 'color';
export type ReturnType = ValueType | 'void';
export type AssignOp = '=' | '+=' | '-=';

export interface AstBase {
  id: string;
  span: Span;
}

export interface Program extends AstBase {
  kind: 'Program';
  items: AstItem[];
}

export type AstItem = FunctionDecl | RenderBlock | Statement;

export interface FunctionDecl extends AstBase {
  kind: 'FunctionDecl';
  name: string;
  params: Param[];
  returnType: ReturnType;
  body: Block;
}

export interface Param extends AstBase {
  kind: 'Param';
  name: string;
  paramType: ValueType;
}

export interface RenderBlock extends AstBase {
  kind: 'RenderBlock';
  body: Block;
}

export interface Block extends AstBase {
  kind: 'Block';
  statements: Statement[];
}

export type Statement =
  | VarDecl
  | Assign
  | CallStmt
  | IfStmt
  | WhileStmt
  | ForStmt
  | SwitchStmt
  | TryCatch
  | ThrowStmt
  | ReturnStmt
  | BreakStmt
  | ContinueStmt
  | Block;

export interface VarDecl extends AstBase {
  kind: 'VarDecl';
  isConst: boolean;
  name: string;
  declaredType: ValueType;
  init: Expression;
}

export interface Assign extends AstBase {
  kind: 'Assign';
  target: Identifier | BuiltinVar;
  op: AssignOp;
  value: Expression;
}

export interface CallStmt extends AstBase {
  kind: 'CallStmt';
  call: Call;
}

export interface IfStmt extends AstBase {
  kind: 'If';
  condition: Expression;
  thenBlock: Block;
  elseBranch: IfStmt | Block | null;
}

export interface WhileStmt extends AstBase {
  kind: 'While';
  condition: Expression;
  body: Block;
}

export interface ForStmt extends AstBase {
  kind: 'For';
  init: VarDecl | Assign;
  condition: Expression;
  update: Assign;
  body: Block;
}

export interface CaseArm extends AstBase {
  kind: 'CaseArm';
  label: CaseLabel;
  body: Block;
}

export interface CaseLabel {
  labelType: 'int' | 'string';
  value: number | string;
  text: string;
}

export interface SwitchStmt extends AstBase {
  kind: 'Switch';
  scrutinee: Expression;
  cases: CaseArm[];
  defaultBlock: Block | null;
}

export interface TryCatch extends AstBase {
  kind: 'TryCatch';
  tryBlock: Block;
  binding: string;
  catchBlock: Block;
}

export interface ThrowStmt extends AstBase {
  kind: 'Throw';
  value: Expression;
}

export interface ReturnStmt extends AstBase {
  kind: 'Return';
  value: Expression | null;
}

export interface BreakStmt extends AstBase {
  kind: 'Break';
}

export interface ContinueStmt extends AstBase {
  kind: 'Continue';
}

export type Expression =
  | Binary
  | Unary
  | Literal
  | Identifier
  | BuiltinVar
  | Call
  | ErrorExpr;

export interface Binary extends AstBase {
  kind: 'Binary';
  op: string;
  left: Expression;
  right: Expression;
}

export interface Unary extends AstBase {
  kind: 'Unary';
  op: string;
  operand: Expression;
}

export interface Literal extends AstBase {
  kind: 'Literal';
  value: number | string | boolean;
  literalType: ValueType;
}

export interface Identifier extends AstBase {
  kind: 'Identifier';
  name: string;
}

export interface BuiltinVar extends AstBase {
  kind: 'BuiltinVar';
  name: 'frame' | 'time';
}

export interface Call extends AstBase {
  kind: 'Call';
  name: string;
  args: Expression[];
  builtin: boolean;
}

export interface ErrorExpr extends AstBase {
  kind: 'Error';
  message: string;
}

export function walkAst(root: Program, visit: (node: { kind: string; id: string }) => void): void {
  const walk = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) {
      for (const item of value) walk(item);
      return;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.kind === 'string' && typeof record.id === 'string') {
      visit({ kind: record.kind, id: record.id });
    }
    for (const [key, child] of Object.entries(record)) {
      if (key === 'span') continue;
      walk(child);
    }
  };
  walk(root);
}

export function astNodeCount(root: Program): number {
  let count = 0;
  walkAst(root, () => {
    count += 1;
  });
  return count;
}
