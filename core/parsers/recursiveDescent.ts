import { DiagnosticBag } from '../common/diagnostic.ts';
import { IdFactory } from '../common/ids.ts';
import { spanFromOffsets, type Span } from '../common/span.ts';
import type { Step } from '../common/trace.ts';
import type { Token, TokenKind, LexResult } from '../lexer/tokens.ts';
import type {
  Assign,
  AssignOp,
  Block,
  BreakStmt,
  BuiltinVar,
  Call,
  CallStmt,
  CaseArm,
  CaseLabel,
  ContinueStmt,
  Expression,
  ForStmt,
  FunctionDecl,
  Identifier,
  IfStmt,
  Param,
  Program,
  RenderBlock,
  ReturnStmt,
  ReturnType,
  Statement,
  SwitchStmt,
  ThrowStmt,
  TryCatch,
  ValueType,
  VarDecl,
  WhileStmt,
  AstItem,
} from '../ast/nodes.ts';
import { astNodeCount } from '../ast/nodes.ts';
import type { CstChild, CstNode, CstToken, ParseResult, ParserOptions } from './cst.ts';
import { countCstNodes } from './cst.ts';

const VALUE_TYPES: Partial<Record<TokenKind, ValueType>> = {
  KW_INT: 'int',
  KW_FLOAT: 'float',
  KW_STRING: 'string',
  KW_BOOL: 'bool',
  KW_COLOR: 'color',
};

const BUILTIN_PROCS = new Set<TokenKind>([
  'KW_CANVAS', 'KW_DRAW_RECT', 'KW_DRAW_CIRCLE', 'KW_DRAW_LINE',
  'KW_DRAW_PIXEL', 'KW_DRAW_TEXT', 'KW_CLEAR', 'KW_PRINT',
]);

const ASSIGN_OPS: Partial<Record<TokenKind, AssignOp>> = {
  ASSIGN: '=',
  PLUS_ASSIGN: '+=',
  MINUS_ASSIGN: '-=',
};

const STATEMENT_STARTERS = new Set<TokenKind>([
  'KW_LET', 'KW_CONST', 'KW_IF', 'KW_WHILE', 'KW_FOR', 'KW_SWITCH',
  'KW_TRY', 'KW_THROW', 'KW_RETURN', 'KW_BREAK', 'KW_CONTINUE',
  'IDENT', 'KW_FRAME', 'KW_TIME', 'LBRACE', ...BUILTIN_PROCS,
]);

interface Parsed<T> {
  ast: T;
  cst: CstNode;
}

function previous<T>(list: readonly T[], index: number): T | undefined {
  return list[index - 1];
}

export class Parser {
  readonly #source: string;
  readonly #tokens: readonly Token[];
  readonly #ids = new IdFactory();
  readonly #diagnostics: DiagnosticBag;
  readonly #steps: Step[] = [];
  readonly #maxSteps: number;
  readonly #consumed = new Set<string>();
  #index = 0;
  #truncated = false;

  constructor(lexed: LexResult, source: string, options: ParserOptions = {}) {
    this.#source = source;
    this.#tokens = lexed.tokens;
    this.#diagnostics = new DiagnosticBag(options.maxErrors ?? 20);
    this.#maxSteps = options.maxSteps ?? 5000;
  }

  get diagnostics() {
    return this.#diagnostics;
  }

  parse(): ParseResult {
    const program = this.parseProgram();
    const extraTokens = this.#tokens.slice(this.#index);
    if (extraTokens.length > 0 && extraTokens[0].kind !== 'EOF') {
      const children: CstChild[] = [program.cst];
      for (const token of extraTokens) {
        children.push(this.#leaf(token));
        this.#index += 1;
      }
      const recovered: CstNode = this.#node('UnexpectedTokens', program.cst.span.start, children);
      program.cst = recovered;
    }
    if (this.#index < this.#tokens.length) {
      const eof = this.#tokens[this.#index];
      if (eof.kind === 'EOF' && !this.#consumed.has(eof.id)) {
        program.cst.children.push(this.#leaf(eof));
        this.#index += 1;
      }
    }
    const tokenCount = this.#tokens.length;
    return {
      status: this.#diagnostics.hasErrors ? 'error' : 'ok',
      cst: program.cst,
      ast: program.ast,
      diagnostics: this.#diagnostics.items.slice(),
      steps: this.#steps,
      traceTruncated: this.#truncated,
      tokenCount,
      tokensConsumed: this.#consumed.size,
      cstNodeCount: countCstNodes(program.cst),
      astNodeCount: astNodeCount(program.ast),
    };
  }

  // ---------------------------------------------------------------- streams

  #current(): Token {
    return this.#tokens[Math.min(this.#index, this.#tokens.length - 1)];
  }

  #previous(): Token | undefined {
    return previous(this.#tokens, this.#index);
  }

  #at(...kinds: TokenKind[]): boolean {
    return kinds.includes(this.#current().kind);
  }

  #advance(): Token {
    const token = this.#current();
    if (token.kind !== 'EOF') this.#index += 1;
    return token;
  }

  #mark(): number {
    return this.#current().span.start;
  }

  #span(start: number, end: number): Span {
    return spanFromOffsets(this.#source, start, end);
  }

  // ---------------------------------------------------------------- evidence

  #step(event: string, title: string, detail: string, highlightIds: string[] = []): void {
    if (this.#steps.length >= this.#maxSteps) {
      this.#truncated = true;
      return;
    }
    this.#steps.push({
      id: this.#ids.next('ev'),
      title,
      detail,
      highlightIds,
      event,
      data: {},
    });
  }

  #error(code: string, message: string, span?: Span, hint?: string): void {
    this.#diagnostics.add({
      code,
      phase: 'syntax',
      message,
      span: span ?? this.#current().span,
      ...(hint ? { hint } : {}),
    });
    this.#step('rd.error', `${code} at ${this.#current().span.line}:${this.#current().span.col}`, message);
  }

  #leaf(token: Token): CstToken {
    this.#consumed.add(token.id);
    return {
      kind: 'token',
      id: this.#ids.next('cst'),
      tokenId: token.id,
      tokenKind: token.kind,
      lexeme: token.lexeme,
      span: token.span,
    };
  }

  #node(rule: string, start: number, children: CstChild[]): CstNode {
    const end =
      children.length > 0
        ? children[children.length - 1].span.end
        : this.#current().span.start;
    return {
      kind: 'node',
      id: this.#ids.next('cst'),
      rule,
      children,
      span: this.#span(start, Math.max(start, end)),
    };
  }

  #expect(
    kind: TokenKind,
    code: string,
    message: string,
    hint?: string,
  ): Token | null {
    if (this.#at(kind)) {
      const token = this.#advance();
      this.#step('rd.consume', `consume ${kind}`, JSON.stringify(token.lexeme), [token.id]);
      return token;
    }
    this.#error(code, message, this.#current().span, hint);
    return null;
  }

  #isStatementStart(): boolean {
    return STATEMENT_STARTERS.has(this.#current().kind);
  }

  #isBoundary(): boolean {
    return this.#at('RBRACE', 'KW_CASE', 'KW_DEFAULT', 'KW_ELSE', 'KW_CATCH', 'EOF');
  }

  /** Panic-mode synchronisation. Consumes at least one token unless a boundary is current. */
  #recover(rule: string, start: number, children: CstChild[]): void {
    const before = this.#index;
    while (!this.#at('EOF')) {
      if (this.#at('SEMI')) {
        const token = this.#advance();
        children.push(this.#leaf(token));
        this.#step('rd.recover', 'recover at ";"', 'consumed the semicolon boundary');
        break;
      }
      if (this.#isBoundary()) break;
      if (this.#index > before && this.#isStatementStart()) break;
      const token = this.#advance();
      children.push(this.#leaf(token));
      this.#step('rd.recover', 'skip token', token.kind);
    }
    if (this.#index === before && !this.#at('EOF') && !this.#isBoundary()) {
      const token = this.#advance();
      children.push(this.#leaf(token));
    }
    children.push(this.#node(`${rule}Error`, start, children.slice()));
  }

  // ---------------------------------------------------------------- program

  parseProgram(): Parsed<Program> & { cst: CstNode } {
    const start = this.#mark();
    this.#step('rd.enter', 'Program', 'parse item list');
    const children: CstChild[] = [];
    const items: AstItem[] = [];
    const itemListChildren: CstChild[] = [];

    while (!this.#at('EOF')) {
      const before = this.#index;
      const item = this.parseItem();
      if (item) {
        items.push(item.ast);
        itemListChildren.push(item.cst);
      }
      if (this.#index === before) {
        const token = this.#advance();
        const leaf = this.#leaf(token);
        itemListChildren.push(leaf);
        this.#error('SYN003', `Unexpected token ${token.kind} at top level`, token.span);
      }
    }
    const eof = this.#expect('EOF', 'SYN001', 'Expected end of file');
    if (eof) itemListChildren.push(this.#leaf(eof));

    const itemList = this.#node('ItemList', start, itemListChildren);
    children.push(itemList);
    const cst = this.#node('Program', start, children);
    this.#step('rd.return', 'Program', `${items.length} top-level item(s)`);
    return {
      cst,
      ast: {
        kind: 'Program',
        id: this.#ids.next('ast'),
        span: cst.span,
        items,
      },
    };
  }

  parseItem(): Parsed<AstItem> | null {
    if (this.#at('KW_FN')) return this.parseFunction();
    if (this.#at('KW_ON_RENDER')) return this.parseRenderBlock();
    if (this.#at('EOF')) return null;
    return this.parseStatement();
  }

  // ---------------------------------------------------------------- declarations

  parseFunction(): Parsed<FunctionDecl> {
    const start = this.#mark();
    this.#step('rd.enter', 'FunctionDecl', 'parse fn declaration');
    const children: CstChild[] = [];
    const fn = this.#expect('KW_FN', 'SYN004', 'Expected "fn"');
    if (fn) children.push(this.#leaf(fn));
    const nameToken = this.#expect('IDENT', 'SYN002', 'Expected function name', 'Function names are identifiers.');
    if (nameToken) children.push(this.#leaf(nameToken));
    const params: Param[] = [];
    const paramChildren: CstChild[] = [];

    if (this.#expect('LPAREN', 'SYN001', 'Expected "(" after function name')) {
      children.push(this.#leaf(this.#previous() as Token));
      if (!this.#at('RPAREN')) {
        for (;;) {
          const param = this.parseParam();
          if (param) {
            params.push(param.ast);
            paramChildren.push(param.cst);
          } else break;
          if (this.#at('COMMA')) {
            paramChildren.push(this.#leaf(this.#advance()));
            continue;
          }
          break;
        }
      }
      if (this.#expect('RPAREN', 'SYN001', 'Expected ")" after parameters')) {
        children.push(this.#leaf(this.#previous() as Token));
      }
    }
    children.push(this.#node('ParamListOpt', start, paramChildren));

    let returnType: ReturnType = 'void';
    if (this.#at('COLON')) {
      children.push(this.#leaf(this.#advance()));
      const parsedReturn = this.parseReturnType();
      if (parsedReturn) {
        returnType = parsedReturn.ast;
        children.push(parsedReturn.cst);
      }
    }

    const body = this.parseBlock();
    children.push(body.cst);
    const cst = this.#node('FunctionDecl', start, children);
    this.#step('rd.return', 'FunctionDecl', `fn ${nameToken?.lexeme ?? '?'}`);
    return {
      cst,
      ast: {
        kind: 'FunctionDecl',
        id: this.#ids.next('ast'),
        span: cst.span,
        name: nameToken?.lexeme ?? '',
        params,
        returnType,
        body: body.ast,
      },
    };
  }

  parseParam(): Parsed<Param> | null {
    const start = this.#mark();
    const children: CstChild[] = [];
    const name = this.#expect('IDENT', 'SYN002', 'Expected parameter name');
    if (name) children.push(this.#leaf(name));
    if (!this.#at('COLON')) {
      this.#error('SYN002', 'Expected ":" after parameter name');
    } else {
      children.push(this.#leaf(this.#advance()));
    }
    const type = this.parseValueType();
    if (type) children.push(type.cst);
    if (!name || !type) return null;
    const cst = this.#node('Param', start, children);
    return {
      cst,
      ast: {
        kind: 'Param',
        id: this.#ids.next('ast'),
        span: cst.span,
        name: name.lexeme,
        paramType: type.ast,
      },
    };
  }

  parseReturnType(): Parsed<ReturnType> | null {
    const start = this.#mark();
    if (this.#at('KW_VOID')) {
      const token = this.#advance();
      const cst = this.#node('ReturnType', start, [this.#leaf(token)]);
      return { cst, ast: 'void' };
    }
    const value = this.parseValueType();
    if (!value) return null;
    return { cst: this.#node('ReturnType', start, [value.cst]), ast: value.ast };
  }

  parseValueType(): Parsed<ValueType> | null {
    const start = this.#mark();
    const token = this.#current();
    const value = VALUE_TYPES[token.kind];
    if (!value) {
      this.#error('SYN002', 'Expected a value type (int, float, string, bool, color)', token.span);
      return null;
    }
    const consumed = this.#advance();
    const cst = this.#node('ValueType', start, [this.#leaf(consumed)]);
    return { cst, ast: value };
  }

  parseRenderBlock(): Parsed<RenderBlock> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const body = this.parseBlock();
    children.push(body.cst);
    const cst = this.#node('RenderBlock', start, children);
    return {
      cst,
      ast: {
        kind: 'RenderBlock',
        id: this.#ids.next('ast'),
        span: cst.span,
        body: body.ast,
      },
    };
  }

  parseBlock(): Parsed<Block> {
    const start = this.#mark();
    this.#step('rd.enter', 'Block', 'parse block');
    const children: CstChild[] = [];
    const statements: Statement[] = [];
    const statementChildren: CstChild[] = [];
    if (this.#at('LBRACE')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', 'Expected "{" to start a block');

    while (!this.#at('RBRACE', 'EOF')) {
      const before = this.#index;
      const statement = this.parseStatement();
      if (statement) {
        statements.push(statement.ast);
        statementChildren.push(statement.cst);
      }
      if (this.#index === before) {
        const token = this.#advance();
        statementChildren.push(this.#leaf(token));
        this.#error('SYN003', `Unexpected token ${token.kind} in block`, token.span);
      }
    }
    if (this.#at('RBRACE')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', 'Missing closing "}"', this.#current().span, 'Close the block before EOF.');
    children.push(this.#node('StatementList', start, statementChildren));
    const cst = this.#node('Block', start, children);
    this.#step('rd.return', 'Block', `${statements.length} statement(s)`);
    return {
      cst,
      ast: {
        kind: 'Block',
        id: this.#ids.next('ast'),
        span: cst.span,
        statements,
      },
    };
  }

  // ---------------------------------------------------------------- statements

  parseStatement(): Parsed<Statement> | null {
    const start = this.#mark();
    if (this.#at('KW_FN', 'KW_ON_RENDER')) {
      const token = this.#advance();
      this.#error(
        'SYN004',
        token.kind === 'KW_FN'
          ? 'Nested functions are not allowed; declare functions at the top level'
          : 'on_render may appear only once at the top level',
        token.span,
      );
      const children: CstChild[] = [this.#leaf(token)];
      this.#recover('Statement', start, children);
      return null;
    }
    if (this.#at('LBRACE')) return this.parseBlock();
    if (this.#at('KW_LET', 'KW_CONST')) return this.parseVarDecl();
    if (this.#at('KW_IF')) return this.parseIf();
    if (this.#at('KW_WHILE')) return this.parseWhile();
    if (this.#at('KW_FOR')) return this.parseFor();
    if (this.#at('KW_SWITCH')) return this.parseSwitch();
    if (this.#at('KW_TRY')) return this.parseTry();
    if (this.#at('KW_THROW')) return this.parseThrow();
    if (this.#at('KW_RETURN')) return this.parseReturn();
    if (this.#at('KW_BREAK')) return this.parseBreak();
    if (this.#at('KW_CONTINUE')) return this.parseContinue();
    if (this.#at('KW_FRAME', 'KW_TIME')) return this.parseReadonlyAssign();
    if (BUILTIN_PROCS.has(this.#current().kind)) return this.parseBuiltinStmt();
    if (this.#at('IDENT')) return this.parseIdentStmt();

    this.#error('SYN003', `Expected a statement, found ${this.#current().kind}`);
    const children: CstChild[] = [];
    this.#recover('Statement', start, children);
    return null;
  }

  parseVarDecl(): Parsed<VarDecl> | null {
    const start = this.#mark();
    const children: CstChild[] = [];
    const keyword = this.#advance();
    children.push(this.#leaf(keyword));
    const name = this.#expect('IDENT', 'SYN002', 'Expected variable name');
    if (name) children.push(this.#leaf(name));
    if (this.#at('COLON')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN002', 'Expected ":" followed by a type');
    const type = this.parseValueType();
    if (type) children.push(type.cst);
    if (!name || !type) {
      this.#recover('VarDecl', start, children);
      return null;
    }
    if (this.#at('ASSIGN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN002', 'Expected "=" and an initializer');
    const init = this.parseExpression();
    children.push(init.cst);
    this.expectSemicolon('Variable declaration', start, children);
    const cst = this.#node('VarDecl', start, children);
    return {
      cst,
      ast: {
        kind: 'VarDecl',
        id: this.#ids.next('ast'),
        span: cst.span,
        isConst: keyword.kind === 'KW_CONST',
        name: name.lexeme,
        declaredType: type.ast,
        init: init.ast,
      },
    };
  }

  parseIdentStmt(): Parsed<Statement> | null {
    const start = this.#mark();
    const nameToken = this.#advance();
    const children: CstChild[] = [this.#leaf(nameToken)];
    if (this.#at('LPAREN')) {
      const args = this.parseCallArgs();
      children.push(args.cst);
      this.expectSemicolon('Call statement', start, children);
      const cst = this.#node('IdentStmt', start, children);
      const call = this.makeCall(nameToken, args.ast, false, cst.span);
      const statement: CallStmt = {
        kind: 'CallStmt',
        id: this.#ids.next('ast'),
        span: cst.span,
        call,
      };
      return { cst, ast: statement };
    }
    const opToken = this.#current();
    const op = ASSIGN_OPS[opToken.kind];
    if (!op) {
      this.#error(
        'SYN003',
        'Expected an assignment operator or "(" after an identifier statement',
        opToken.span,
      );
      this.#recover('IdentStmt', start, children);
      return null;
    }
    children.push(this.#leaf(this.#advance()));
    const value = this.parseExpression();
    children.push(value.cst);
    if (this.#at('ASSIGN', 'PLUS_ASSIGN', 'MINUS_ASSIGN')) {
      this.#error(
        'SYN003',
        'Chained assignment is not allowed: assignment is a statement, not an expression',
        this.#current().span,
        'Split it into separate statements.',
      );
      this.#recover('IdentStmt', start, children);
      return null;
    }
    this.expectSemicolon('Assignment statement', start, children);
    const cst = this.#node('IdentStmt', start, children);
    const target: Identifier = {
      kind: 'Identifier',
      id: this.#ids.next('ast'),
      span: nameToken.span,
      name: nameToken.lexeme,
    };
    const ast: Assign = {
      kind: 'Assign',
      id: this.#ids.next('ast'),
      span: cst.span,
      target,
      op,
      value: value.ast,
    };
    return { cst, ast };
  }

  parseReadonlyAssign(): Parsed<Assign> | null {
    const start = this.#mark();
    const variable = this.parseBuiltinVar();
    if (!variable) return null;
    const children: CstChild[] = [variable.cst];
    const opToken = this.#current();
    const op = ASSIGN_OPS[opToken.kind];
    if (!op) {
      this.#error('SYN003', 'Expected an assignment operator after a built-in variable', opToken.span);
      this.#recover('ReadonlyAssign', start, children);
      return null;
    }
    children.push(this.#leaf(this.#advance()));
    const value = this.parseExpression();
    children.push(value.cst);
    this.expectSemicolon('Read-only assignment', start, children);
    const cst = this.#node('ReadonlyAssign', start, children);
    return {
      cst,
      ast: {
        kind: 'Assign',
        id: this.#ids.next('ast'),
        span: cst.span,
        target: variable.ast,
        op,
        value: value.ast,
      },
    };
  }

  parseBuiltinStmt(): Parsed<CallStmt> | null {
    const start = this.#mark();
    const proc = this.#advance();
    const children: CstChild[] = [this.#leaf(proc)];
    if (!this.#at('LPAREN')) {
      this.#error('SYN001', 'Expected "(" after a built-in command');
      this.#recover('BuiltinStmt', start, children);
      return null;
    }
    const args = this.parseCallArgs();
    children.push(args.cst);
    this.expectSemicolon('Built-in command', start, children);
    const cst = this.#node('BuiltinStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'CallStmt',
        id: this.#ids.next('ast'),
        span: cst.span,
        call: this.makeCall(proc, args.ast, true, cst.span),
      },
    };
  }

  parseIf(): Parsed<IfStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const condition = this.parseCondition('if');
    children.push(...condition.children);
    const thenBlock = this.parseBlock();
    children.push(thenBlock.cst);
    let elseBranch: IfStmt | Block | null = null;
    if (this.#at('KW_ELSE')) {
      children.push(this.#leaf(this.#advance()));
      if (this.#at('KW_IF')) {
        const nested = this.parseIf();
        elseBranch = nested.ast;
        children.push(nested.cst);
      } else {
        const block = this.parseBlock();
        elseBranch = block.ast;
        children.push(block.cst);
      }
    }
    const cst = this.#node('IfStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'If',
        id: this.#ids.next('ast'),
        span: cst.span,
        condition: condition.expression,
        thenBlock: thenBlock.ast,
        elseBranch,
      },
    };
  }

  parseCondition(keyword: string): { children: CstChild[]; expression: Expression } {
    const children: CstChild[] = [];
    if (this.#at('LPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', `Expected "(" after "${keyword}"`);
    const expression = this.parseExpression();
    children.push(expression.cst);
    if (this.#at('RPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', `Expected ")" after the ${keyword} condition`);
    return { children, expression: expression.ast };
  }

  parseWhile(): Parsed<WhileStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const parsedCondition = this.parseCondition('while');
    children.push(...parsedCondition.children);
    const condition = parsedCondition.expression;
    const body = this.parseBlock();
    children.push(body.cst);
    const cst = this.#node('WhileStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'While',
        id: this.#ids.next('ast'),
        span: cst.span,
        condition,
        body: body.ast,
      },
    };
  }

  parseFor(): Parsed<ForStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    if (this.#at('LPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', 'Expected "(" after "for"');
    const init = this.parseForInit();
    if (!init) {
      this.#error('SYN005', 'Malformed for-loop initializer');
    } else {
      children.push(init.cst);
    }
    if (this.#at('SEMI')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN005', 'Expected ";" after the for initializer');
    const condition = this.parseExpression();
    children.push(condition.cst);
    if (this.#at('SEMI')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN005', 'Expected ";" after the for condition');
    const update = this.parseForUpdate();
    if (!update) this.#error('SYN005', 'Malformed for-loop update');
    else children.push(update.cst);
    if (this.#at('RPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN005', 'Expected ")" after the for update');
    const body = this.parseBlock();
    children.push(body.cst);
    const cst = this.#node('ForStmt', start, children);
    const fallbackSpan = cst.span;
    const initializer: VarDecl | Assign = init?.ast ?? {
      kind: 'VarDecl',
      id: this.#ids.next('ast'),
      span: fallbackSpan,
      isConst: false,
      name: '',
      declaredType: 'int',
      init: { kind: 'Error', id: this.#ids.next('ast'), span: fallbackSpan, message: 'missing initializer' },
    };
    const updateAssign: Assign = update?.ast ?? {
      kind: 'Assign',
      id: this.#ids.next('ast'),
      span: fallbackSpan,
      target: { kind: 'Identifier', id: this.#ids.next('ast'), span: fallbackSpan, name: '' },
      op: '=',
      value: { kind: 'Error', id: this.#ids.next('ast'), span: fallbackSpan, message: 'missing update' },
    };
    return {
      cst,
      ast: {
        kind: 'For',
        id: this.#ids.next('ast'),
        span: cst.span,
        init: initializer,
        condition: condition.ast,
        update: updateAssign,
        body: body.ast,
      },
    };
  }

  parseForInit(): Parsed<VarDecl | Assign> | null {
    if (this.#at('KW_LET')) {
      const start = this.#mark();
      const children: CstChild[] = [this.#leaf(this.#advance())];
      const name = this.#expect('IDENT', 'SYN005', 'Expected loop variable name after "let"');
      if (name) children.push(this.#leaf(name));
      if (this.#at('COLON')) children.push(this.#leaf(this.#advance()));
      else this.#error('SYN005', 'Expected ":" in the for initializer');
      const type = this.parseValueType();
      if (type) children.push(type.cst);
      if (this.#at('ASSIGN')) children.push(this.#leaf(this.#advance()));
      else this.#error('SYN005', 'Expected "=" in the for initializer');
      const init = this.parseExpression();
      children.push(init.cst);
      if (!name || !type) return null;
      const cst = this.#node('ForInit', start, children);
      return {
        cst,
        ast: {
          kind: 'VarDecl',
          id: this.#ids.next('ast'),
          span: cst.span,
          isConst: false,
          name: name.lexeme,
          declaredType: type.ast,
          init: init.ast,
        },
      };
    }
    return this.parseForUpdate();
  }

  parseForUpdate(): Parsed<Assign> | null {
    const start = this.#mark();
    const children: CstChild[] = [];
    let target: Identifier | BuiltinVar | null = null;
    if (this.#at('KW_FRAME', 'KW_TIME')) {
      const variable = this.parseBuiltinVar();
      if (variable) {
        children.push(variable.cst);
        target = variable.ast;
      }
    } else if (this.#at('IDENT')) {
      const token = this.#advance();
      children.push(this.#leaf(token));
      target = {
        kind: 'Identifier',
        id: this.#ids.next('ast'),
        span: token.span,
        name: token.lexeme,
      };
    } else {
      return null;
    }
    const opToken = this.#current();
    const op = ASSIGN_OPS[opToken.kind];
    if (!op) {
      this.#error('SYN005', 'Expected an assignment operator in the for update');
      return null;
    }
    children.push(this.#leaf(this.#advance()));
    const value = this.parseExpression();
    children.push(value.cst);
    const cst = this.#node('ForUpdate', start, children);
    if (!target) return null;
    return {
      cst,
      ast: {
        kind: 'Assign',
        id: this.#ids.next('ast'),
        span: cst.span,
        target,
        op,
        value: value.ast,
      },
    };
  }

  parseSwitch(): Parsed<SwitchStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const parsedCondition = this.parseCondition('switch');
    children.push(...parsedCondition.children);
    const scrutinee = parsedCondition.expression;
    if (this.#at('LBRACE')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN006', 'Expected "{" after the switch selector');
    const cases: CaseArm[] = [];
    const caseChildren: CstChild[] = [];
    while (this.#at('KW_CASE')) {
      const arm = this.parseCaseArm();
      cases.push(arm.ast);
      caseChildren.push(arm.cst);
    }
    children.push(this.#node('CaseArms', start, caseChildren));
    let defaultBlock: Block | null = null;
    if (this.#at('KW_DEFAULT')) {
      const defaultChildren: CstChild[] = [this.#leaf(this.#advance())];
      if (this.#at('COLON')) defaultChildren.push(this.#leaf(this.#advance()));
      else this.#error('SYN006', 'Expected ":" after "default"');
      const block = this.parseBlock();
      defaultBlock = block.ast;
      defaultChildren.push(block.cst);
      children.push(this.#node('DefaultArm', start, defaultChildren));
    }
    if (this.#at('RBRACE')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN006', 'Expected "}" to close the switch');
    const cst = this.#node('SwitchStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'Switch',
        id: this.#ids.next('ast'),
        span: cst.span,
        scrutinee,
        cases,
        defaultBlock,
      },
    };
  }

  parseCaseArm(): Parsed<CaseArm> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const label = this.parseCaseLabel();
    children.push(label.cst);
    if (this.#at('COLON')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN006', 'Expected ":" after the case label');
    const body = this.parseBlock();
    children.push(body.cst);
    const cst = this.#node('CaseArm', start, children);
    return {
      cst,
      ast: {
        kind: 'CaseArm',
        id: this.#ids.next('ast'),
        span: cst.span,
        label: label.ast,
        body: body.ast,
      },
    };
  }

  parseCaseLabel(): Parsed<CaseLabel> {
    const start = this.#mark();
    const children: CstChild[] = [];
    let negative = false;
    if (this.#at('MINUS')) {
      negative = true;
      children.push(this.#leaf(this.#advance()));
    }
    const token = this.#current();
    if (token.kind === 'INT_LIT') {
      children.push(this.#leaf(this.#advance()));
      const value = Number(token.value) * (negative ? -1 : 1);
      const cst = this.#node('CaseLabel', start, children);
      return {
        cst,
        ast: { labelType: 'int', value, text: `${negative ? '-' : ''}${token.lexeme}` },
      };
    }
    if (token.kind === 'STRING_LIT') {
      children.push(this.#leaf(this.#advance()));
      const cst = this.#node('CaseLabel', start, children);
      return {
        cst,
        ast: { labelType: 'string', value: String(token.value), text: token.lexeme },
      };
    }
    this.#error(
      'SYN006',
      'A case label must be an int or string literal (an int may be negative)',
      token.span,
    );
    const cst = this.#node('CaseLabel', start, children);
    return { cst, ast: { labelType: 'int', value: 0, text: '0' } };
  }

  parseTry(): Parsed<TryCatch> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const tryBlock = this.parseBlock();
    children.push(tryBlock.cst);
    let binding = '';
    if (this.#at('KW_CATCH')) {
      children.push(this.#leaf(this.#advance()));
      if (this.#at('LPAREN')) children.push(this.#leaf(this.#advance()));
      else this.#error('SYN006', 'Expected "(" after "catch"');
      const name = this.#expect('IDENT', 'SYN006', 'Expected a catch binding name');
      if (name) {
        binding = name.lexeme;
        children.push(this.#leaf(name));
      }
      if (this.#at('RPAREN')) children.push(this.#leaf(this.#advance()));
      else this.#error('SYN006', 'Expected ")" after the catch binding');
      const catchBlock = this.parseBlock();
      children.push(catchBlock.cst);
      const cst = this.#node('TryStmt', start, children);
      return {
        cst,
        ast: {
          kind: 'TryCatch',
          id: this.#ids.next('ast'),
          span: cst.span,
          tryBlock: tryBlock.ast,
          binding,
          catchBlock: catchBlock.ast,
        },
      };
    }
    this.#error('SYN006', 'A try block must be followed by catch (err) { ... }', this.#current().span);
    const cst = this.#node('TryStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'TryCatch',
        id: this.#ids.next('ast'),
        span: cst.span,
        tryBlock: tryBlock.ast,
        binding,
        catchBlock: {
          kind: 'Block',
          id: this.#ids.next('ast'),
          span: cst.span,
          statements: [],
        },
      },
    };
  }

  parseThrow(): Parsed<ThrowStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    const value = this.parseExpression();
    children.push(value.cst);
    this.expectSemicolon('throw statement', start, children);
    const cst = this.#node('ThrowStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'Throw',
        id: this.#ids.next('ast'),
        span: cst.span,
        value: value.ast,
      },
    };
  }

  parseReturn(): Parsed<ReturnStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    let value: Expression | null = null;
    if (!this.#at('SEMI')) {
      const expression = this.parseExpression();
      value = expression.ast;
      children.push(expression.cst);
    }
    this.expectSemicolon('return statement', start, children);
    const cst = this.#node('ReturnStmt', start, children);
    return {
      cst,
      ast: {
        kind: 'Return',
        id: this.#ids.next('ast'),
        span: cst.span,
        value,
      },
    };
  }

  parseBreak(): Parsed<BreakStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    this.expectSemicolon('break statement', start, children);
    const cst = this.#node('BreakStmt', start, children);
    return { cst, ast: { kind: 'Break', id: this.#ids.next('ast'), span: cst.span } };
  }

  parseContinue(): Parsed<ContinueStmt> {
    const start = this.#mark();
    const children: CstChild[] = [this.#leaf(this.#advance())];
    this.expectSemicolon('continue statement', start, children);
    const cst = this.#node('ContinueStmt', start, children);
    return { cst, ast: { kind: 'Continue', id: this.#ids.next('ast'), span: cst.span } };
  }

  expectSemicolon(context: string, start: number, children: CstChild[]): void {
    if (this.#at('SEMI')) {
      children.push(this.#leaf(this.#advance()));
      return;
    }
    this.#error(
      'SYN001',
      `Expected ";" after ${context}`,
      this.#current().span,
      'End the statement with a semicolon.',
    );
    if (!this.#isStatementStart() && !this.#isBoundary()) {
      this.#recover('Statement', start, children);
    }
  }

  // ---------------------------------------------------------------- expressions

  parseExpression(): Parsed<Expression> {
    return this.parseLogicalOr();
  }

  parseLogicalOr(): Parsed<Expression> {
    return this.parseBinaryTier(
      'LogicalOr',
      () => this.parseLogicalAnd(),
      ['OR'],
    );
  }

  parseLogicalAnd(): Parsed<Expression> {
    return this.parseBinaryTier(
      'LogicalAnd',
      () => this.parseEquality(),
      ['AND'],
    );
  }

  parseEquality(): Parsed<Expression> {
    return this.parseBinaryTier(
      'Equality',
      () => this.parseRelational(),
      ['EQ', 'NEQ'],
    );
  }

  parseRelational(): Parsed<Expression> {
    return this.parseBinaryTier(
      'Relational',
      () => this.parseAdditive(),
      ['LT', 'LE', 'GT', 'GE'],
    );
  }

  parseAdditive(): Parsed<Expression> {
    return this.parseBinaryTier(
      'Additive',
      () => this.parseMultiplicative(),
      ['PLUS', 'MINUS'],
    );
  }

  parseMultiplicative(): Parsed<Expression> {
    return this.parseBinaryTier(
      'Multiplicative',
      () => this.parseUnary(),
      ['STAR', 'SLASH', 'PERCENT'],
    );
  }

  parseBinaryTier(
    rule: string,
    parseOperand: () => Parsed<Expression>,
    operators: TokenKind[],
  ): Parsed<Expression> {
    const start = this.#mark();
    const first = parseOperand();
    const children: CstChild[] = [first.cst];
    let left = first.ast;
    while (this.#at(...operators)) {
      const op = this.#advance();
      children.push(this.#leaf(op));
      this.#step('rd.consume', `${rule} operator`, op.lexeme, [op.id]);
      const right = parseOperand();
      children.push(right.cst);
      left = {
        kind: 'Binary',
        id: this.#ids.next('ast'),
        span: this.#span(start, right.cst.span.end),
        op: op.lexeme,
        left,
        right: right.ast,
      };
    }
    return { cst: this.#node(rule, start, children), ast: left };
  }

  parseUnary(): Parsed<Expression> {
    if (this.#at('NOT', 'MINUS')) {
      const start = this.#mark();
      const op = this.#advance();
      const operand = this.parseUnary();
      const cst = this.#node('Unary', start, [this.#leaf(op), operand.cst]);
      return {
        cst,
        ast: {
          kind: 'Unary',
          id: this.#ids.next('ast'),
          span: cst.span,
          op: op.lexeme,
          operand: operand.ast,
        },
      };
    }
    return this.parsePrimary();
  }

  parsePrimary(): Parsed<Expression> {
    const start = this.#mark();
    const token = this.#current();
    if (token.kind === 'INT_LIT') {
      this.#advance();
      const cst = this.#node('Primary', start, [this.#leaf(token)]);
      return {
        cst,
        ast: {
          kind: 'Literal',
          id: this.#ids.next('ast'),
          span: token.span,
          value: Number(token.value),
          literalType: 'int',
        },
      };
    }
    if (token.kind === 'FLOAT_LIT') {
      this.#advance();
      const cst = this.#node('Primary', start, [this.#leaf(token)]);
      return {
        cst,
        ast: {
          kind: 'Literal',
          id: this.#ids.next('ast'),
          span: token.span,
          value: Number(token.value),
          literalType: 'float',
        },
      };
    }
    if (token.kind === 'STRING_LIT') {
      this.#advance();
      const cst = this.#node('Primary', start, [this.#leaf(token)]);
      return {
        cst,
        ast: {
          kind: 'Literal',
          id: this.#ids.next('ast'),
          span: token.span,
          value: String(token.value),
          literalType: 'string',
        },
      };
    }
    if (token.kind === 'KW_TRUE' || token.kind === 'KW_FALSE') {
      this.#advance();
      const cst = this.#node('Primary', start, [this.#leaf(token)]);
      return {
        cst,
        ast: {
          kind: 'Literal',
          id: this.#ids.next('ast'),
          span: token.span,
          value: token.kind === 'KW_TRUE',
          literalType: 'bool',
        },
      };
    }
    if (token.kind === 'KW_FRAME' || token.kind === 'KW_TIME') {
      const variable = this.parseBuiltinVar();
      if (variable) {
        return { cst: this.#node('Primary', start, [variable.cst]), ast: variable.ast };
      }
    }
    if (token.kind === 'KW_RGB' || token.kind === 'KW_RGBA') {
      this.#advance();
      const callChildren: CstChild[] = [this.#leaf(token)];
      const args = this.parseCallArgs();
      callChildren.push(args.cst);
      const cst = this.#node('ColorFn', start, callChildren);
      return {
        cst,
        ast: this.makeCall(token, args.ast, true, cst.span),
      };
    }
    if (token.kind === 'IDENT') {
      this.#advance();
      const identLeaf = this.#leaf(token);
      if (this.#at('LPAREN')) {
        const args = this.parseCallArgs();
        const cst = this.#node('Primary', start, [identLeaf, args.cst]);
        return {
          cst,
          ast: this.makeCall(token, args.ast, false, cst.span),
        };
      }
      const cst = this.#node('Primary', start, [identLeaf]);
      return {
        cst,
        ast: {
          kind: 'Identifier',
          id: this.#ids.next('ast'),
          span: token.span,
          name: token.lexeme,
        },
      };
    }
    if (token.kind === 'LPAREN') {
      const children: CstChild[] = [this.#leaf(this.#advance())];
      const expression = this.parseExpression();
      children.push(expression.cst);
      if (this.#at('RPAREN')) children.push(this.#leaf(this.#advance()));
      else this.#error('SYN001', 'Expected ")" after the grouped expression');
      const cst = this.#node('Primary', start, children);
      return { cst, ast: expression.ast };
    }
    this.#error(
      'SYN002',
      `Expected an expression, found ${token.kind}`,
      token.span,
      'Use a literal, identifier, call or parenthesized expression.',
    );
    const span = token.span;
    return {
      cst: this.#node('Primary', start, []),
      ast: {
        kind: 'Error',
        id: this.#ids.next('ast'),
        span,
        message: 'missing expression',
      },
    };
  }

  parseBuiltinVar(): Parsed<BuiltinVar> | null {
    const token = this.#current();
    if (token.kind !== 'KW_FRAME' && token.kind !== 'KW_TIME') {
      this.#error('SYN002', 'Expected frame or time');
      return null;
    }
    this.#advance();
    const cst = this.#node('BuiltinVar', token.span.start, [this.#leaf(token)]);
    return {
      cst,
      ast: {
        kind: 'BuiltinVar',
        id: this.#ids.next('ast'),
        span: token.span,
        name: token.kind === 'KW_FRAME' ? 'frame' : 'time',
      },
    };
  }

  parseCallArgs(): { ast: Expression[]; cst: CstNode } {
    const start = this.#mark();
    const children: CstChild[] = [];
    const args: Expression[] = [];
    if (this.#at('LPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', 'Expected "(" before the argument list');
    if (!this.#at('RPAREN')) {
      for (;;) {
        const expression = this.parseExpression();
        args.push(expression.ast);
        children.push(expression.cst);
        if (this.#at('COMMA')) {
          children.push(this.#leaf(this.#advance()));
          continue;
        }
        break;
      }
    }
    if (this.#at('RPAREN')) children.push(this.#leaf(this.#advance()));
    else this.#error('SYN001', 'Expected ")" after the argument list');
    return { ast: args, cst: this.#node('ArgListOpt', start, children) };
  }

  makeCall(token: Token, args: Expression[], builtin: boolean, span: Span): Call {
    return {
      kind: 'Call',
      id: this.#ids.next('ast'),
      span,
      name: token.lexeme,
      args,
      builtin,
    };
  }
}

export function parse(lexed: LexResult, source: string, options?: ParserOptions): ParseResult {
  return new Parser(lexed, source, options).parse();
}
