/**
 * Machine-readable production registry for the PixelCraft grammar.
 *
 * The registry is the single source for the generated BNF and for the Grammar
 * Lab analyses (FIRST/FOLLOW, LL(1), LR family). The recursive-descent parser
 * mirrors these rules; a test checks that every terminal used by the parser is
 * declared here.
 */

export type SymbolKind = 'terminal' | 'nonterminal';

export interface GrammarSymbol {
  kind: SymbolKind;
  name: string;
}

export interface Production {
  id: number;
  lhs: string;
  rhs: GrammarSymbol[];
  /** Human-readable EBNF origin, used by the grammar page. */
  origin: string;
}

export const START_SYMBOL = 'Program';

const t = (name: string): GrammarSymbol => ({ kind: 'terminal', name });
const nt = (name: string): GrammarSymbol => ({ kind: 'nonterminal', name });

type Alternative = GrammarSymbol[];

const RULES: Record<string, { origin: string; alternatives: Alternative[] }> = {
  Program: {
    origin: 'Program = { Item } EOF',
    alternatives: [[nt('ItemList'), t('EOF')]],
  },
  ItemList: {
    origin: 'ItemList = Item { Item } | ε',
    alternatives: [[nt('Item'), nt('ItemList')], []],
  },
  Item: {
    origin: 'Item = FunctionDecl | RenderBlock | Statement',
    alternatives: [[nt('FunctionDecl')], [nt('RenderBlock')], [nt('Statement')]],
  },
  FunctionDecl: {
    origin: 'fn IDENT ( [ ParamList ] ) [ : ReturnType ] Block',
    alternatives: [
      [
        t('KW_FN'), t('IDENT'), t('LPAREN'), nt('ParamListOpt'), t('RPAREN'),
        nt('ReturnTypeOpt'), nt('Block'),
      ],
    ],
  },
  ParamListOpt: {
    origin: '[ ParamList ]',
    alternatives: [[nt('ParamList')], []],
  },
  ParamList: {
    origin: 'Param { , Param }',
    alternatives: [[nt('Param'), nt('ParamListTail')]],
  },
  ParamListTail: {
    origin: '{ , Param }',
    alternatives: [[t('COMMA'), nt('Param'), nt('ParamListTail')], []],
  },
  Param: {
    origin: 'IDENT : ValueType',
    alternatives: [[t('IDENT'), t('COLON'), nt('ValueType')]],
  },
  ReturnTypeOpt: {
    origin: '[ : ReturnType ]',
    alternatives: [[t('COLON'), nt('ReturnType')], []],
  },
  ReturnType: {
    origin: 'void | ValueType',
    alternatives: [[t('KW_VOID')], [nt('ValueType')]],
  },
  ValueType: {
    origin: 'int | float | string | bool | color',
    alternatives: [
      [t('KW_INT')], [t('KW_FLOAT')], [t('KW_STRING')], [t('KW_BOOL')], [t('KW_COLOR')],
    ],
  },
  RenderBlock: {
    origin: 'on_render Block',
    alternatives: [[t('KW_ON_RENDER'), nt('Block')]],
  },
  Block: {
    origin: '{ { Statement } }',
    alternatives: [[t('LBRACE'), nt('StatementList'), t('RBRACE')]],
  },
  StatementList: {
    origin: '{ Statement }',
    alternatives: [[nt('Statement'), nt('StatementList')], []],
  },
  Statement: {
    origin: 'VarDecl | IdentStmt | ReadonlyAssign | BuiltinStmt | IfStmt | WhileStmt | ForStmt | SwitchStmt | TryStmt | ThrowStmt | ReturnStmt | BreakStmt | ContinueStmt | Block',
    alternatives: [
      [nt('VarDecl')], [nt('IdentStmt')], [nt('ReadonlyAssign')], [nt('BuiltinStmt')],
      [nt('IfStmt')], [nt('WhileStmt')], [nt('ForStmt')], [nt('SwitchStmt')],
      [nt('TryStmt')], [nt('ThrowStmt')], [nt('ReturnStmt')], [nt('BreakStmt')],
      [nt('ContinueStmt')], [nt('Block')],
    ],
  },
  VarDecl: {
    origin: '(let | const) IDENT : ValueType = Expression ;',
    alternatives: [
      [t('KW_LET'), t('IDENT'), t('COLON'), nt('ValueType'), t('ASSIGN'), nt('Expression'), t('SEMI')],
      [t('KW_CONST'), t('IDENT'), t('COLON'), nt('ValueType'), t('ASSIGN'), nt('Expression'), t('SEMI')],
    ],
  },
  IdentStmt: {
    origin: 'IDENT ( AssignOp Expression | ( [ ArgList ] ) ) ;',
    alternatives: [
      [t('IDENT'), nt('AssignOp'), nt('Expression'), t('SEMI')],
      [t('IDENT'), t('LPAREN'), nt('ArgListOpt'), t('RPAREN'), t('SEMI')],
    ],
  },
  AssignOp: {
    origin: '= | += | -=',
    alternatives: [[t('ASSIGN')], [t('PLUS_ASSIGN')], [t('MINUS_ASSIGN')]],
  },
  ArgListOpt: {
    origin: '[ ArgList ]',
    alternatives: [[nt('ArgList')], []],
  },
  ArgList: {
    origin: 'Expression { , Expression }',
    alternatives: [[nt('Expression'), nt('ArgListTail')]],
  },
  ArgListTail: {
    origin: '{ , Expression }',
    alternatives: [[t('COMMA'), nt('Expression'), nt('ArgListTail')], []],
  },
  ReadonlyAssign: {
    origin: 'BuiltinVar AssignOp Expression ;',
    alternatives: [[nt('BuiltinVar'), nt('AssignOp'), nt('Expression'), t('SEMI')]],
  },
  BuiltinVar: {
    origin: 'frame | time',
    alternatives: [[t('KW_FRAME')], [t('KW_TIME')]],
  },
  BuiltinStmt: {
    origin: 'BuiltinProc ( [ ArgList ] ) ;',
    alternatives: [[nt('BuiltinProc'), t('LPAREN'), nt('ArgListOpt'), t('RPAREN'), t('SEMI')]],
  },
  BuiltinProc: {
    origin: 'canvas | draw_rect | draw_circle | draw_line | draw_pixel | draw_text | clear | print',
    alternatives: [
      [t('KW_CANVAS')], [t('KW_DRAW_RECT')], [t('KW_DRAW_CIRCLE')], [t('KW_DRAW_LINE')],
      [t('KW_DRAW_PIXEL')], [t('KW_DRAW_TEXT')], [t('KW_CLEAR')], [t('KW_PRINT')],
    ],
  },
  IfStmt: {
    origin: 'if ( Expression ) Block [ else ( IfStmt | Block ) ]',
    alternatives: [[t('KW_IF'), t('LPAREN'), nt('Expression'), t('RPAREN'), nt('Block'), nt('ElseOpt')]],
  },
  ElseOpt: {
    origin: '[ else ( IfStmt | Block ) ]',
    alternatives: [[t('KW_ELSE'), nt('ElseBody')], []],
  },
  ElseBody: {
    origin: 'IfStmt | Block',
    alternatives: [[nt('IfStmt')], [nt('Block')]],
  },
  WhileStmt: {
    origin: 'while ( Expression ) Block',
    alternatives: [[t('KW_WHILE'), t('LPAREN'), nt('Expression'), t('RPAREN'), nt('Block')]],
  },
  ForStmt: {
    origin: 'for ( ForInit ; Expression ; ForUpdate ) Block',
    alternatives: [
      [
        t('KW_FOR'), t('LPAREN'), nt('ForInit'), t('SEMI'), nt('Expression'),
        t('SEMI'), nt('ForUpdate'), t('RPAREN'), nt('Block'),
      ],
    ],
  },
  ForInit: {
    origin: 'let IDENT : ValueType = Expression | ForUpdate',
    alternatives: [
      [t('KW_LET'), t('IDENT'), t('COLON'), nt('ValueType'), t('ASSIGN'), nt('Expression')],
      [nt('ForUpdate')],
    ],
  },
  ForUpdate: {
    origin: '( IDENT | BuiltinVar ) AssignOp Expression',
    alternatives: [
      [t('IDENT'), nt('AssignOp'), nt('Expression')],
      [nt('BuiltinVar'), nt('AssignOp'), nt('Expression')],
    ],
  },
  SwitchStmt: {
    origin: 'switch ( Expression ) { { CaseArm } [ DefaultArm ] }',
    alternatives: [
      [t('KW_SWITCH'), t('LPAREN'), nt('Expression'), t('RPAREN'), t('LBRACE'), nt('CaseArms'), nt('DefaultOpt'), t('RBRACE')],
    ],
  },
  CaseArms: {
    origin: '{ CaseArm }',
    alternatives: [[nt('CaseArm'), nt('CaseArms')], []],
  },
  CaseArm: {
    origin: 'case CaseLabel : Block',
    alternatives: [[t('KW_CASE'), nt('CaseLabel'), t('COLON'), nt('Block')]],
  },
  CaseLabel: {
    origin: '( - )? INT_LIT | STRING_LIT',
    alternatives: [
      [t('MINUS'), t('INT_LIT')], [t('INT_LIT')], [t('STRING_LIT')],
    ],
  },
  DefaultOpt: {
    origin: '[ DefaultArm ]',
    alternatives: [[nt('DefaultArm')], []],
  },
  DefaultArm: {
    origin: 'default : Block',
    alternatives: [[t('KW_DEFAULT'), t('COLON'), nt('Block')]],
  },
  TryStmt: {
    origin: 'try Block catch ( IDENT ) Block',
    alternatives: [
      [t('KW_TRY'), nt('Block'), t('KW_CATCH'), t('LPAREN'), t('IDENT'), t('RPAREN'), nt('Block')],
    ],
  },
  ThrowStmt: {
    origin: 'throw Expression ;',
    alternatives: [[t('KW_THROW'), nt('Expression'), t('SEMI')]],
  },
  ReturnStmt: {
    origin: 'return [ Expression ] ;',
    alternatives: [[t('KW_RETURN'), nt('ExpressionOpt'), t('SEMI')]],
  },
  ExpressionOpt: {
    origin: '[ Expression ]',
    alternatives: [[nt('Expression')], []],
  },
  BreakStmt: { origin: 'break ;', alternatives: [[t('KW_BREAK'), t('SEMI')]] },
  ContinueStmt: { origin: 'continue ;', alternatives: [[t('KW_CONTINUE'), t('SEMI')]] },

  Expression: { origin: 'LogicalOr', alternatives: [[nt('LogicalOr')]] },
  LogicalOr: {
    origin: 'LogicalAnd { || LogicalAnd }',
    alternatives: [[nt('LogicalAnd'), nt('OrTail')]],
  },
  OrTail: { origin: '{ || LogicalAnd }', alternatives: [[t('OR'), nt('LogicalAnd'), nt('OrTail')], []] },
  LogicalAnd: {
    origin: 'Equality { && Equality }',
    alternatives: [[nt('Equality'), nt('AndTail')]],
  },
  AndTail: { origin: '{ && Equality }', alternatives: [[t('AND'), nt('Equality'), nt('AndTail')], []] },
  Equality: {
    origin: 'Relational { ( == | != ) Relational }',
    alternatives: [[nt('Relational'), nt('EqualityTail')]],
  },
  EqualityTail: {
    origin: '{ ( == | != ) Relational }',
    alternatives: [[t('EQ'), nt('Relational'), nt('EqualityTail')], [t('NEQ'), nt('Relational'), nt('EqualityTail')], []],
  },
  Relational: {
    origin: 'Additive { ( < | <= | > | >= ) Additive }',
    alternatives: [[nt('Additive'), nt('RelationalTail')]],
  },
  RelationalTail: {
    origin: '{ ( < | <= | > | >= ) Additive }',
    alternatives: [
      [t('LT'), nt('Additive'), nt('RelationalTail')],
      [t('LE'), nt('Additive'), nt('RelationalTail')],
      [t('GT'), nt('Additive'), nt('RelationalTail')],
      [t('GE'), nt('Additive'), nt('RelationalTail')],
      [],
    ],
  },
  Additive: {
    origin: 'Multiplicative { ( + | - ) Multiplicative }',
    alternatives: [[nt('Multiplicative'), nt('AdditiveTail')]],
  },
  AdditiveTail: {
    origin: '{ ( + | - ) Multiplicative }',
    alternatives: [[t('PLUS'), nt('Multiplicative'), nt('AdditiveTail')], [t('MINUS'), nt('Multiplicative'), nt('AdditiveTail')], []],
  },
  Multiplicative: {
    origin: 'Unary { ( * | / | % ) Unary }',
    alternatives: [[nt('Unary'), nt('MultiplicativeTail')]],
  },
  MultiplicativeTail: {
    origin: '{ ( * | / | % ) Unary }',
    alternatives: [
      [t('STAR'), nt('Unary'), nt('MultiplicativeTail')],
      [t('SLASH'), nt('Unary'), nt('MultiplicativeTail')],
      [t('PERCENT'), nt('Unary'), nt('MultiplicativeTail')],
      [],
    ],
  },
  Unary: {
    origin: '( ! | - ) Unary | Primary',
    alternatives: [[t('NOT'), nt('Unary')], [t('MINUS'), nt('Unary')], [nt('Primary')]],
  },
  Primary: {
    origin: 'INT_LIT | FLOAT_LIT | STRING_LIT | true | false | BuiltinVar | IDENT [ ( [ ArgList ] ) ] | ColorFn | ( Expression )',
    alternatives: [
      [t('INT_LIT')], [t('FLOAT_LIT')], [t('STRING_LIT')], [t('KW_TRUE')], [t('KW_FALSE')],
      [nt('BuiltinVar')], [t('IDENT'), nt('CallOpt')], [nt('ColorFn')],
      [t('LPAREN'), nt('Expression'), t('RPAREN')],
    ],
  },
  CallOpt: {
    origin: '[ ( [ ArgList ] ) ]',
    alternatives: [[t('LPAREN'), nt('ArgListOpt'), t('RPAREN')], []],
  },
  ColorFn: {
    origin: '( rgb | rgba ) ( [ ArgList ] )',
    alternatives: [[t('KW_RGB'), t('LPAREN'), nt('ArgListOpt'), t('RPAREN')], [t('KW_RGBA'), t('LPAREN'), nt('ArgListOpt'), t('RPAREN')]],
  },
};

/** Token-kind spelling mapped to the display terminal used in the report. */
export const TERMINAL_DISPLAY: Readonly<Record<string, string>> = {
  KW_LET: 'let', KW_CONST: 'const', KW_FN: 'fn', KW_RETURN: 'return',
  KW_INT: 'int', KW_FLOAT: 'float', KW_STRING: 'string', KW_BOOL: 'bool',
  KW_COLOR: 'color', KW_VOID: 'void', KW_IF: 'if', KW_ELSE: 'else',
  KW_SWITCH: 'switch', KW_CASE: 'case', KW_DEFAULT: 'default',
  KW_WHILE: 'while', KW_FOR: 'for', KW_BREAK: 'break', KW_CONTINUE: 'continue',
  KW_TRY: 'try', KW_CATCH: 'catch', KW_THROW: 'throw', KW_TRUE: 'true',
  KW_FALSE: 'false', KW_DRAW_RECT: 'draw_rect', KW_DRAW_CIRCLE: 'draw_circle',
  KW_DRAW_LINE: 'draw_line', KW_DRAW_PIXEL: 'draw_pixel', KW_DRAW_TEXT: 'draw_text',
  KW_CLEAR: 'clear', KW_RGB: 'rgb', KW_RGBA: 'rgba', KW_CANVAS: 'canvas',
  KW_ON_RENDER: 'on_render', KW_PRINT: 'print', KW_FRAME: 'frame', KW_TIME: 'time',
  IDENT: 'ID', INT_LIT: 'INT', FLOAT_LIT: 'FLOAT', STRING_LIT: 'STRING',
  PLUS: '+', MINUS: '-', STAR: '*', SLASH: '/', PERCENT: '%',
  EQ: '==', NEQ: '!=', LT: '<', LE: '<=', GT: '>', GE: '>=',
  AND: '&&', OR: '||', NOT: '!', ASSIGN: '=', PLUS_ASSIGN: '+=',
  MINUS_ASSIGN: '-=', LPAREN: '(', RPAREN: ')', LBRACE: '{', RBRACE: '}',
  COMMA: ',', SEMI: ';', COLON: ':', EOF: '$',
};

export const PRODUCTIONS: readonly Production[] = Object.entries(RULES).flatMap(
  ([lhs, rule]) =>
    rule.alternatives.map((rhs) => ({
      id: 0,
      lhs,
      rhs,
      origin: rule.origin,
    })),
).map((production, index) => ({ ...production, id: index }));

export const NONTERMINALS: readonly string[] = Object.keys(RULES);

export const TERMINALS: readonly string[] = [
  ...new Set(
    PRODUCTIONS.flatMap((production) =>
      production.rhs.filter((symbol) => symbol.kind === 'terminal').map((symbol) => symbol.name),
    ),
  ),
].sort();

export function productionsFor(lhs: string): Production[] {
  return PRODUCTIONS.filter((production) => production.lhs === lhs);
}

export function symbolName(symbol: GrammarSymbol): string {
  if (symbol.kind === 'nonterminal') return symbol.name;
  return TERMINAL_DISPLAY[symbol.name] ?? symbol.name;
}

/** BNF text generated from the registry, one production per line. */
export function bnfText(): string {
  return PRODUCTIONS.map((production) => {
    const rhs = production.rhs.map(symbolName).join(' ') || 'ε';
    return `${String(production.id).padStart(2, '0')}  ${production.lhs} → ${rhs}`;
  }).join('\n');
}

export const EBNF_TEXT = `Program        = { Item } EOF ;
Item           = FunctionDecl | RenderBlock | Statement ;
FunctionDecl   = "fn" IDENT "(" [ ParamList ] ")" [ ":" ReturnType ] Block ;
ParamList      = Param { "," Param } ;
Param          = IDENT ":" ValueType ;
ReturnType     = "void" | ValueType ;
ValueType      = "int" | "float" | "string" | "bool" | "color" ;
RenderBlock    = "on_render" Block ;
Block          = "{" { Statement } "}" ;
Statement      = VarDecl | IdentStmt | ReadonlyAssign | BuiltinStmt | IfStmt
               | WhileStmt | ForStmt | SwitchStmt | TryStmt | ThrowStmt
               | ReturnStmt | BreakStmt | ContinueStmt | Block ;
VarDecl        = ("let" | "const") IDENT ":" ValueType "=" Expression ";" ;
IdentStmt      = IDENT (AssignOp Expression | "(" [ ArgList ] ")") ";" ;
ReadonlyAssign = BuiltinVar AssignOp Expression ";" ;
BuiltinStmt    = BuiltinProc "(" [ ArgList ] ")" ";" ;
BuiltinProc    = "canvas" | "draw_rect" | "draw_circle" | "draw_line"
               | "draw_pixel" | "draw_text" | "clear" | "print" ;
BuiltinVar     = "frame" | "time" ;
IfStmt         = "if" "(" Expression ")" Block [ "else" (IfStmt | Block) ] ;
WhileStmt      = "while" "(" Expression ")" Block ;
ForStmt        = "for" "(" ForInit ";" Expression ";" ForUpdate ")" Block ;
ForInit        = "let" IDENT ":" ValueType "=" Expression | ForUpdate ;
ForUpdate      = (IDENT | BuiltinVar) AssignOp Expression ;
SwitchStmt     = "switch" "(" Expression ")" "{" { CaseArm } [ DefaultArm ] "}" ;
CaseArm        = "case" CaseLabel ":" Block ;
CaseLabel      = [ "-" ] INT_LIT | STRING_LIT ;
DefaultArm     = "default" ":" Block ;
TryStmt        = "try" Block "catch" "(" IDENT ")" Block ;
ThrowStmt      = "throw" Expression ";" ;
ReturnStmt     = "return" [ Expression ] ";" ;
BreakStmt      = "break" ";" ;
ContinueStmt   = "continue" ";" ;
AssignOp       = "=" | "+=" | "-=" ;
Expression     = LogicalOr ;
LogicalOr      = LogicalAnd { "||" LogicalAnd } ;
LogicalAnd     = Equality { "&&" Equality } ;
Equality       = Relational { ( "==" | "!=" ) Relational } ;
Relational     = Additive { ( "<" | "<=" | ">" | ">=" ) Additive } ;
Additive       = Multiplicative { ( "+" | "-" ) Multiplicative } ;
Multiplicative = Unary { ( "*" | "/" | "%" ) Unary } ;
Unary          = ( "!" | "-" ) Unary | Primary ;
Primary        = INT_LIT | FLOAT_LIT | STRING_LIT | "true" | "false"
               | BuiltinVar | IDENT [ "(" [ ArgList ] ")" ] | ColorFn
               | "(" Expression ")" ;
ColorFn        = ( "rgb" | "rgba" ) "(" [ ArgList ] ")" ;`;

/** Parseable BNF text for the Grammar Lab, generated from the registry. */
export function languageGrammarText(): string {
  const byLhs = new Map<string, string[]>();
  for (const production of PRODUCTIONS) {
    const rhs =
      production.rhs.length === 0
        ? 'ε'
        : production.rhs
            .map((symbol) => {
              if (symbol.kind === 'nonterminal') return symbol.name;
              const display = TERMINAL_DISPLAY[symbol.name] ?? symbol.name;
              return `'${display}'`;
            })
            .join(' ');
    const alternatives = byLhs.get(production.lhs) ?? [];
    alternatives.push(rhs);
    byLhs.set(production.lhs, alternatives);
  }
  return [...byLhs.entries()]
    .map(([lhs, alternatives]) => `${lhs} -> ${alternatives.join(' | ')}`)
    .join('\n');
}

/** Map real scanner tokens to Grammar Lab terminal names for the language grammar. */
export function tokensToGrammarInput(tokens: readonly { kind: string }[]): string {
  return tokens
    .filter((token) => token.kind !== 'EOF' && token.kind !== 'WS' && token.kind !== 'COMMENT')
    .map((token) => TERMINAL_DISPLAY[token.kind] ?? token.kind)
    .join(' ');
}
