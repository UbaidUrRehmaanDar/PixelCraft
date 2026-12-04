# PixelCraft Compiler Studio
## Standalone master implementation plan — assembly-first edition

**Version:** 2.0 (proposed implementation baseline) · **Date:** 4 December 2026  
**Project:** Compiler Construction / Programming-Based Learning (PBL)  
**Audience:** Any implementation agent, developer, teammate or evaluator, including one with no previous conversation context.  
**Status:** Plan, not a report of completed implementation. An existing implementation has reportedly started; its repository, branch, tests and actual code were not supplied for this revision. Phase 0 is therefore a mandatory discovery and migration gate. Do not assume any file or feature exists merely because it appears below.

**Revision note (4 December 2026):** the repository was checked and is **empty**, so Phase 0 is a **greenfield baseline bootstrap**, not a migration (ADR-001). Gap decisions are closed in `docs/decisions.md`; the `.pasm` contract is in `docs/isa.md` (PROVISIONAL pending teacher Q1), interfaces in `docs/contracts.md`, diagnostic codes in `docs/diagnostic-registry.md`, limits/CSP/offline in `docs/runtime-and-limits.md`, and the 30-requirement/W1–W16 matrix in `docs/requirements-traceability.md`. Where this file and those decisions disagree, the ADR wins until the teacher answers.

---

## 0. Read this first: mission, precedence and non-negotiable requirements

Build an offline-capable educational compiler IDE named **PixelCraft Compiler Studio**, implementing a custom statically typed C-like DSL for 2D graphics and animation. A student can enter `.pxl` code, compile it through genuine compiler phases, inspect each intermediate representation and algorithm, generate assembly, translate that assembly to JavaScript, and see the output drawn on an HTML5 Canvas. The teacher must be able to ask for a token, a DFA path, FIRST/FOLLOW, an LR state, a symbol-table entry, a type rule, an optimization, an activation record, an assembly instruction or a runtime error and receive concrete evidence from the current compilation with a few clicks.

### 0.1 Source decisions and precedence

This plan incorporates three supplied documents: `PixelCraft_Spec (2).md` (locked v1.0, 5 October 2026, 29 sections); `PixelCraft_Language_Document (1).docx` (five-page language description, 37 keywords); `PixelCraft Compiler Studio – Implementation Plan.md` (v1.0, 4 December 2026, through §5.5). The latest user requirement is that assembly is mandatory and **must precede JS or any other execution target**. The original plan's direct AST-to-JS production path is superseded; its lexer, syntax, semantics, runtime, UI, CLI and test intentions are retained. The 37-keyword language and TypeScript/browser architecture from the newer documents supersede the old Python/31-keyword baseline. Do not modify unrelated behavior without recording a decision. This document contains the consolidated implementation contract; append an accepted change-log entry to the project's existing language spec before implementing changes. The original locked spec remains historical evidence, not a competing implementation target.

**Teacher clarification gate:** The teacher's exact assembly ISA, assembly syntax, register convention, and sample lecture tables were not provided. The proposed default is a real, executable, documented **PixelCraft Virtual Assembly (PCASM)** register machine, with an assembler and JS translator. It is not native x86, MIPS or ARM and must never be advertised as such. Ask the teacher to accept the virtual ISA, or identify the mandated architecture. If native/standard assembly is mandatory, use the alternate target strategy in §11.10; do not present PCASM as satisfying an unconfirmed native requirement. Likewise, the original request says LLR, while the supplied course plan says LALR; implement LALR(1), record that interpretation, and verify terminology against the actual course material. Do not claim exact teacher-style matching until sample solved questions are available.

### 0.2 Required end-state

```text
PixelCraft source (.pxl)
  -> lexical analysis (actual DFA transitions, tokens, lexical diagnostics)
  -> syntax analysis (recursive descent, CST/parse tree, AST)
  -> semantic analysis (symbols, scopes, type checking, SDD, control flow)
  -> intermediate code generation (typed TAC, CFG, backpatching)
  -> machine-independent code optimization (constant folding and safe IR passes)
  -> target analysis (liveness, register allocation, stack/frame layout)
  -> target code generation (PCASM assembly text .pasm)
  -> assembler (parse + validate + resolve labels -> assembled instruction program)
  -> assembly-to-JavaScript translation (.js, derived ONLY from assembled program)
  -> runtime execution / HTML export -> Canvas graphics and animation
```

The educational parser suite and Grammar Lab run on the real lexer tokens or separate grammar/input presets, not on invented traces. They need not all accept the PixelCraft grammar. The native production parser remains recursive descent; a parser conflict is a real, useful result and is not a reason to change the language silently. CST, AST, SDD, symbol table, TAC, assembly and execution must have distinct meanings. An optional historical AST-to-JS backend may remain temporarily as a **reference oracle** for regression tests only. The Run/Export production actions must not call it or silently fall back to it. If assembly fails, execution is blocked.

**Hard completion requirements:** all original R1–R18 are retained, with assembly, assembly validation and assembly-to-JS elevated to release blockers. Every phase must have actual implementations, artifacts, traces, diagnostics, accessible UI and tests. The release is not complete if a screen is populated with hard-coded algorithm results. Optional polish can be deferred; mandatory compiler stages cannot.

### 0.3 Priority and delivery rules

- **M (mandatory release gate):** working language, all production compiler phases, all requested parser algorithms and grammar utilities, real assembly path, dashboard, DFA per line and master DFA, symbols/errors, SDD/ICG/target analysis, offline execution, teacher evaluation suite.
- **E (mandatory educational demonstration):** topics that need a faithful runnable lab even when not generally safe/applicable to the production language (e.g. binary-to-decimal SDD, loop jamming, machine idioms). They must return real computed results on eligible inputs, and clearly label limitations. Production application is not mandatory for every optimization.
- **P (polish/stretch):** optional extra architectures, graph animation embellishments, additional export formats beyond required ones, complex optimization beyond documented safe subset.
- Finish gates in dependency order. At each gate, merge small changes, preserve existing passing tests, and keep the app runnable. No destructive rewrite merely to match proposed folders. Never hide failures with placeholders, fake counts or screenshots.

## 1. Phase 0 — audit, protect and migrate the started implementation [M]

**Objective:** Find out what is really implemented before making any architectural change. This phase is a deliverable, not a request to start from scratch.

1. Locate repository root from actual working directory; inspect README, package manifest, lockfile, TS config, Vite config, source tree, tests, existing docs, git branch/status/diff/log. Do not discard uncommitted work, overwrite existing files blindly, run `git reset --hard`, or install competing package managers. Use current package manager and conventions.
2. Execute documented existing build, typecheck, test, lint and run commands where available. Record actual commands, exit status, failures and relevant screenshots, not guessed results. If dependencies missing, restore via existing lockfile and report environment limitations.
3. Map existing modules to this plan by function, not directory name. Identify tokens/keywords, DFA implementation, grammar, AST, semantic rules, source spans, current codegen/runtime, UI views, state management, tests, export paths. Inspect existing assembly/TAC if any; classify functional, partial, mocked, absent, incompatible. Search Run/export calls for direct AST JS dependencies. Identify existing grammar fixtures and teacher conventions. Preserve all useful UI and compiler work.
4. Produce `docs/implementation-audit.md`: inventory (feature, actual file/symbol, status, evidence, planned action), compatibility risks, baseline test results, migration sequence, open teacher questions and decisions. Produce `docs/requirements-traceability.md` mapping R1–R18 and new assembly gates to actual code and tests. Update `docs/decisions.md` with ADRs: TS, 37 words, source span conventions, assembly ISA, primary parser, runtime strategy, and version changes. Keep original docs and change history.
5. If the old AST-to-JS compiler works, isolate it behind a `referenceBackend` test-only adapter. Snapshot representative programs, diagnostics, normalized Canvas command logs and print output. Keep compatibility exports/wrappers as needed; then add TAC/assembly stages incrementally. During migration, old functionality may be exposed only in a clearly named legacy preview; never label it final assembly pipeline. Remove from production once new path passes equivalence tests.
6. If the implementation differs from this proposed layout, extend existing modules rather than creating duplicate competing cores. Add adapters and migrate call sites with tests. Keep public interfaces stable where practical. If an actual conflicting language decision is already implemented, document it and resolve against the user-approved rules; do not silently change it. Do not assume files mentioned here have been created.

**Frontend deliverable:** existing dashboard preserved; add or update a developer-only phase/coverage inventory with actual statuses if useful (not a mandatory student feature). No fake successful compilation.

**Gate G0:** Audit file + migration plan + reproducible baseline + decisions/open issues. If ISA is not confirmed, proceed with portable front/middle-end and isolate proposed PCASM target behind an interface; explicitly mark acceptance pending.

---

## 2. Consolidated language contract (authoritative defaults for Phases 1–12)

### 2.1 Language and execution

- Name PixelCraft, `.pxl` source UTF-8, case sensitive; C-like syntax. Explicit static types, no inference; declarations initialized. Top-level statements execute once in source order. Canvas defaults to 800 × 600, can be configured once by `canvas(w,h)` as a top-level statement, both literal ints 1..4096. Canvas metadata is extracted before execution, not a drawing operation. `on_render` optional, only once at top level; executes after initialization, fixed simulation step 1/60 s. Global state persists, render locals recreated each tick. No implicit clearing. `frame` starts at 0 and increments after each completed render tick; `time=frame/60`; both zero in initialization and read-only. Use accumulator with limited catch-up; do not promise exact wall-clock ticks during throttling. No render block means static output retained.
- Scope: globals; functions and their parameters share the outer body scope; every other brace block makes a scope; for initializer has its own scope with nested body; catch binding and catch body's outermost block share scope; cases each have distinct block scope. Declare before use; initializer evaluated before declaration (can resolve an outer symbol with same name); duplicate same-scope declaration invalid; shadowing allowed; unique SymbolId resolves every reference. Functions top-level, return type optional (void), direct recursion allowed, no forward calls/mutual recursion. Function may access globals declared earlier; `on_render` may reference earlier declarations only. Parameters mutable; no first-class functions.
- `break`/`continue` apply to nearest loop, including when nested in a switch (switch automatically exits its selected arm; explicit break outside a loop remains invalid). `continue` in for targets update; in while targets condition. `return` only inside functions. No nested functions/on_render; no return in render. Non-void functions must not fall through. Use conservative CFG-based completion analysis, treating throw as abrupt completion and loops as potentially exiting unless proven otherwise; avoid rejecting an early unconditional return just because unreachable statements follow.
- Non-goals: arrays, classes, objects, pointers, casts, modules, type inference, mouse input, 3D, native OS access, network, arbitrary JS, multi-canvas, closures, mutual recursion. Keep educational labs separate from language feature creep.

### 2.2 All 37 reserved words (single registry)

Implement `data/keywords.json` or existing equivalent; each record has spelling, token (`KW_` + uppercase spelling), category, meaning, syntax, minimal valid contextual example, grammar rule, docs anchor. Use the exact registry in lexer lookup, keyword DFA/trie, editor autocomplete/highlight/tooltips, homepage and tests. Count must be exactly 37. `else if` is two keywords, not one.

| Category | Word | Meaning / sample syntax |
|---|---|---|
| Declaration | `let` | mutable declaration: `let x : int = 1;` |
| Declaration | `const` | immutable binding: `const n : int = 10;` |
| Declaration | `fn` | function: `fn f(a : int) : int { return a; }` |
| Declaration | `return` | exit function: `return a;` or `return;` |
| Type | `int` | whole-number type: `let a : int = 1;` |
| Type | `float` | floating number: `let a : float = 1.5;` |
| Type | `string` | text: `let s : string = "hi";` |
| Type | `bool` | Boolean: `let b : bool = true;` |
| Type | `color` | color: `let c : color = "#f00";` |
| Type | `void` | no returned value: `fn f() : void { return; }` |
| Selection | `if` | conditional block: `if (true) { }` |
| Selection | `else` | alternate or else-if: `if (false) { } else { }` |
| Selection | `switch` | multi-way selection: `switch (x) { case 1: { } }` |
| Selection | `case` | constant label: `case 1: { }` within switch |
| Selection | `default` | unmatched arm: `default: { }` within switch |
| Loop/jump | `while` | repeat: `while (false) { }` |
| Loop/jump | `for` | repeat with update: `for (let i:int=0; i<3; i+=1) { }` |
| Loop/jump | `break` | leave nearest loop: `while (true) { break; }` |
| Loop/jump | `continue` | next iteration: `for (let i:int=0; i<1; i+=1) { continue; }` |
| Exception | `try` | protected block: `try { throw "oops"; } catch (err) { print(err); }` |
| Exception | `catch` | catch string message: `catch (err) { print(err); }` following try |
| Exception | `throw` | raise string message: `throw "oops";` |
| Boolean | `true` | true literal: `let b : bool = true;` |
| Boolean | `false` | false literal: `let b : bool = false;` |
| Graphics | `draw_rect` | `draw_rect(10,10,40,30,"#f00");` |
| Graphics | `draw_circle` | `draw_circle(80,80,15,"#f00");` |
| Graphics | `draw_line` | `draw_line(0,0,80,80,"#f00");` |
| Graphics | `draw_pixel` | `draw_pixel(10,10,"#fff");` |
| Graphics | `draw_text` | `draw_text("Hi",10,10,"#fff");` |
| Graphics | `clear` | `clear();` |
| Color | `rgb` | `let c:color=rgb(255,0,0);` |
| Color | `rgba` | `let c:color=rgba(255,0,0,0.5);` |
| Program | `canvas` | `canvas(800,600);` |
| Program | `on_render` | `on_render { clear(); }` |
| Utility | `print` | `print("Hello");` |
| Built-in | `frame` | read-only int: `print(frame);` |
| Built-in | `time` | read-only float: `print(time);` |

### 2.3 Lexical contract

| Class | Recognition |
|---|---|
| Identifier | `[A-Za-z_][A-Za-z0-9_]*`; longest match then keyword lookup |
| Int literal | `[0-9]+`, decimal 0..2147483647; unary minus is separate |
| Float literal | `[0-9]+\.[0-9]+`, no leading/trailing dot or exponent; finite representable number (proposed validation for overflow) |
| String literal | double quotes, no raw newline; escapes only `\n`, `\t`, `\"`, `\\`; Unicode allowed in strings/comments |
| Comment | `//` to end-of-line; no block comments |
| Whitespace | space, tab, CR, LF; skip in parser stream, retain trivia traces |
| Arithmetic | `+ - * / %` |
| Relational | `== != < <= > >=` |
| Logical | `&& || !` |
| Assignment | `= += -=` |
| Delimiters | `(` `)` `{` `}` `,` `;` `:`; quotes belong to strings, slash pairs to comments |
| EOF | one zero-width synthetic token |

Token kinds: all keyword kinds plus `IDENT INT_LIT FLOAT_LIT STRING_LIT PLUS MINUS STAR SLASH PERCENT EQ NEQ LT LE GT GE AND OR NOT ASSIGN PLUS_ASSIGN MINUS_ASSIGN LPAREN RPAREN LBRACE RBRACE COMMA SEMI COLON EOF`. Keep names compatible with started implementation via adapters. Store raw lexeme, decoded value or null, token ID, span. Reject unknown chars, lone `&`/`|`, invalid number suffixes (e.g. `12abc`), trailing decimal dot, oversized integer, invalid escapes and unclosed string. ASCII outside strings/comments. Use maximal munch and error-specific states, not partial acceptance of malformed numbers. See Phase 2 for exact trace design.

### 2.4 Type and operator contract

Types `int`, `float`, `string`, `bool`, `color`, `void`; void only function return. Internal error type suppresses cascades, never valid runtime type. Assignable if same type, int-to-float widening, or valid hex string **literal** in expected color context; normalize `#F00` -> `#ff0000`; exactly 3, 6 or 8 hex digits, preserve alpha. No implicit conversion from string variable to color, float to int, bool to number, color to string. Colors have no operators, even equality. `print` accepts any value type except void. Numeric types compile to IEEE-754 JS Number semantics; no 32-bit overflow emulation, values beyond safe integer range may lose precision. `%` remainder sign follows dividend; `/` always float. Legacy nonconstant zero division/modulo produces IEEE Infinity/NaN (not an automatic language throw); do not change without approval. Reject constant-zero divisors in semantic validation regardless of optimization setting (including `x/(5-5)`), preserving the legacy policy of rejecting statically known zero even in unreachable expressions. Numeric operation behavior, including negative zero, must agree across all backends. Avoid folding nonfinite or unsafe-int results.

| Precedence low to high | Operators | Types/result |
|---|---|---|
| 1 | `||` | bool × bool -> bool, short-circuit |
| 2 | `&&` | bool × bool -> bool, short-circuit |
| 3 | `== !=` | numeric/numeric or string/string or bool/bool -> bool |
| 4 | `< <= > >=` | numeric × numeric -> bool |
| 5 | `+ -` | numeric (int if both int, else float); `+` also string × string -> string |
| 6 | `* / %` | multiplication numeric; division numeric -> float; remainder int × int -> int |
| 7 | prefix `! -` | ! bool -> bool; - numeric -> same type |
| 8 | call, literal, grouping | primary |

Binary operators left-associative; prefix right-associative. Assignment only statement, no chaining. Compound assignment checks binary result assignability to same target. Conditions must be bool; no truthiness. Use resolved symbol IDs, not only name prefixes, in lowering.

### 2.5 Built-in registry (all type signatures and effects)

`num` means int or float; return void unless stated. `canvas(int,int)` is compile metadata only. `draw_rect(num x,num y,num w,num h,color)`: filled rectangle; `draw_circle(num x,num y,num r,color)`: filled circle; `draw_line(num x1,num y1,num x2,num y2,color)`: width 2; `draw_pixel(num x,num y,color)`: 1×1; `draw_text(string,num x,num y,color)`: 16px monospace, top-left; `clear()`: clears; `rgb(int,int,int)->color`, `rgba(int,int,int,float)->color`: channel ranges 0..255 and alpha 0..1, literal range errors at compile time, other finite values clamped at runtime; `print(value)` logs to page/console. Preserve started runtime behavior where defined. Use shared typed built-in metadata including effects (`pure`, `draw`, `print`, `readTick`, `metadata`) and possible traps. Host errors (invalid canvas geometry or resource bounds) are runtime diagnostics, not user `throw` unless explicitly specified. Built-ins and reserved variables aren't redeclarable; separate fixed table, not user symbol table.

### 2.6 New control constructs — proposed formalization of the five-page language document

- `switch (expr) { case label: { ... } ... default: { ... } }`: evaluate scrutinee exactly once; must int or string; labels compile-time int/string literals (including unary minus on int) of the same type; reject duplicate decoded values, including `0`/`-0`, duplicate default, nonconstant labels, and mismatched types. Proposed grammar permits zero or more cases plus optional final default, but semantic error for completely empty switch. Default last; case braces required; implicit exit from arm, no fall-through. No implicit loop or switch break scope. If codebase has already approved another label constant-expression policy, document and reconcile in Phase 0 rather than silently expanding syntax.
- `try { ... } catch (err) { ... }`: catch required; no finally; identifier binding is string, proposed mutable like function parameter; only in catch. `throw expr;` requires string, can be top-level or inside functions/loops/render; propagates across calls to nearest active handler, otherwise stop execution and show uncaught error with original source location and call stack. User throw distinct from compiler diagnostics, VM verification faults, execution-budget termination, host faults. No catching compiler errors or resource limits. Handler scope unwinds on normal exit, return, break, continue and exception; catch does not catch its own subsequent throw unless nested try. An uncaught error stops animation too. All new choices must be logged, not attributed to the teacher.

### 2.7 Complete EBNF for production grammar (proposed v2)

Terminals quoted; `IDENT` and literals are tokens; epsilon is absence, EOF is consumed once. `{ X }` repetition, `[ X ]` optional. Maintain a machine-readable production registry and generate BNF + FIRST/FOLLOW + tables from it. No hand-copied stale sets. Use one unaugmented grammar with start `Program -> ItemList` and parser EOF sentinel `$`; production RD may explicitly expect EOF; display this normalization so LR augmented start `S' -> Program` accepts at `$` without shifting duplicate EOF. For semantic diagnostics on read-only assignment, allow `frame/time` in the narrow assignment-target grammar; never as declarations/calls.

```ebnf
Program       = { Item } EOF ;
Item          = FunctionDecl | RenderBlock | Statement ;
FunctionDecl  = "fn" IDENT "(" [ ParamList ] ")" [ ":" ReturnType ] Block ;
ParamList     = Param { "," Param } ;
Param         = IDENT ":" ValueType ;
ReturnType    = "void" | ValueType ;
ValueType     = "int" | "float" | "string" | "bool" | "color" ;
RenderBlock   = "on_render" Block ;
Block         = "{" { Statement } "}" ;
Statement     = VarDecl | IdentStmt | ReadonlyAssign | BuiltinStmt | IfStmt
              | WhileStmt | ForStmt | SwitchStmt | TryStmt | ThrowStmt
              | ReturnStmt | BreakStmt | ContinueStmt | Block ;
VarDecl       = ("let" | "const") IDENT ":" ValueType "=" Expression ";" ;
IdentStmt     = IDENT (AssignOp Expression | "(" [ ArgList ] ")") ";" ;
ReadonlyAssign= BuiltinVar AssignOp Expression ";" ;
BuiltinStmt   = BuiltinProc "(" [ ArgList ] ")" ";" ;
BuiltinProc   = "canvas" | "draw_rect" | "draw_circle" | "draw_line"
              | "draw_pixel" | "draw_text" | "clear" | "print" ;
IfStmt        = "if" "(" Expression ")" Block [ "else" (IfStmt | Block) ] ;
WhileStmt     = "while" "(" Expression ")" Block ;
ForStmt       = "for" "(" ForInit ";" Expression ";" ForUpdate ")" Block ;
ForInit       = "let" IDENT ":" ValueType "=" Expression | ForUpdate ;
ForUpdate     = (IDENT | BuiltinVar) AssignOp Expression ;
SwitchStmt    = "switch" "(" Expression ")" "{" { CaseArm } [ DefaultArm ] "}" ;
CaseArm       = "case" CaseLabel ":" Block ;
CaseLabel     = [ "-" ] INT_LIT | STRING_LIT ;
DefaultArm    = "default" ":" Block ;
TryStmt       = "try" Block "catch" "(" IDENT ")" Block ;
ThrowStmt     = "throw" Expression ";" ;
ReturnStmt    = "return" [ Expression ] ";" ;
BreakStmt     = "break" ";" ;
ContinueStmt  = "continue" ";" ;
AssignOp      = "=" | "+=" | "-=" ;
ArgList       = Expression { "," Expression } ;
Expression    = LogicalOr ;
LogicalOr     = LogicalAnd { "||" LogicalAnd } ;
LogicalAnd    = Equality { "&&" Equality } ;
Equality      = Relational { ("==" | "!=") Relational } ;
Relational    = Additive { ("<" | "<=" | ">" | ">=") Additive } ;
Additive      = Multiplicative { ("+" | "-") Multiplicative } ;
Multiplicative= Unary { ("*" | "/" | "%") Unary } ;
Unary         = ("!" | "-") Unary | Primary ;
Primary       = INT_LIT | FLOAT_LIT | STRING_LIT | "true" | "false"
              | BuiltinVar | IDENT [ "(" [ ArgList ] ")" ] | ColorFn
              | "(" Expression ")" ;
BuiltinVar    = "frame" | "time" ;
ColorFn       = ("rgb" | "rgba") "(" [ ArgList ] ")" ;
```

BNF conversion: optional X becomes fresh helper `Opt -> X | ε`; repetition becomes `Tail -> X Tail | ε`; alternatives lifted to helpers as needed; preserve stable production IDs and origins. Avoid hidden changes to language; explicit terminal/nonterminal distinction. Builtin statement arity and top-level canvas enforced semantically. `rgb/rgba` usable as expressions, not standalone statements, as in original grammar. If parser errors recover into partial CST/AST, mark partial and block further production phases.

---

## 3. Architecture, contracts and shared dashboard requirements

### 3.1 Stack and target repository structure

Retain existing technology whenever possible: TypeScript core, React + Vite frontend, CodeMirror 6 editor, Viz.js/Graphviz WASM diagrams (SVG fallback), Vitest, Node CLI via tsx or existing build, browser Web Workers, local static assets. Avoid paid APIs, backend/database, network dependency, and parser generators for primary hand-written algorithms. A library may render a graph, not calculate the parser answer. If the started app already has equivalent tools, keep them unless demonstrably broken. Suggested logical structure (adapt, do not duplicate):

```text
core/
  common/{span,diagnostic,trace,limits,ids}.ts
  lexer/{tokens,lexer,dfa,keywordTrie,regexToDfa}.ts
  grammar/{grammar,ebnf,bnf,analyze,transforms,ambiguity}.ts
  parsers/{recursiveDescent,ll1,lrItems,lr0,slr,clr,lalr,operatorPrecedence,driver}.ts
  semantic/{ast,symbols,types,analyzer,sdd,activation,constantCheck}.ts
  icg/{tac,generate,backpatch,representations,cfg,tacInterp}.ts
  optimize/{fold,dag,cse,dce,loops,peephole,passes}.ts
  target/{liveness,regalloc,frameLayout,asm,assembler,isa,jsgen,vm}.ts
  pipeline.ts
runtime/{host,clock,workerProtocol,worker,htmlExport}.ts
cli/main.ts
ui/{shell,editor,views,diagrams,drawers,store,theme,workers}/
data/{keywords,grammars,presets,viva}.json
examples/{valid,invalid,grammar,assembly}/
tests/{unit,golden,differential,integration,e2e}/
docs/{implementation-audit,decisions,requirements-traceability,isa,report,demo}.md
```

Core pure functions receive data/options and emit results; no React, document, canvas, network or storage in core. Runtime executes via trusted host interface. CLI and UI invoke same core APIs. Schema version for persisted/exported artifacts; reject unsupported versions; no imports/eval of uploaded arbitrary JS. Source span uses UTF-16 offset [start,end) for editor interoperability, line/col 1-based, consistent CRLF handling and tabs counted as one source char. Stable IDs within a compilation; carry `originIds` from tokens -> CST/AST -> TAC -> assembly -> generated JS ranges -> execution events. Synthetic nodes/labels explicitly marked. Do not claim precise source correspondence for optimized-away nodes; map removal history instead.

```ts
type Phase = 'lexical'|'syntax'|'semantic'|'type'|'icg'|'optimization'|
 'target'|'assembly'|'jsgen'|'runtime'|'grammar';
interface Span { start:number; end:number; line:number; col:number; endLine:number; endCol:number }
interface Diagnostic { id:string; code:string; phase:Phase; severity:'error'|'warning'|'info';
 message:string; span?:Span; related?:{span:Span; message:string}[]; hint?:string; artifactId?:string }
interface Step { id:string; title:string; detail:string; highlightIds:string[];
 sourceSpans?:Span[]; event:string; data:unknown }
interface PhaseResult<T> { status:'ok'|'error'|'partial'|'skipped'|'cancelled';
 output?:T; diagnostics:Diagnostic[]; steps:Step[]; traceTruncated?:boolean; elapsedMs:number }
interface CompileOptions { optimize:boolean; passes:string[]; trace:'summary'|'full'; limits:Limits }
interface Compilation { runId:string; sourceVersion:number; source:string; options:CompileOptions;
 phases:Record<string,PhaseResult<unknown>>; sourceMap:OriginMap }
```

Implement typed phase output maps rather than unchecked `unknown` at call sites. Preserve old `ok/output/errors` adapters if required. `pipeline.compile(source, options)` returns a versioned snapshot. Blocking diagnostics stop downstream production phases; previously valid results remain inspectable. Grammar Lab results independent; its conflicts don't block production Run. `--no-opt` disables optional rewrites, never mandatory validation/ICG/assembly. Each compile gets a new ID; stale worker results ignored. Store traces as event deltas/checkpoints to avoid quadratic copies; virtualize large tables; bounded traces must visibly disclose truncation. For large inputs, targeted replay recomputes the requested trace under limits, not fake missing rows.

### 3.2 Shell layout and interactions (applies to every phase)

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ PixelCraft Studio  Open  Save  Examples ▾  Compile  Run  Stop  Export ▾  │
├───────────────┬─────────────────────────────────────────┬────────────────┤
│ Home ▾        │ Editor (.pxl)       current run ID      │ Tokens          │
│ Lexical ▾     │ line nos / errors / selection / tabs    │ count + filter  │
│ Syntax ▾      ├─────────────────────────────────────────┼────────────────┤
│ Semantic ▾    │ Phase title / status / artifacts        │ Canvas preview  │
│ ICG ▾         │ How it works | actual trace | table     │ play/pause/tick │
│ Optimize ▾    │ Back / Next / Play / speed / jump       │ output log      │
│ Target ▾      │ diagram, inspector, comparison          │ resize / reset  │
│ Execution ▾   │                                         │                │
│ Grammar Lab   │                                         │                │
│ Evaluate ▾    │                                         │                │
├───────────────┴─────────────────────────────────────────┴────────────────┤
│ Errors (n) | Symbol Table | phase status chips | source version | time    │
└──────────────────────────────────────────────────────────────────────────┘
```

- Desktop defaults: left sidebar ~240 px, right dock ~320 px, central flexible width; draggable splitters and collapsible docks; at narrow widths switch to tabs/drawers; preserve editor and phase selection. Code editor top of middle, artifact view bottom. Canvas dock always available after Run; do not let inspecting a phase reset the output. Phase dropdown uses accessible disclosure buttons, keyboard navigation, selected row, chevrons, status marker. Search command palette `Ctrl/Cmd+K` jumps to topic, source line, parser, symbol, assembly instruction, demo; not a web search. Breadcrumb and back navigation preserve context.
- Toolbar semantics: Open local `.pxl` via file input; Save downloads exact source; Compile calculates artifacts only; Run compiles current source then executes verified assembly-derived JS; Stop terminates/cancels current worker; Reset clears current run/Canvas; Example chooser loads named programs with confirmation if unsaved; Export menu selects `.pasm`, `.js`, self-contained `.html`, `.pxl`, JSON, CSV, SVG/PNG, report. Explicit run controls vs phase replay controls. Ctrl/Cmd+Enter compile/run (choose and document one), Escape stops replay. Warn unsaved changes, local draft optional, no telemetry.
- Right token dock displays token count excluding EOF (toggle include EOF/trivia), per-kind filter, search, click row -> source span and DFA. Canvas includes current artifact ID, run state, dimensions, frame/time, play/pause, one-tick step, restart, speed (simulation playback only), screenshot export. Show last successful frame with **stale** label when current compile fails or editor changed; never show stale as current. Console bounded; clear/copy; error click jumps to source and assembly.
- Footer Errors and Symbol Table always reachable, bottom drawer with tabs, resizable; error phase filters, severity, count, message, caret excerpt, expected/found, hints, related declarations. Symbols searchable with scope tree, selected variable highlight across all phases. Phase strip states not run/running/ok/error/skipped/cancelled; do not show green for skipped. Grammar Lab status separate.
- Every phase page includes title, input/output provenance, algorithm explanation (what/why/how, data structures, pseudocode, complexity and constraints), actual results, table/diagram, replay slider and step buttons, `Show evidence`, export, empty/error/limit/stale states, copy and cross-links. Diagram zoom/pan/fit/fullscreen and accessible equivalent table. No decorative graphs pretending to be execution. Teacher presentation mode uses 16–20 px readable fonts, hides nonessential chrome and can enlarge a table or diagram, high contrast and colorblind-safe indicators. Respect reduced motion, keyboard focus, labels, text alternatives; dark/light theme persist preference.

### 3.3 Navigation inventory (all required unless P)

| Group | Subpages |
|---|---|
| Home | Splash replay; reserved words; operators/delimiters; types; built-ins; language examples; pipeline |
| Lexical | Token table; summary; line-by-line DFA; master DFA; keyword DFA; regex→NFA→DFA lab; lexical errors |
| Syntax | Grammar/BNF; ambiguity; precedence/associativity; left recursion; left factoring; nullable/FIRST/FOLLOW; recursive descent; LL(1); operator precedence; LR(0); SLR(1); CLR(1); LALR(1); comparison; CST/AST; syntax errors |
| Semantic | SDD/SDT; binary-to-decimal lab; annotated syntax tree; AST; symbol table/scopes; type trace; return/control flow; activation record; semantic/type errors |
| ICG | TAC; quadruples; triples; indirect triples; backpatching; basic blocks; CFG; TAC interpreter |
| Optimize | Constant folding; DAG; CSE; dead code; loop invariant motion/unrolling/jamming labs; peephole; machine idioms; before/after statistics |
| Target | Liveness; interference/registers/spills; activation layout; PCASM assembly; assembler/labels; assembly-to-JS mapping; generated JS; target errors |
| Execution | VM trace; Canvas; call stack/registers; runtime errors; export HTML |
| Grammar Lab | grammar editor; transformations; ambiguity witness; parser selection; table/state/trace inspector |
| Evaluate | requirement checklist; viva bank; self-test; demo walkthrough; cheat sheets; test evidence |

---

## 4. Phase 1 — foundation, language registry, shell and splash [M]

**Depends on G0.** Implement source contracts, diagnostics, registry, phase snapshots, file-open/save, UI shell, sidebar routes, editor syntax rules, theme and worker skeleton. Do not block all future work on splash animation. Install only needed dependencies via existing toolchain. Set up `dev`, `build`, `test`, `typecheck`, `lint`, `test:e2e`, `compile` commands (actual package scripts documented). Add a versioned fixture runner and CI checks. Unit tests independent of DOM.

**Splash:** logo 4×4 pixel grid, lit blue pixels forming P with orange moving pixel, wordmark PixelCraft, subtitle Compiler Studio, short caption. CSS/SVG original vector, ~3 s maximum or actual loading shorter; progress reflects real work (load registry, worker initialization, load default grammar assets), not fabricated completed phases. Skip via key/click, don't-show-again, reduced motion, splash replay from Home. Lazy compute heavy LR states on request instead of blocking startup.

**Home:** after splash, show one-sentence DSL purpose, interactive pipeline including assembly, exact 37 keyword cards by category, search and filters, type/operator/delimiter tables, built-in signature reference, one contextual code sample per feature, Load Demo/Open File/Grammar Lab. Clicking a word opens details and keyword DFA path once Phase 2 available; link to token kind, grammar, examples. UI registry is same as lexer. No placeholder counts. Editor tooltips match registry. Provide `what is a compiler?` and pipeline walk-through.

**Tests/G1:** exact keyword set/count, editor highlighting `let` vs `letx`, app route/navigation, splash skip and reduced motion, file round-trip, status states, baseline preserved, typecheck/build. Mark not-yet-implemented pages visibly unavailable only during development; no such placeholders in release for M/E items.

---

## 5. Phase 2 — Lexical analysis, DFA engine and token dashboard [M]

**Input:** source text. **Output:** ordered token list incl EOF, trivia, diagnostics, transition events, master DFA graph, keyword trie, token summary and per-line traces. **Core:** lexer registry, explicit state transition engine, regex lab.

### 5.1 Actual scanner

Use a hand-written driver over deterministic transitions. Classify chars by disjoint categories (letters, underscore, digit, whitespace, quote, backslash, delimiters/operators, other), with exact characters where needed. Define accepting/rejecting states and actions. Start at S after each token. Consume transitions while valid; track last accepting position; perform maximal munch; on termination emit token and reset without consuming lookahead when not part of token. For malformed lexemes use committed-error states (e.g. INT -> DOT cannot fallback to INT for `3.`; INT/FLOAT + identifier continuation is invalid number, consume offending suffix). Preserve raw and decoded values. Handle CRLF as one logical newline and retain original offsets. Stop at EOF after final flush; emit exactly one EOF. Recovery makes progress at least one code unit/character; collect errors (bounded configurable, report truncation). Comments/whitespace skipped from parser tokens but traced. Keyword lookup after complete identifier, not on prefix. Number conversion and hex-color type validation separate (hex color is string token). String escapes decoded with explicit ESC state; invalid escape recovery to quote/EOL, no fake tokens.

### 5.2 Master DFA and per-token/line DFA

State families (stable IDs): `S`, `ID`, `INT`, `DOT`, `FLOAT`, `BAD_NUM`, `STR`, `ESC`, `STR_END`, `STR_ERROR`, `WS`, `SLASH`, `COMMENT`, `EQ1/EQ2`, `NOT1/NEQ`, `LT1/LE`, `GT1/GE`, `PLUS1/PLUS_ASSIGN`, `MINUS1/MINUS_ASSIGN`, `AMP1/AND`, `BAR1/OR`, single-char accepting states for STAR/PERCENT/LPAREN/RPAREN/LBRACE/RBRACE/COMMA/SEMI/COLON, explicit error/accept/reset events. ID accepts `[A-Za-z_0-9]` continuation (start only letter/underscore); INT digit loop, dot to DOT then digit to FLOAT; FLOAT digit loop; ID suffix after number -> BAD_NUM. STR loops ordinary chars, backslash -> ESC, allowed escape back to STR, quote -> STR_END, newline/EOF -> error. Slash followed by slash -> COMMENT until newline; standalone slash division. `&` and `|` only accept doubled forms. Whitespace loop and reset. Keyword trie: edges by exact letters, terminal nodes labeled keyword, fallback to ID for extra suffix; show lookup after ID as a linked subgraph rather than implying a keyword is accepted mid-token. Master graph must be generated from same transition definitions as actual scanner; scanner guards/actions documented, not a fabricated textbook graph. Distinguish lexeme recognition DFA from scanner reset, decoding, numeric value checks and keyword lookup.

```ts
interface LexEvent { id:string; line:number; span:Span; from:string; to:string;
 char:string; charClass:string; action:'consume'|'lookahead'|'accept'|'reset'|'skip'|'error'|'keyword';
 tokenId?:string; reason?:string; consumed:boolean }
```

Every source line including blank, comments-only, trailing newline and lexical-error lines has a trace panel. A line is a **projection of the real scanner trace**, not a second unrelated DFA. Show incoming/outgoing state, character index, raw char (visible whitespace glyph with legend), transition, accepting status, token emission, reset, reason. Blank line -> whitespace/newline event or explicit empty-line state (not fabricated token). Show EOF on final line. Clicking source line activates its trace; clicking token narrows to its events. `Next char`, `Next token`, `Next line`, auto-play, reset; highlighted edge/node matches event. Master diagram has category filters, collapse groups, full transition table, accepting-state legend, error paths. Token-summary totals by category, unique identifiers, per-kind counts, per-line counts, EOF/trivia switches with denominator labeled. Clicking bar/filter selects real tokens. Export CSV and JSON, diagrams SVG/PNG; tests reconcile summary to source token list.

Example `let x : int = 10;`: token sequence KW_LET, IDENT, COLON, KW_INT, ASSIGN, INT_LIT, SEMI, EOF. The `let` path S→ID→ID→ID, emit keyword, whitespace skipped. `x>=5&&y!=3` longest matching operators. Include `letx`, escaped quote, `// comment`, lone `&`, `3.`, `12abc`, Unicode outside string, CRLF, empty file, invalid number and huge int. Show error recovery. No multiline strings.

### 5.3 Regex automata lab [E]

Accept restricted regex grammar: literal, escaped literal, char classes/ranges, grouping, union `|`, implicit concatenation, `*`, `+`, `?`, epsilon. Reject unsupported lookaround/backrefs and malformed syntax. Tokenize regex, parse precedence, build Thompson epsilon-NFA (start/end fragments), epsilon-closure/move, subset construction BFS with canonical sets, accepting-state propagation, optional DFA minimization via partition refinement (P). Deterministic symbol partition for overlapping classes. Display NFA, DFA subset state sets, transition table, epsilon closure, simulate input char by char, accept/reject, export. Bounded states and steps; no arbitrary JS regex execution as algorithm substitute. Verify against independent small-language enumeration/regex oracle where syntax equivalent.

**G2 tests:** golden tokens/spans/traces, registry 37, longest match, skip comments, malformed numbers/string recovery, every line has view, all actual transitions exist in master graph, counts equal tokens, NFA/DFA equivalence on bounded strings, source-click and trace replay. Compare legacy lexer if it exists; retain its public interface.

## 6. Phase 3 — production syntax analysis and grammar representation [M]

**Depends on G2. Input:** tokens. **Output:** versioned grammar, concrete parse tree (CST), AST, syntax diagnostics, recursive descent trace. Implement EBNF from §2.7, including switch/try/throw and read-only assignment. Generate BNF programmatically; stable production numbers, mapping EBNF origins. Do not generate fake FIRST/FOLLOW yet; compute in Phase 4. Token-to-terminal mapping exact (keywords by spelling; literal/identifier by token kind; EOF -> `$`). Do not treat literal lexeme as a grammar terminal when using token kind. Keep grammar registry and parser aligned with tests.

### 6.1 Recursive descent

One function per grammar rule or documented factored equivalent, `peek`, `advance`, `match`, `expect`, `at`, span construction. Binary precedence tiers use loops to produce left-associative AST; unary recurses. Parse identifier statement with lookahead dispatch (assignment or call); call arguments and parameter lists optional, arity/type deferred. Brace block parser takes synchronization context. `else` accepts `if` or block. `for` requires all three parts; no semicolon in subrules. `switch` arms have case label and block; `try` requires catch identifier and block. Reject nested functions/render; allow contextual checks where specified. Record enter rule, production choice, lookahead, match, consume, return, error, recovery with call stack (delta snapshots); collect source spans. CST includes punctuation, keywords, grouping, optional epsilon markers; AST simplifies them. Do not confuse CST and AST. Trace must reflect actual RD calls, not LL driver rows generated later.

AST discriminated union with stable ID and span for each node: Program(items), FunctionDecl(name,params,returnType,body), Param, RenderBlock, Block, VarDecl(isConst,name,declaredType,init), Assign(target,op,value), ExprStmt(call), If(condition,then,else?), While, For(init,condition,update,body), Switch(scrutinee,arms,default?), CaseArm(label,body), TryCatch(tryBlock,binding,catchBlock), Throw(value), Return(value?), Break, Continue; Binary, Unary, Literal(value,literalType), Identifier, BuiltinVar, Call(name,args,builtin). Annotate resolved types and IDs in Phase 5 via immutable side tables or separate typed AST. Keep original AST for comparison. Node source ranges include punctuation for statement and exact operator span where useful. Unknown/error nodes allowed only for partial recovery.

**Panic-mode:** report expected/found with span. Synchronize at `;`, contextual `}`, `case`, `default`, `catch`, `else`, valid statement starters, EOF. Preserve closing delimiters for owning rule; guarantee progress in enclosing loop (consume an offending token unless intentionally returning to owner). Recovery cap 20 syntax errors, configurable, indicate cap. No semantic/IR stage with unresolved syntax error. Test missing `)`, `;`, `}`, bad type, invalid nested fn, `x=y=3;`, missing catch, misplaced case, duplicate default syntax, malformed switch labels, `x=;`, multiple independent errors. Type errors not misclassified as parse errors.

**Frontend:** Syntax -> Grammar/BNF page with rule number, definition, clickable referenced nonterminals, terminals filter, select rule -> relevant source example. RD page has source/tokens, call stack, input pointer, selected production, event detail, CST growth, acceptance/rejection. CST/AST page toggles trees, collapses single-child chains optionally (label display-only), click node -> source and grammar, AST JSON export. Precedence page shows `10-5-2` -> `(10-5)-2`, `1+2*3` -> `1+(2*3)` with tree; precedence/associativity table and custom valid expression tester. Syntax error drawer. Keep trace source from same compilation.

**G3:** all original P1–P13 intentions plus new syntax fixtures pass; CST consumes every nontrivia token exactly once incl end policy, AST snapshots prove associativity, parser halts on malformed inputs, grammar matches RD acceptance on fixture corpus, UI clicks/tests pass. Grammar algorithms may be incomplete at this gate; mark corresponding tabs not ready until G4.

---

## 7. Phase 4 — Grammar Lab and all parser algorithms [M/E]

**Depends on G3 registry/lexer.** Implement a reusable grammar engine, not seven separate inconsistent representations. Inputs can be production PixelCraft grammar, small lecture preset, or teacher-entered grammar. The Lab must work independent of whether editor code compiles. Each engine returns grammar version, normalized production IDs, tables, item sets where applicable, derivation/stack trace, conflicts, status and explanation. Every algorithm implemented in TS; external tools only test oracle, never hardcode answers. Use deterministic symbol iteration (default declared production order, first appearance RHS, then remaining symbols, EOF last), BFS state numbering from I0. Record teacher notation settings and support alternative display renumbering consistently across tables, graphs and trace; no false claim of exact matching. Distinguish grammar suitability from parser implementation success.

### 7.1 Grammar input, normalization and transformations

Grammar format: one rule per line, `A -> α | β`, whitespace-separated symbols, quoted literal terminals (e.g. `'+'`, `'|'`, `'if'`), `ε`/`epsilon` or empty alternative (choose explicit syntax and document), comments optional `//` outside quotes. Infer nonterminals from all LHS before RHS classification; allow explicit terminal declaration or quoted token to distinguish misspellings. Start symbol first LHS by default or chosen dropdown. `$` reserved end marker; disallow epsilon mixed with other RHS symbols. Multi-character names are single symbols; teacher compact notation such as `E->E+T|T` supported by explicit compact mode with unambiguous lexical policy, not splitting all identifiers blindly. Validate no missing productions/start, duplicate rules warning, unknown symbols in explicit mode, productive/reachable sets; report cyclic nullable and unproductive grammars. Store `Production {id,lhs,rhs,origin}` with epsilon = empty array. Normalized grammar immutable; transformations create new version and mapping.

Nullable fixed point: add A if any RHS empty or all RHS nullable. FIRST(sequence): walk left-to-right, union FIRST of current symbol excluding epsilon; stop on first nonnullable; epsilon only if whole sequence nullable. FIRST for terminals itself. Iterate productions until stable; log each added set member and reason. FOLLOW start gets `$`; for each A→α B β add FIRST(β) excluding epsilon to FOLLOW(B); if β nullable add FOLLOW(A); repeat fixed point. Never add epsilon to FOLLOW. Show dependencies and iteration rows with old/new sets. `FIRST/FOLLOW` available for any grammar; no manual copied sets.

Direct left recursion: A→Aα₁ | … | β₁ | …, transform to A→βᵢ A', A'→αᵢ A' | ε. Fresh nonterminal collision-free; handle absence of beta/self-loop A→A with explicit diagnostic; no fabricated equivalent grammar. Indirect: order nonterminals, substitute earlier leading nonterminal productions then eliminate direct; detect nullable-prefix recursion via left-corner graph and explicitly report if chosen transformation cannot safely handle it. Factor longest shared nonempty prefixes via trie/repeat until no common prefixes; include epsilon for suffix empty. Preserve derivation mapping; transformed grammar changes tree shape, not necessarily semantics/associativity of actions. Original/after compare, undo/redo and choose which grammar parser analyzes. Bounded derivation tests on supported transformations, never claim general equivalence proved by samples.

### 7.2 Ambiguity and precedence

General CFG ambiguity is undecidable. Implement bounded witness search: enumerate terminal strings up to configurable length and parse using bounded chart/packed-forest or leftmost derivation search with state/depth/expansion budgets; track distinct production derivation trees (not two expansion orders of same tree), show two trees for identical terminal yield if found. Handle epsilon/unit cycles with bounds, report incomplete search. Conflict in LL/LR table is **not itself proof** of ambiguity. Status: witness found; no witness within completed bounds; inconclusive (limit); proven unambiguous via conflict-free deterministic LL/LR table when applicable to the exact grammar and no externally resolved conflicts. Precedence declarations can resolve parser choices but do not prove original CFG unambiguous. Show ambiguous `E -> E '+' E | E '*' E | id`, input `id + id * id`, two trees; compare rewritten tiered grammar. Explain dangling else as optional lecture preset, not PixelCraft (mandatory braces). Show associativity from AST folding of RD tiers, not merely right-recursive BNF.

### 7.3 LL(1) predictive parser

For each A→α, enter production in M[A,a] for a∈FIRST(α) except epsilon; if nullable α, enter for b∈FOLLOW(A). Store **array of candidates** with provenance per cell; classify FIRST/FIRST, FIRST/FOLLOW, nullable overlap. Never silently choose first. Table columns terminals incl `$`, rows nonterminals, click cell shows FIRST/FOLLOW reason. Driver stack `[$,S]`, input `tokens,$`; terminal match pops and consumes; nonterminal expansion pops, pushes RHS reverse (skip epsilon); accept iff stack end and input end; empty cell error; conflict stops with conflict status. Build tree by associating symbols with nodes; stack display includes orientation. Show stack, remaining input, production, action, highlighted cell, expected set per step, derivation. For lab generic recursive descent use generated predictive rule interpreter on LL(1)-compatible grammar (separate from production RD). Explain why left-recursive grammar unsuitable; cap recursion and trace. No parser acceptance of conflictful grammar via hidden choices.

### 7.4 LR(0), SLR(1), CLR(1), LALR(1)

Augment with unique S'→S. Item core `(productionId,dot)` with dot 0..RHS length. Epsilon item completed at dot 0. Canonical sets dedupe by sorted item key, not insertion order. LR(0) closure repeatedly adds B→·γ for item A→α·Bβ. GOTO(I,X)=closure of all items with dot before X advanced one. Build state collection BFS, transitions on terminals/nonterminals; no empty states. Record every closure insertion and GOTO kernel/expanded set; stable I0,I1,...; state graph and table derived from same collection.

- LR(0) ACTION: terminal edges shift target; completed non-augmented item reduce on every terminal incl `$`; augmented completed item accept on `$` only. GOTO nonterminal edges. Retain all competing actions.
- SLR(1): same LR(0) states, reduces only on FOLLOW(lhs); state graph identical to LR0 under same numbering. Show which FOLLOW member justified each reduce.
- CLR(1) / canonical LR(1): item `(productionId,dot,lookahead)`, initial [S'→·S,$]. For [A→α·Bβ,a], add [B→·γ,b] for b∈FIRST(βa), excluding epsilon; repeat fixed point including new lookaheads. GOTO advances dot preserving lookahead, then closure. Identity includes lookaheads, not only LR0 core. Reductions only on item's lookahead. Group display lookaheads as set but keep actual canonical item identity. Trace why each lookahead appears.
- LALR(1): build CLR first; merge states with identical complete LR(0) item-core sets, union per-core lookahead sets, remap edges, assert consistent transition targets under merge, construct table anew from merged items. Show CLR→LALR mapping, before/after state count, merged lookaheads, newly introduced reduce/reduce conflicts. Do not merge SLR states or use FOLLOW as LALR reduction rule. Preserve conflicting cell evidence, no silent precedence resolution by default.

For all LR tables, deduplicate identical actions; classify shift/reduce, reduce/reduce, accept conflicts; store origin item(s), terminals and source production. ACTION columns terminals incl `$`, GOTO columns nonterminals except augmented start. Display `s5`, `r2`, `acc`, blank; toggle words. Click state -> item list and outgoing edges; click action -> exact item/reason, corresponding state diagram and production. Closure lab shows kernel vs expanded; GOTO selector state/symbol; table export with conflicting actions preserved. LR trace stack `0`, input tokens plus `$`; shift pushes symbol/state and consumes; reduce pops 2×RHS length on alternating stack (or RHS length on paired representation), uses GOTO from exposed state/lhs, pushes lhs/state, consumes no input; epsilon pop zero. Accept only on augmented accept and EOF; build CST on reductions. Missing GOTO malformed internal error; missing action user parse error; conflict stops, displays alternatives. Track repeated stack/input configurations, step cap and cancellation. Option to display symbols/states separately or alternating teacher format, dots `·` or `.`, ε or `e`, explicit production 0. If teacher numbering differs, apply consistent view mapping and keep canonical graph unchanged.

### 7.5 Operator-precedence parser (not merely Pratt parser)

Support operator grammars with no epsilon productions and no adjacent RHS nonterminals (reject unsupported forms clearly); use designated expression grammar presets. Compute FIRSTVT/LASTVT fixed point: leading terminal or terminal after leading nonterminal contributes FIRSTVT; propagate leading nonterminal's FIRSTVT; symmetric trailing rules for LASTVT. For RHS adjacent terminals a b, or a B b, add a = b; a B implies a < b for b∈FIRSTVT(B); B a implies b > a for b∈LASTVT(B); end marker `$ < FIRSTVT(start)`, `LASTVT(start) > $`; `$/$` accept condition only. Store conflicting relations with rule provenance. Driver finds rightmost stack terminal, compares lookahead; `<` or `=` shift, `>` identify handle boundary by scanning terminal relations back to `<`, reduce via compatible production, reject ambiguous/nonmatching handles. For grammars with nonterminal unit chains, either implement a documented category-set/unit-closure reduction with provenance or restrict lab to a verified subset and flag unsupported grammars; do not replace with an unlabeled operator stack algorithm. Optional separate precedence climbing demonstration for PixelCraft expressions, explicitly not classical operator precedence. Show FIRSTVT/LASTVT, relation matrix, handle, stack, input, action and tree. Test expressions, parentheses, conflicting relations, invalid input. Whole PixelCraft grammar not expected to qualify.

### 7.6 Presets and independent correctness evidence

At minimum include these grammar fixtures (notation space-separated, quoted punctuation):

| Preset | Grammar | Expected result / purpose |
|---|---|---|
| LL expression | E→T E'; E'→'+' T E' \| ε; T→F T'; T'→'*' F T' \| ε; F→'(' E ')' \| id | LL(1), `id+id*id` accepted; FIRST(E)={ (,id }; FOLLOW(E)={ ),$ } |
| LR0 | S→C C; C→'c' C \| 'd' | LR0, SLR, CLR, LALR conflict-free; `c d d` accepted |
| SLR not LR0 | E→E '+' T \| T; T→id | LR0 shift/reduce, SLR conflict-free |
| CLR not SLR | S→L '=' R \| R; L→'*' R \| id; R→L | SLR conflict, CLR and LALR conflict-free |
| CLR not LALR | S→'a' A 'd' \| 'b' A 'e' \| 'a' B 'e' \| 'b' B 'd'; A→'c'; B→'c' | CLR conflict-free; LALR merge creates reduce/reduce |
| Ambiguous expression | E→E '+' E \| E '*' E \| id | witness `id + id * id`, conflicts |
| Direct/indirect recursion | A→A 'a' \| 'b'; separate S→A 'a' \| 'b'; A→S 'c' \| 'd' | transformation trace, bounded yield checks |
| Left factoring | S→'a' 'b' \| 'a' 'c' \| 'd' | factor shared prefix |
| Nullable chain | S→A B; A→ε \| 'a'; B→ε \| 'b' | FIRST(S)={a,b,ε}, FOLLOW(A)={b,$}, FOLLOW(B)={$} |
| Operator grammar | E→E '+' T \| T; T→T '*' F \| F; F→'(' E ')' \| id | FIRSTVT/LASTVT relations; unit-chain support or documented compatible subset |

Golden fixtures include independent hand-computed tables and normalized state sets (compare modulo state renaming), accept/reject strings incl empty input, ambiguous grammar witness, epsilon reduce zero, LR state merge, closure FIRST(βa) nullable case. Cross-check deterministic parser accepted language on bounded strings with independent chart recognizer; optional compare CLR/LALR conflicts to GNU Bison in CI/dev (not runtime dependency; align augmentation/precedence and compare normalized semantics). Do not compare raw state numbers as universal correctness. Validate entire PixelCraft grammar for LL1 conflicts; if any, diagnose/factor while preserving syntax and update ADR. Other parser conflicts allowed. Use full production tokens in parser Lab only when grammar matches token mapping. All table data comes from calculation.

**Frontend:** Grammar Lab two editors (grammar and terminal input), grammar preset dropdown, normalize/analyze, selected original/transformed version, parser dropdown, Run Table/Parse buttons, tabs for grammar, transformations, FIRST/FOLLOW, item sets, automaton, ACTION/GOTO, trace, conflicts. PixelCraft Syntax pages reuse exact same engines and components. Comparison matrix shows suitability, state count, conflicting cells, acceptance, time and reason; unsupported/limit/not run distinct. Grammar errors inline with line/col; parser conflicts linked to cells. Teacher question mode uses compact notation, manually paste grammar and input, no editing production source. Lazy worker jobs, cancellation and configurable bounds (e.g. 200 productions, 10000 states, 100000 items/steps, 5s default with clear cap controls). A cap result is incomplete, never a false rejection.

**G4:** all seven parser approaches (RD, LL1, operator precedence, LR0, SLR, CLR, LALR) implemented and demonstrated on compatible examples; golden sets/tables and conflicts verified, arbitrary supported grammar entered via UI, no hardcoded trace, click through closure/GOTO/reduce, transformations and ambiguity limits explicit. Teacher fixtures imported if supplied, otherwise label reference conventions.

---

## 8. Phase 5 — semantic analysis, types, SDD and activation records [M/E]

**Depends on G3; can run after G3 in parallel with G4 after shared contracts frozen. Input:** valid AST. **Output:** typed AST, symbol/scope graph, binding map, type checks, semantic diagnostics, control completion facts, constant checks, SDD annotations, conceptual frame descriptors.

### 8.1 Semantic traversal and symbol table

Scope stack of maps, parent links, unique stable symbol IDs; retain closed scopes in history. Entry `{id,name,kind,type,scopeId,depth,declSpan,paramTypes?,returnType?,mutable,uses[],storageClass?}`. Kind variable/constant/parameter/function/catch; built-ins fixed separate registry. Analyze source order. Declare function before body, parameters unique and same function scope; track function/loop/render/catch context. Evaluate initializer before declaration; lookup nearest scope; reject use-before-declare, duplicate local, assignment to const or frame/time, assignment to function, call to nonfunction, bare function identifier as value, incorrect arity/type, void expression, invalid colors. Resolve every reference by symbol ID; do not reuse names for shadowed bindings. Distinguish semantic name/control errors and type errors with stable codes. Type check all expression positions incl short-circuit RHS (static validation policy), annotate expected/actual, implicit widening, contextual literal normalization. Numeric type matrix per §2.4, conditions bool, `switch` selector/label check, `throw` string, catch string binding. `canvas` top-level only/literals/range/once; `on_render` top-level once. `rgb`/`rgba` literal range checks. Collect max 20 independent errors; internal error type prevents cascades; report related declaration and suggested repair when reliable.

Constant expression validation separate from optional optimization: bottom-up literal-only evaluator using defined JS numeric behavior; if right operand of `/` or `%` evaluates to known zero, emit semantic error even `--no-opt`. Reject static out-of-range literals as defined; do not assume const variables propagate. Nonfinite computed constants may remain runtime values. Handle `-0` correctly. Optional optimizer never introduces or hides source validity errors. Preserve `const k:int=5; let v:int=k*2;` without constant propagation in baseline folding.

Completion analysis: classify statement exits (`normal`,`return`,`throw`,`break(loopId)`,`continue(loopId)`). Sequence propagates only normal into next; if branches union outcomes; missing else normal; switch union arms plus normal if no default; loops conservatively normal and consume own break/continue, propagate other abrupt exits; try replaces possible explicit throw exits from try/calls with catch outcomes; conservatively consider catch normal when reachable/unknown; return/throw non-fallthrough. Nonvoid function invalid if normal exit possible; explicit throw allowed as abrupt completion. Warn unreachable statements but still static-check; do not rely on final statement only. Document conservatism and test mixed returns, switch all arms, try/catch and loop return cases.

### 8.2 Syntax-directed definition / translation (SDD/SDT)

Real attribute records attached to grammar production applications: synthesized `type`, `value` (when constant), `node`, `place`, `code`; inherited `scope`, `expectedType`, `loopContext` where relevant. Display rule/action, dependencies and evaluation order; distinguish SDD (declarative attributes) from SDT (actions at parse/visit points). AST semantic traversal is implementation of relevant attributes, not a second parser. Use source CST/AST mapping, show annotations, selected node type derivation and symbol lookup. For a separate binary-to-decimal SDD lab, grammar B→B bit | bit; bit→'0'|'1'; attributes `B.val = 2*B_left.val + bit.val`, base bit.val; parse or construct left-recursive derivation using valid bottom-up driver; example `1011 -> 11` with computed intermediate 1,2,5,11. For very long inputs use bounded BigInt or reject; display decimal exactly. SDD for syntax tree (create node on production), symbol table (insert/lookup with inherited environment), and TAC (expr.place, code concatenation) linked to real phases. Separate conceptual demos from production traces.

### 8.3 Activation records and runtime environment

At this phase create logical frame descriptors: function ID, params, local symbol IDs, return type, dynamic link concept, return location, globals separate, render fresh frame. Actual offsets/register spill counts finalized in Phase 9. Show scope ≠ activation record: recursion creates new dynamic frames of same lexical scope; no nested functions/static link needed. Runtime view later displays actual frames/PC/return address, saved locals and registers; until execution, conceptual frame labeled static layout. Explain lifetime vs visibility and shadowing.

**Frontend:** Semantic AST annotated nodes, toggle type overlay, SDD/SDT rule and dependency panels, binary-decimal playground, scope tree and table tabs (active/closed/all), filter global/functions/locals/const, click declaration/use, lookup trace steps, type rule matrix and checked expression log, activation layout view, semantic error cards with expected/found/caret. Show scope stack at each event. Keep bottom Symbol Table accessible across stages.

**G5:** original semantic tests plus switch duplicate/mismatch/default, catch scope/duplicate, throw type, return completeness, recursive fn, same-name shadow initializer, readonly assignment, semantic errors with both opt settings, bad color/arity/canvas, numeric widening, zero detection. No valid typed AST with unresolved binding. SDD and activation records demonstrated and linked to actual data. Tests cover all operator combinations and built-in signatures.

---

## 9. Phase 6 — intermediate code generation (real TAC), representations and CFG [M]

**Depends on G5. Input:** typed AST. **Output:** executable typed IR program, function records, global slots, constants, labels, origin map, backpatch trace, CFG and representations. No executable path may bypass this stage.

### 9.1 IR model and invariants

Use non-SSA typed three-address code: virtual temp IDs, resolved variable slots, typed immediate constants, named labels, function IDs and built-in IDs. Stable instruction IDs, source spans/origins, effect metadata, explicit branch targets. Program has global metadata and function list incl `__init`, optional `__render`, each ordinary function; temps are frame local. No cross-function labels. Evaluate expressions left-to-right; preserve order of side effects, global reads/writes and throws; operand snapshots into temps when later subexpression can mutate source slot. No implicit stack side effects in IR except call/return/handlers; never reuse temp across functions. One op plus bounded operands per ordinary instruction; calls can have argument lists represented by param rows in display or explicit `PARAM` operations with well-defined call grouping (prefer atomic arg vector in core). Use explicit result temp for calls that return values.

```ts
type Operand = {kind:'temp'|'slot'; id:string; type:ValueType} |
 {kind:'imm'; value:number|string|boolean; type:ValueType};
// illustrative union; each opcode has its own typed fields, not arbitrary text
// CONST/MOVE, LOAD_SLOT/STORE_SLOT, BIN(op), UN(op), READ_TICK,
// LABEL, JMP, BR_TRUE/BR_FALSE, CALL, HOST, RET,
// PUSH_HANDLER, POP_HANDLER, GET_EXCEPTION, THROW
interface IRProgram { globals:Slot[]; functions:IRFunction[]; initId:string;
 renderId?:string; canvas:{width:number;height:number}; constants:Constant[] }
```

Use `LOAD_SLOT` to snapshot mutable value before further evaluation; `STORE_SLOT` writes resolved slot. Globals persist; local/param slots per frame. Declare before use enforced upstream, reset locals on declaration each iteration; no uninitialized read. Short circuit `a && b`: evaluate a, branch false to result false; evaluate b only on true, set result; OR symmetric. Both branch arms assign result temp; CFG verifier must check definite definition on normal paths. Ordinary arithmetic typed operations; `/` result float, `%` int, equality strict comparable values, color values opaque strings. Built-in `canvas` metadata only. `frame/time` explicit tick reads. Function args evaluated in order, calls may write globals/throw, return result or void. Call graph recursion allowed; no inlining necessary. `on_render` lowered to distinct function, runtime calls each tick. Nonvoid reachable fallthrough rejected, void implicit RET only on normal exit.

### 9.2 Control flow and actual backpatching

Implement `makelist(instructionId,targetField)`, `merge(listA,listB)`, `backpatch(list,label)`; check target unresolved and patch once; do not generate fully resolved code then simulate fake patching. For boolean conditions use truelist/falselist: relational or value condition emits conditional + unconditional jump placeholders; AND patches true of left to right, merges false lists; OR patches false to right, merges true; NOT swaps. Materialize bool values via join when expression context needs value. Statements use nextlist or explicit labels; if patches condition to then/else, joins normal exits; while patches true to body, body/continue to test, false/break to exit; for init, test, body, update, continue→update, update→test, false/break→exit. For switch evaluate selector once, compare ordered case values, patch matched branch to arm and unmatched chain to default/exit, each normal arm jumps end. `break/continue` bind nearest loop, not switch.

For exceptions: IR `PUSH_HANDLER handlerLabel`, `POP_HANDLER`, `THROW`, `GET_EXCEPTION dst` in handler. Lexical handler-depth tracked on CFG edges; return/break/continue exiting protected blocks emit required POPs (not when branch stays in same protected context). Throw unwinds dynamically via runtime; catch block starts after handler removed. Call may throw across frames. Use explicit exceptional CFG edges to nearest local handler or exceptional exit, conservative for potentially throwing calls. At catch entry, exception value lives in dedicated field; store into catch slot. To simplify live/register correctness, handler-visible user locals are canonical slots; catch code reloads, temporary values from abandoned expression never required. Validate no normal jump into catch entry or handler-depth mismatch at merges. Resource/host errors distinct from user throws.

### 9.3 IR views

- TAC listing with line/instruction ID, operation, result, args, type, label, source span, effect; show unoptimized initially. `t1 = 5 * 2; t2 = 10 + t1; x = t2` for source `let x:int=10+5*2;`.
- Quadruples `(op,arg1,arg2,result)` with additional arg table for variable-arity call, labels and control metadata. Triples `(op,arg1,arg2)` where intermediate results referenced by producing row ID; for named slots/store/branches show explicit operand conventions. Non-SSA temp with multiple definitions cannot be represented as a single producer globally: use per-block references only for unambiguous temp definitions, otherwise explicit named temp operands/phi-like join notation documented; do not misrepresent reaching definitions. Indirect triples use pointer order over stable triples, remap without rewriting referenced IDs; distinguish demonstration of reordering from actual safe optimization. Preserve every instruction/effect in representation; exports round-trip via representation metadata where feasible.
- CFG: leaders entry, branch/handler targets, instruction after terminator, optionally split at may-throw to make exceptional edges precise. Basic block IDs stable, terminators/normal and exceptional successors; predecessor lists; unreachable block detection; no cross-function edges except separate call graph. Calls may fall through normally, exceptions may exit; visualize dashed exception edge. CFG validator checks labels resolved, branch target in same function, valid terminators, use/def constraints, handler-depth, function signature.
- Independent TAC interpreter used for differential tests; typed values, slots, temp storage, stack and handlers, bounded instructions, host command log. It is an oracle/lab, **not final Run path**. Implement source-to-TAC mapping and per-instruction step trace.

**Frontend:** ICG submenu per representation, side-by-side source/TAC, copy/export table; Backpatch step highlights unresolved target `?`, list membership, chosen label and patched result; CFG click block shows instructions/pred/succ; basic block leader reason; TAC interpreter optional Run IR comparison explicitly labeled; click AST node -> TAC ranges, select TAC -> source and all other representation rows.

**G6:** every grammar construct lowers incl recursive calls, switches, exceptions and render, no unresolved labels/invalid paths, source-origin mapping, backpatch traces prove mutation, TAC interpreter outputs known expected logs. Tests `false && sideEffect()` and `true || sideEffect()` skip call, nested loops continue/break, switch once-only selector/no fallthrough, throw through recursive call, return/continue from try then later throw not caught by stale handler. Compare old backend where valid; no-opt still emits full TAC.

---

## 10. Phase 7 — optimization [M/E]

**Depends on G6.** Input immutable original TAC/CFG; output optimized IR, change records, rebuilt CFG. Default safe production constant folding and selected conservative passes; `--no-opt` disables all optional rewrites, not validation. AST folding view may be retained as source-level explanatory/oracle pass; do not silently optimize twice or present AST view as actual executed IR transformation. Show actual pass order and version of IR entering/exiting each pass. Use JavaScript numeric semantics (including `-0`, NaN and Infinity, compare via `Object.is` for values/logs where appropriate), no folding unsafe ints or nonfinite results, no compile errors introduced by optional pass. Preserve order/effects/exceptions, globals, short-circuit, evaluation once, type/origin mapping and handler-depth. Verify CFG after each pass; if internal invalid IR, report optimization error and block Run; never quietly fall back. No claim of speedup from instruction count alone.

### 10.1 Passes

| Topic | Algorithm / safe application | Required evidence |
|---|---|---|
| Constant folding [M] | Evaluate literal unary/bin operations; for TAC follow known literal temporary definitions within block, invalidate on redefinition; replace instruction with typed constant preserving origin; no user const propagation baseline. Avoid nonfinite/unsafe int and wrong `-0` serialization. | `10+5*2 -> 20`, `7/2 -> 3.5`, `-7%3 -> -1`, string concat, !true; no-opt equivalent |
| DAG [M/E] | Per straight-line basic block, leaves current value versions, intern nodes by opcode/type/ordered child value IDs, variable labels updated on assignments; invalidate mutable reads at writes/unknown calls; no reordering effects. | DAG node IDs, shared subexpression and current labels, original/optimized order |
| CSE/redundancy [M/E] | local value numbering of pure nontrapping operations with unchanged operands; reuse temp when dominating within block; clear relevant facts at effects/handler boundaries; no unsafe commutation/float algebra. | `a*b` repeated with same versions, counterexample after `a` changes |
| Dead code [M/E] | backwards liveness remove only unused temp definitions proven pure and nonthrowing; preserve host/print/store/call/throw; conservative globals and exceptions; unreachable blocks removable only if CFG and handler edges prove unreachable. | removed IDs, live sets, output equivalence |
| Loop invariant motion [E] | compute dominators/back edges/natural loops; invariant operands defined outside or invariant; preheader; only safe pure nontrapping operations with dominance and no visible effect (avoid speculation of unsafe op); otherwise reject with reason. | before/after on eligible IR preset, dependency explanation |
| Loop unrolling [E] | statically known small canonical loop, bounded count, no break/continue/throw/call alias risks; clone body with correct substitutions, remainder or reject unsupported; never change iteration order. | known 4-iteration simple loop; count and logs; rejected dynamic case |
| Loop jamming/fusion [E] | two compatible adjacent counted loops with same bounds/step and demonstrably independent pure/local effects; no inter-loop dependency, no print/draw/call/throw/global effects unless order equivalence proved; else refuse transformation. | real transformed lab IR and rejected dependency case |
| Peephole [M/E] | target-local safe patterns e.g. MOV R,R removal, jump to immediately next label when handler semantics unchanged; run after assembly selection or IR local patterns with explicit label; no float `x+0` rewrite unless proven safe for -0. | before/after assembly/IR window, exact proof/reason |
| Machine idioms [E] | explicitly defined target idioms, e.g. load-immediate instruction selection and eliminate redundant moves; lab demonstrates safe strength reduction only under stated integer bounds, not unconditional JS bitshift replacement. | semantic guard, equivalent log; unsupported examples |

Use conservative production pass settings: folding mandatory implemented; CSE/DCE enable only after differential tests; otherwise available as actual computed Lab passes with explanation. Loop labs must run transformation and bounded interpreter comparisons on eligible fixtures, not static slides. Show why pass not applicable. Avoid aggressive register optimization until correctness. Record per change `{pass,beforeIds,afterIds,reason,preconditions,sourceSpans}`. Metrics instruction/temp/block counts, fold count, removed nodes, execution instruction count on bounded deterministic run; wall-clock measured only if actual benchmark and environment stated.

**Frontend:** Optimize sidebar, pass checklist (default safe passes, Reset defaults, No optimization), compare before/after, synchronized selection and change highlights, DAG graph, change replay, rule explanation, stats with exact denominator and no invented performance. For loop labs, preset selector + eligibility checklist + real interpreter logs + transformed output. Target peephole page shows assembly before/after and reverification. On changing options recompile and label old results stale.

**G7:** constant fold tests incl nested literals, negative remainder, zero check independent of opt, safe integer-limit fixture built from legal source e.g. `2147483647 * 2147483647` not illegal oversized literal; negative-zero case, CSE invalidation, DCE preserving effects and errors, before/after TAC interpreter equivalence across all demos. Each E topic has executable fixture and rejection explanation. CFG verification after each pass. Do not enable unsafe transformation merely to show a reduction.

---

## 11. Phases 8–10 — mandatory target generation, assembly and assembly-to-JS [M]

This is the central architectural revision. Assembly is not an optional analysis listing; it is the only production input to the final backend. The proposed PCASM is a documented virtual register ISA with a textual assembly format, explicit frame/global storage, jump labels, bounded register bank and real interpreter. It remains distinct from TAC (instruction selection, register allocation, loads/stores, frame layout and branch resolution happen here). If Phase 0 discovers a teacher-mandated different ISA, keep front/middle-end and replace this target contract via ADR, implement its actual assembler/translation semantics and tests. Do not call virtual assembly native machine code.

### 11.1 Phase 8 — liveness, register allocation and frame layout [M]

Input optimized typed TAC + CFG. Compute `USE[B]` (uses before def in block), `DEF[B]`; iterate backward until stable `OUT[B]=∪IN[S]` over successors including conservative exception successors; `IN[B]=USE[B] ∪ (OUT[B]−DEF[B])`. Track instruction-level live-before/after in reverse; label globals/slots separately from allocatable temps. On exception edges, only values valid at handler entry; handler reads canonical slots, not discarded temporary results. Include calls and all effects in analysis; no incorrect liveness based only on source variable names. Show each iteration and changed sets, use/def and successors. Explain conservative may-liveness vs exact dynamic future. Verify fixed point and per-instruction consistency.

Register allocator default: **interference-graph allocation with greedy coloring** (single default; ADR-006). Linear scan is an optional lab comparison only, never the default. Build the graph from simultaneous live values and def-vs-live-out; greedy coloring deterministic order. Use interference graph allocation as default for simplicity of correctness on non-SSA CFG: edge for simultaneously live temps, def interferes with live-out except self; explicitly include operand pairs read together; choose order by degree desc then temp ID, assign first available among R0–R3, spill when none. Conservative graph acceptable; verify no interfering temps share location. R4/R5/R6 reserved scratch, not assigned to temps, R7 reserved for implementation scratch or unused. Registers are per-frame tagged values, callee gets fresh bank (no caller-clobber issue); this is VM calling convention, not physical CPU ABI. User local/param variables always canonical frame slots, globals global slots; only temps allocated. Spilled temp assigned own frame slot. Handle live temp across call because register bank per-frame retained. For a binary op with both operands spilled, load into R4/R5, compute into destination allocated reg or R6, store spill after. For call args, each is location descriptor or staged vector (see ISA below) so arbitrary arity does not exhaust scratch regs. Avoid overwriting allocated source before reads; operation reads all sources then writes. Edge transitions share same allocation globally per function; no parallel move unless allocation changes; verify definitions dominate along all incoming paths or spill/define at each arm.

Frame layout: header logical caller link, return PC, result destination, saved handler depth (managed VM metadata); param slots in declared order; local slots by symbol ID; spill slots; register bank. Slots zero-based within function, uninitialized sentinel until declaration/param binding; globals separate. ActivationRecord table shows offsets as **slot indices**, not native byte addresses; optionally `slot×8` illustrative byte offset only if a concrete byte layout is actually implemented (do not claim native layout). No static link (top-level functions). Return address/handler stack visible in actual VM trace. Resource caps on stack depth. Register/Address descriptor table shows temp -> register/slot, register -> temp(s) over lifetime, memory locations. Spilling creates real LD/ST instructions.

**Frontend:** Target -> Liveness (CFG and USE/DEF/IN/OUT grid, iteration replay, selected instruction live set), Interference (graph nodes temps, edges with reason, color/register legend, spill markers), Allocation (order, candidate regs, chosen reg or slot, register descriptors), Frame layout (params/locals/spills, function picker). Click TAC temp -> lifetime, graph, emitted assembly instructions. Register count is fixed by ISA default; optionally lab experiment 1–4 allocatable regs with recompute, same runtime semantics.

**Gate G8:** liveness fixtures hand verified incl loop, branch join, calls, exception edges; forced spill fixture with >4 mutually live temps; no conflicting allocation; frame layout valid, recursion frames separate. Target results real, not cosmetic. No final Run until assembler/backend ready.

### 11.2 Phase 9 — PCASM textual assembly and ABI [M]

Input allocated TAC. Output `.pasm` plain text plus debug origin sidecar. Define exact versioned syntax, assembler, validation, bytecode/decoded program and independent VM. PCASM uses typed tagged values rather than pretending JS strings fit native registers. Each register holds one Value (`int`/`float` number, `bool`, `string`, `color`); tags may be metadata with runtime verification; `void` no stored value. Width/number behavior same as §2.4. Program metadata and symbol names are escaped/canonical IDs, never raw JS identifiers. Constant pool supports exact numeric representation incl `-0`, Unicode, strings with semicolons/quotes/closing script tags safely encoded; no NaN/Infinity immediate unless explicitly encoded as tagged special numeric value (normally computed, not emitted). Directives and operands grammar below. `;` starts comment only outside JSON string. Whitespace irrelevant outside quoted strings. All identifiers ASCII stable generated IDs. Every line has instruction address after label resolution; source map separate and versioned, not used for execution semantics.

```text
.pcasm 1
.canvas 800 600
.globals 1
.global 0 int
.entry __init
.render __render             ; or .render none
.const c0 int 50
.const c1 int 3
.const c2 int 100
.const c3 int 700
.const c4 color "#3b82f6"
.const c5 int 0
.func __init params=0 slots=0 ret=void
  LDI R0, c0
  STG G0, R0
  RETV
.end
.func __render params=0 slots=0 ret=void
  HOSTV clear, []
  LDG R0, G0
  HOSTV draw_rect, [R0,c2,c0,c0,c4]
  LDI R1, c1
  ADD.i R0, R0, R1
  STG G0, R0
  LDI R1, c3
  GT.b R2, R0, R1
  JZ R2, L_done
  LDI R0, c5
  STG G0, R0
L_done:
  RETV
.end
```

This example is an illustrative valid target listing for `canvas(800,600); let x:int=50; on_render {clear(); draw_rect(x,100,50,50,"#3b82f6"); x+=3; if(x>700){x=0;} }`. Actual allocator may emit different registers/labels but same output. In real export, every source/TAC origin recorded. Format exact: header/directives before functions, one `.pcasm`, `.canvas`, `.globals`, `.entry`, `.render`, zero+ `.const id type literal`, function declaration `.func id params=N slots=N ret=T` plus `.param index type` for each parameter and `.slot index type` for typed user/spill slots (omittable for zero slots; global declarations `.global index type` mandatory for production verification). `.end` terminates function. The typed global example declares `.global 0 int` after `.globals 1`; assembler must not infer slot type from first store. Label `ID:` unique per function. Commas and brackets parsed by tokenizer; comments/string parsing quote aware. Constants can be used directly only in operand lists where allowed; other instructions use register operands. Use distinct function/const/label namespaces, reject duplicate IDs. `G<n>` globals, `S<n>` frame slots, `R0..R7` registers. Param slots 0..params-1, all slot/global types explicit. Validate types of directives and ret, `__init` and render void/no params. No foreign files/macros/includes or raw JS in assembly. Define ABI in `docs/isa.md` with examples and grammar.

### 11.3 Instruction set (implement all used instructions)

| Opcode syntax | Meaning |
|---|---|
| `LDI Rd, cN` | load typed constant |
| `MOV Rd, Rs` | copy value/tag |
| `LDG Rd, Gx` / `STG Gx, Rs` | load/store global slot |
| `LDS Rd, Sx` / `STS Sx, Rs` | load/store current frame slot |
| `WIDEN Rd, Rs` | int -> float tag, same numeric value; explicit at typed boundaries |
| `ADD.i/f`, `SUB.i/f`, `MUL.i/f Rd, Ra, Rb` | typed numeric ops, suffix `.i`/`.f` result; allow numeric inputs under widening rule |
| `DIV.f Rd, Ra, Rb`, `MOD.i Rd, Ra, Rb` | IEEE division, JS remainder |
| `CONCAT.s Rd, Ra, Rb` | string concatenation |
| `NEG.i/f Rd, Ra`, `NOT.b Rd, Ra` | unary operations |
| `EQ.b`, `NE.b`, `LT.b`, `LE.b`, `GT.b`, `GE.b Rd, Ra, Rb` | typed strict equality or numeric comparison; `.b` denotes bool result |
| `JMP label` | set PC to resolved target |
| `JZ Rb, label` / `JNZ Rb,label` | bool false/true branch; otherwise advance PC |
| `CALL Rd, f, [locations]` / `CALLV f,[locations]` | snapshot args left to right (already evaluated), new frame, bind args, caller PC continuation; value/void call respectively |
| `RET Rs` / `RETV` | return to caller or host invocation completion; pop frame/handlers; write result if requested |
| `HOST Rd, builtin,[locations]` / `HOSTV builtin,[locations]` | whitelist typed builtin; canvas metadata excluded; value/void respectively |
| `READ_FRAME Rd` / `READ_TIME Rd` | tick state int/float |
| `PUSH_H label`, `POP_H` | install/remove current-frame handler, label is catch entry |
| `GET_ERR Rd` | consume pending user exception at handler entry, string |
| `THROW Rs` | user string exception, dynamic unwind |

`locations` lists registers, `Sx`, `Gx`, `cN` with type checking; snapshot all before call/host operation so later writes cannot change arguments. Core instruction descriptors are opcode, arity, operand kinds, effects, verifier and execution mapping; use registry in assembler/disassembler/help. Register type tracking at merges may be union/unknown; enforce runtime tags and validate statically where provable; reject read-before-defined via dataflow for reachable normal paths; exception entry resets temp register validity (catch reloads slots). Stores permit exact tag or explicit WIDEN emitted; call params/returns exact or widen before boundary. Discard nonvoid call result via `CALL Rd` to scratch or explicit documented discard opcode; never use CALLV for wrong signature. RET may only be reached with correct return type. `__init`/`__render` host invoked in fresh frame; no implicit JMP across functions. Branch targets are valid instruction indices inside function (not `.end`); ensure explicit RETV on normal exit. `PUSH_H` stores frame ID and catch target, `POP_H` must match current frame; normal exits clean up. Runtime user throw removes nearest handler record, unwinds intervening frames, invalidates abandoned registers in target frame, sets pending string, jumps catch PC, `GET_ERR` reads exactly once. Return cleans frame handler records. Uncaught throws diagnostic original throw span + call stack, stop run. No user interception of resource limits/invalid instruction/host faults.

### 11.4 Instruction selection and emission

Map each TAC op using allocated location and scratch registers: emit loads for slot/spilled operands, typed ALU op, store spill/slot as necessary. Choose explicit WIDEN as needed. `STORE_SLOT` emits STG/STS; load snapshot uses LDG/LDS into chosen dest (spill via scratch); `MOVE` MOV or LDI; conditional branch JZ/JNZ then JMP for alternative; function/host call use assembled signature and location vector; exception ops map directly; RETV/RET. Allocate result scratch for discarded value calls. Branch target labels minted per function and retained; assembler resolves, not JS source parsing. Peephole pass only safe patterns, reassemble/revalidate after; preserve debug map and both text versions. Emit canonical formatting, constant dedup keyed by type and exact value (negative zero distinct); generate source map `{functionId,instructionIndex,originIds,span}`. Emit `program.pasm` before invoking translator; test that changing valid assembly immediate changes output, corrupting assembly blocks execution. Do not simply render TAC with MOV names.

### 11.5 Assembler (real parsing + verification)

Two passes: (1) tokenize text with string-aware scanner, parse directives, function boundaries, constants, instructions; collect labels and instruction indices, signatures, slot metadata; preserve assembly line/column. (2) resolve labels to local PCs, constants/functions/host IDs, validate operand count/kind/range, return signatures, metadata, register bounds, slot bounds, malformed literals, duplicate/unknown labels, no cross-function branches, legal entry/render, handler targets and balanced handler depth on reachable normal paths. CFG of assembly verifies branch/fallthrough, no normal entry to handlers, pending exception consumed, every reachable path has valid next PC or terminator; verify definite register definitions (intersection at merges, exceptional entries empty), and compatible known types; validate args count and static tags when known; remaining dynamic tag checks mandatory. Reject invalid assembly with assembly-phase diagnostics mapped to source when sidecar available. Never execute invalid assembly. No raw eval, includes, host arbitrary call, file/network access. Validate sidecar spans independently; debug info cannot alter semantics. Assemble text from scratch in Run/Export, not just use generator's in-memory instructions, so text is a genuine dependency. `AssembledProgram {version,canvas,globals,constants,functions,entry,render,debugMap}` with decoded typed opcode and resolved PC, serializable schema. A decoded instruction representation is sufficient (no claim binary native executable); optional binary encoding P.

### 11.6 Reference VM

Independent TS interpreter of verified assembled program; explicit `pc`, frame stack, register bank, slots, globals, pending exception, handler stack, tick state. Fetch, decode, execute one instruction; read sources before writing, update PC by next/jump/call/return; check tags and bounds; enforce step/call/command budgets. Trace state deltas with before/after PC, source span, registers/slots changes, calls, branches, errors and Canvas host command. Calls and throws use explicit frame operations, avoid unbounded JS recursion. This VM is actual executable assembly reference and optional step debugger; not substitute for assembly-to-JS backend. Use shared host specification and numeric primitives, but independent dispatch implementation to avoid common-mode codegen bugs. Compare against TAC interpreter and JS backend. Host receives whitelisted typed operations, returns typed color or void, stores ordered command/print logs.

**Frontend (Phase 9):** assembly listing with line numbers, function/label folding, opcode/operand tooltips, source↔TAC↔assembly mapping, register and slot filters, download `.pasm`, copy, before/after peephole, assembler view with symbol/label resolution table and diagnostics, decoded instruction table/PC. Optional assembly Lab accepts manual text (explicitly separate current PixelCraft source, verified before execute, no raw JS). Button Step Assembly opens reference VM debug view. Label click jumps to target; CALL jump to function; show emitted instructions per selected TAC. Teacher can edit a constant in assembly Lab and verify changed output; production source remains unchanged. Include legend PCASM virtual ISA and ABI; no "x86" branding.

**Gate G9:** all TAC constructs generate actual valid assembly, independent assembler text round-trip, negative tests unknown opcode/label/register/slot/type/signature/invalid handler, spill assembly has real loads/stores, VM outputs correct deterministic Canvas logs; corrupt assembly rejected; changing constant changes VM result. Text output required for every successful compilation. Source and assembly errors mapped. ISA acceptance documented; if not confirmed, final teacher acceptance remains open.

### 11.7 Phase 10 — assembly-to-JavaScript backend [M]

**Input ONLY:** verified `AssembledProgram` produced by parsing `.pasm` text. Never pass AST, tokens or TAC to JS generator. Signature `emitJavaScript(program: AssembledProgram, options: JsOptions): JsArtifact`. Build deterministic executable JS source from opcode mapping: for each function create dispatch with `switch(pc)` (or generated array of trusted opcode handlers), each case implements that assembled instruction using verified operands, explicit PC transitions and frame helpers. Emit explicit register/slot/PC code, not a decorative assembly comment over AST JS. Frame stack/trampoline loop supports recursion and yields; no JS stack overflow from source recursion. Example shape (illustrative):

```js
// derived from PCASM __init instructions, not source AST
case 0: f.r[0] = constants[0]; f.pc = 1; break;
case 1: globals[0] = f.r[0]; f.pc = 2; break;
case 2: vmReturnVoid(f); break;
```

Map ADD/DIV/compare etc to typed JS operations (or trusted helper enforcing tag rules); jumps to verified numeric PCs; calls create frames; RET returns; handlers implement same documented ABI; HOST invokes whitelist bridge; tick reads runtime state. Each case checks instruction budget through dispatcher, allows cooperative chunks and stop. `Object.is` for testing special number values; encode constants using safe literal serialization (tagged `-0` rendered `-0`, JSON-escaped strings, escape `<`, U+2028/2029 for embedding). No raw source text interpolated into JS code or HTML, no dynamic identifiers from untrusted assembly; only generated numeric IDs and canonical escaped strings. Validate assembler output schema and version at translator boundary; generated JS deterministic except explicit metadata. Add debug JS line ranges per assembly instruction. Runtime host independent of AST.

Generated output contains source-derived functions represented by translated dispatcher, metadata and runtime contract; standalone `.js` export exposes documented `createProgram(host)` or equivalent, not hidden source compiler. Browser Run executes **generated JS** in trusted worker using Blob worker module generated from validated code + fixed runtime prelude (or approved sandboxed script mechanism); do not use user arbitrary JS/eval on main thread. Separate workers for compilation and execution; assembly reference VM remains test/debug alternative with distinct label. If CSP disallows blob worker, provide supported packaged local build/worker integration and report limitation; no silent AST fallback. Standalone HTML includes generated JS and runtime, self-contained offline, executes safely with resource bounds and stop controls. Worker loading for `file://` may vary; test actual offline HTML in target browser; prefer inline Blob script for exported standalone HTML with verified browser compatibility, or cooperative bounded main-thread dispatch only for export with strict yield/stop if worker unsupported, explicitly label that documented fallback; Studio always isolates long jobs.

### 11.8 Evidence of real assembly dependency (mandatory)

1. Integration spy/test ensures compiler calls `emitAssembly` → serialize text → `assemble(text)` → `emitJavaScript(assembled)`; AST-to-JS not imported by production pipeline. Verify generated JS has mapped instruction cases and debug provenance; assembly byte/text hash and JS artifact metadata tie compilation versions.
2. Compile simple source `print(2+3);` -> TAC -> assembly -> JS -> prints 5. Modify a legal emitted constant in assembly text to another value, reassemble/translate -> corresponding changed output; source unchanged. Invalid opcode/label fails and no JS execution. Test manual assembly Lab independent of source.
3. For all demo programs and bounded random typed expressions/programs, compare reference TAC, optimized/unoptimized assembly VM, generated JS execution ordered host logs, print output, globals where observable, throws/handler behavior, frame/time and final state. Run fixed ticks with deterministic host. Compare runtime exceptions by normalized source reason, not exact JS stack; compare -0/NaN via normalized tagged representation. Check generated JS syntax using actual Node or browser module import in test sandbox. Legacy AST backend only on previously supported valid subset; do not let its known bugs override specification.
4. Teacher can follow selected AST expression to TAC, allocated register, emitted assembly, decoded PC, generated JS line and runtime effect; clicking assembly row highlights JS case. Include direct assembly export and fresh import as demo evidence.

**Frontend (Phase 10):** Target -> Assembly-to-JS side-by-side code panes with synchronized highlight, assembly source/PC on left JS on right, `How it works` opcode mapping and frame ABI, export JS/HTML, status "assembled and verified" only when actual pass succeeds, assembly/JS diagnostics. `Run` uses generated artifact; show backend name `PCASM → JS` and current compilation ID in Canvas. Reference VM button says "debug assembly VM". Show provenance/hash in Evaluate evidence. Compare optimized/unoptimized selection with recompile, not two unrelated code snippets.

**Gate G10:** assembler-to-JS works for every construct, tests above pass, no production bypass, direct text mutation proof and invalid assembly block, offline export tested. If teacher requires native ISA, gate not accepted until that target is implemented/approved.

### 11.9 Target data/UI examples for viva

For source `let x:int=10+5*2; print(x);`, no-opt TAC has multiply/add/store/load/host; optimize folds to 20. Target allocation may choose R0, R1; listing includes `.const ... int 20`, `LDI`, `STG`, `LDG`, `HOSTV print`, `RETV`. Show quadruple row → temp location → emitted assembly instructions → generated JS cases. For spills use function with at least six independently evaluated arguments live at call; show actual spill slot and corresponding `STS/LDS` (location vector may read spill directly for call, but separate arithmetic fixture must demonstrate loads). For branch demo show unresolved backpatch -> final label -> assembler PC -> JS branch. For recursion show two active frame records with same local slot names but different values. For throw show handler stack before/after and catch binding. For `on_render` show init frame, render frame per tick, global x persists.

### 11.10 Alternative if teacher requires conventional assembly

Confirm exact architecture and whether VM assembly counts. If teacher explicitly requires MIPS/RISC-V/x86, define a supported ISA subset and actual ABI, machine registers, memory/stack representation, typed value layout, helper runtime calls for strings/colors/canvas/floating ops and exceptions. Use established assembler/emulator or implement validated subset with documented instruction semantics; generate actual legal architecture-specific assembly, translate/emulate it into JS with deterministic host bridge (e.g. decode instructions into JS dispatch). Use official ISA/ABI docs for selected target and test against assembler/emulator; no renaming PCASM opcodes to MIPS/x86 without semantics. WASM text is another standard assembly-like target but stack-based and distinct from register allocation; only choose with teacher approval and implement WAT validation/assembly and execution/JS adapter as required, not call JS glue a WAT-to-JS translator unless it actually translates. Keep target interface stable. Do not build two full backends unless required. This plan's PCASM default is the feasible browser-first proposal, not an assertion of the teacher's acceptance.

---

## 12. Phase 11 — runtime, Canvas, safe execution and offline exports [M]

**Depends on G10.** Browser runtime is a host for assembly-derived JS, not a source compiler. Implement shared host function signatures and deterministic fake host for tests. Canvas renderer receives ordered validated command batches from worker; use main thread only for drawing bounded batches (OffscreenCanvas optional if supported; same log semantics). Never execute user text via `eval`, `new Function` or DOM injection. Compiler and execution workers separate, protocol versioned and run-scoped.

### 12.1 Host, tick model and limits

- `init` invoked once with fresh globals/frame. Canvas dimensions taken from assembled metadata. Render optional. Use fixed dt=1/60 simulation seconds; real scheduler `requestAnimationFrame` accumulates elapsed time, process at most e.g. 5 ticks per callback, cap/drop excessive debt, report if throttled. `frame` increment only after successful tick, `time=frame/60`; pause freezes simulation; step executes exactly one tick; deterministic tests bypass wall time. Speed slider modifies playback scheduling, not source timestep. Queue one in-flight tick or bounded batch; don't enqueue unbounded work; stop animation on uncaught exception. No implicit clear.
- Canvas commands: filled rect (`fillRect`), circle (`beginPath`, `arc`, `fill`), line (`beginPath`, `moveTo`, `lineTo`, stroke width 2), pixel 1×1, text 16px monospace/top baseline, clear entire canvas. Normalized color values use hex/rgb/rgba as defined, JS runtime clamps nonliteral channels; invalid nonfinite host args or negative radius handled consistently as host diagnostic (not user exception). `print` uses textContent/console log, not innerHTML. Record structured log with command, args, frame, sequence ID, source origin; clip display to bounds without changing program semantics.
- Default configurable safety limits: source 256 KiB, lexer/AST/IR/assembly size caps, grammar worker caps as §7, execution 100k instructions per init/tick (choose calibrated limit and expose), call depth 256, max 4096×4096 canvas, max 10k draw commands/tick, max 2k console lines retained and total output bytes cap, string length cap, bounded message batches. Resource-limit diagnostic explicit; no silent truncation of execution semantics (console UI may show bounded tail and dropped-line count). Cap compile worker elapsed time, terminate on Stop/timeout. VM dispatch checks budgets inside loops and calls. Trusted worker script may be terminated immediately even if hostile source infinite-loops. Do not treat worker alone as a security sandbox for arbitrary JS; only verified ISA-generated code permitted. No source-provided URLs, DOM/network/file access. CSP and local bundled assets; sanitize SVG labels/HTML exports; generated JS string escaping for `</script>` and `<`; escape filename/title in HTML. Tests include malicious-looking strings that must print literally.
- Worker messages `{version,runId,type,payload}`: start(compiled artifact), tick(n bounded), pause, reset, stop, step; results ready, commands, console, stateDelta, error, done, limit. Validate runId, schemas, bounds, whitelist host command names/arg types in main thread. Ignore stale messages after new run/edit; terminate old worker on new run. Compile auto-preview optional debounced tokens only (P), explicit Run for execution; don't re-run on every keystroke. Stale output labeled.

### 12.2 CLI and artifacts

Keep existing CLI path and options where available. Proposed `npm run compile -- examples/animation.pxl -o output/animation.html --tokens --ast --symbols --tac --asm --js` (adjust actual command to current package scripts; document). Options `--tokens`, `--ast`, `--symbols`, `--tac`, `--asm`, `--js`, `--no-opt`, `-o`, `--trace`, `--json` (optional structured export), `--run-ticks N` deterministic fake host test, assembly-only command `assemble file.pasm` and `translate file.pasm -o out.js` (actual CLI syntax documented). Compile always produces assembly artifact even if JS/HTML display suppressed; write outputs atomically only on success; never overwrite source; clear exit code 0 success, nonzero input/compile/runtime/I/O failure, stable human diagnostic format. No dependence on DOM in Node. Source file names `.pxl`, output `.pasm`, `.js`, `.html`, optional `.map.json` for provenance. `--no-opt` still runs semantic constant checks, TAC, target, assembler and JS translator. Standalone HTML opens locally without internet, contains styles, canvas, console, generated assembly-derived JS and runtime; use safe embedding and execution limits. Test both offline Studio build (local static server or installed offline app, no internet needed) and direct local HTML export (`file://` target browser). Do not promise double-click Vite dist works if module/worker policies disallow it; provide documented one-command local server with bundled dependencies or optional single-file Studio export. No backend required.

### 12.3 Execution UI

Canvas dock controls Run/Stop/Pause/Resume/Step tick/Restart, frame counter, time, dimensions, speed, fit/zoom, export PNG; inspector `Execution -> VM trace` (actual reference VM or instrumented generated JS, clearly distinguish) displays function, PC, opcode, registers, global/local slots, stack frames, handlers and pending exception, before/after values, source/assembly link, step instruction and run to breakpoint (P breakpoint). `Execution -> Runtime Errors` shows original source location, assembly PC, call stack, caught vs uncaught events, host/budget faults. Caught user exception is an event, not failing compile or uncaught error. Stop button always reachable; runtime diagnostics do not erase compiler artifacts. User can compare reference assembly trace and production generated JS output under fixed ticks, labeled engine. Provide static source and animated demos, no artificial screenshot.

**G11:** Run executes assembly-derived JS through worker, fixed-tick expected log matches reference VM/TAC, animations and static drawings display, Stop and infinite loop tests responsive, uncaught error stops, pause/step correct, logs bounded, source string injection tests pass, CLI same core and flags, standalone HTML offline test and static build offline documented. No unhandled promise/worker failures left unexplained.

---

## 13. Phase 12 — error system, cross-phase traceability, evaluation dashboard [M]

### 13.1 Complete error catalogue (shared throughout all gates)

**Namespace resolution (ADR-007):** the codes in this table are legacy aliases.
The single source of truth is `docs/diagnostic-registry.md`, which assigns
globally unique stage-prefixed codes (`LEX SYN SEM TYP CTL GRM ICG OPT TGT
ASM JSG RUN IOF`). Emit primary codes only; show legacy IDs as aliases.

Build stable diagnostic codes and actual invalid fixtures. Error drawer groups by phase and severity; include source line/col, excerpt and caret, related symbol/production/assembly line and hint; where no source span (I/O, arbitrary grammar), show exact relevant location or artifact rather than invented line 1. Default stop after first failed production phase while collecting errors of that phase (lex all bounded; syntax/semantic up to 20 by default). Later phases skipped, earlier artifacts preserved. Grammar Lab invalid grammar or conflicts isolated. Runtime errors occur only after successful compilation; user throws/catches separate from compiler errors.

| Phase | Example codes / trigger | Expected behavior |
|---|---|---|
| Lexical | L001 unexpected char `@`; L002 unterminated string; L003 invalid escape; L004 lone `&`/`|`; L005 `3.`; L006 `12abc`; L007 int overflow; L008 nonfinite float literal | recover scanner, show DFA error transition, block syntax |
| Syntax | P001 missing delimiter; P002 expected identifier/type/expression; P003 invalid statement/chained assignment; P004 nested fn/render; P005 bad for header; P006 bad switch/try structure | partial CST if available, expected/found, panic recovery, block semantic |
| Semantic names | S001 undefined variable; S002 undefined function; S003 duplicate declaration; S004 assignment to const/read-only/function; S005 nonfunction call; S006 out-of-scope/catch | lookup trace, related declaration where applicable |
| Type | T001 initializer/assignment mismatch; T002 operator mismatch; T003 condition not bool; T004 wrong argument count/type; T005 invalid color; T006 void value; T007 bad return; T008 invalid switch label/type/duplicate; T009 throw not string; T010 known zero divisor | rule explanation, expected/actual, block ICG |
| Semantic control | S010 missing return; S011 break/continue outside loop; S012 return outside fn; S013 multiple render/canvas; S014 canvas args/top-level/range; S015 color component range | context and span, block ICG |
| Grammar Lab | GR001 malformed grammar; GR002 invalid epsilon/start; GR003 parser conflict; GR004 unsupported grammar for parser; GR005 resource limit; GR006 ambiguous witness | separate status, conflict not automatically ambiguity, exact evidence |
| ICG | I001 unresolved backpatch; I002 invalid operand/control edge; I003 temp use before definition; I004 handler depth mismatch | internal compiler fault with originating node/IR, block optimize |
| Optimization | O001 invalid transformed IR; O002 unsupported pass (warning/skip with reason); O003 equivalence failure (test failure, not fake runtime proof) | block for internal error; valid no-op for unsupported pass |
| Target | C001 allocation conflict; C002 illegal frame; C003 unsupported lowering; C004 invalid target instruction | block assembler |
| Assembly | A001 syntax/directive; A002 unknown opcode; A003 invalid operand/register/slot; A004 duplicate/unresolved label; A005 invalid signature/entry; A006 control-flow/handler verification | assembly line/col, source map if available, no JS |
| JS generation | J001 schema/version; J002 unmapped opcode; J003 code emission failure | no execution, explicit backend diagnostic |
| Runtime | R001 uncaught user throw; R002 instruction limit; R003 stack limit; R004 host geometry/value fault; R005 invalid runtime state; R006 worker/CSP/start failure; R007 output budget | stop as applicable, show PC/source, preserve last valid output |
| I/O | IO001 read/write failure; IO002 unsupported format; IO003 invalid encoding/size | no silent overwrite, helpful message |

Actual legacy error IDs can be preserved via alias mapping; tests assert code and phase plus meaningful message subset rather than brittle full punctuation. Maintain one registry with fixture links. Error pages include `Load invalid example` button (confirmation before replacing edits) and "what would fix it" without automatically altering program. No static examples masquerading as current errors.

### 13.2 Cross-phase inspector and evaluation mode

Create `OriginMap` graph linking tokenId, CST production application, AST id, SymbolId, TAC id, optimization old/new IDs, allocation temp location, assembly function/PC/line, generated JS range, execution event. For a clicked item, show related artifacts, not all textual matches; highlight source and provide back link. When optimized away show explanation and remaining mapping, not fake PC. Global search indexes keyword, phase, parser, error code, symbol, production, demo, question. Teacher mode has one-key jump (document keyboard shortcuts), large fonts, collapsible dock and artifact fullscreen. Every phase page includes at least one `Explain this result` panel: input -> algorithm rule -> concrete current step -> output, with definitions in plain English. Include copyable report tables and print CSS. Use actual computed statuses and test run manifests with timestamp/commit; distinguish feature implemented vs test run vs teacher approval.

Evaluation navigation deliverables:

- **Requirements checklist:** matrix `requirementId, topic, route, implementation evidence (file/symbol), fixture, test status, run artifact, teacher acceptance`. Jump to view and load demo. No manual all-green badge. `Not tested`, `failed`, `passed`, `not applicable`, `pending teacher approval` distinct. Include latest assembly condition as explicit gate. Export Markdown/CSV report.
- **Viva bank:** minimum 50 nonduplicate questions covering W1–W16, tagged phase/difficulty, concise correct answer, `Show in app` route and fixture, follow-up question. Examples: what is DFA vs regex; why longest match; how epsilon affects FOLLOW; why CLR vs LALR conflict; RD vs LL; AST vs CST; how type checking differs from syntax; what activation record means; backpatch makelist/merge; TAC vs assembly; how spill works; how `--no-opt` affects validity; how assembly-to-JS is proved; what happens with infinite loops. Include limitations: undecidability of ambiguity, conflict ≠ proof, virtual ISA ≠ native, optimizations preserve effects, fixed simulation timestep vs wall clock. Answers reviewed against sources and current app; no model-generated unverified claims.
- **Self-test:** multiple choice and short answer with reveal/rationale, randomized optional but deterministic seed for demo; wrong answers link to exact page. No external AI needed. Include worked grammar questions with computed answer, not static answer if input changed.
- **Demo walkthrough:** guided ordered steps with prev/next, current code fixture, route, expected evidence and speaking cue. Do not overwrite unsaved source automatically. Offline demo reset to known fixture and options. Checklist can export teacher-ready evidence bundle.
- **Cheat sheets:** concise DFA state legend, token/keyword table, precedence, EBNF/BNF/nullable, FIRST/FOLLOW formula, LL/LR rules and notation, SDD, scope/type, TAC/backpatching, optimization guards, liveness formulas, register allocation and PCASM ABI/instructions. Link to live calculation. Accessible printable layout.

### 13.3 Complete course coverage map (from supplied v1 plan)

| Week | Course topic | Actual route/evidence |
|---|---|---|
| W1 | Compiler intro, phases, language processing system | Home pipeline; compile walkthrough incl assembly |
| W2 | Error types, symbols, lexical analyzer | Errors drawer, scope table, DFA traces |
| W3 | Grammar ambiguity, precedence, associativity | Syntax/Grammar Lab witness, expression tree |
| W4 | Left recursion, left factoring, parser types | Grammar transforms and comparison |
| W5 | Recursive descent, FIRST/FOLLOW, LL(1) | RD trace, set iterations, predictive table |
| W6 | Closure/GOTO, LR(0), SLR(1) | LR state automata, ACTION/GOTO and trace |
| W7 | CLR, LALR, operator precedence | Canonical/merged LR and relation matrix |
| W8 | Midterm revision | Self-test and viva bank |
| W9 | Semantics, SDD, binary-to-decimal | Semantic SDD and binary lab |
| W10 | SDD syntax tree, symbol table, TAC, runtime environment | Annotated CST/AST, scopes, ICG, frames |
| W11 | Activation records, ICG and TAC kinds | Frame layout/actual stack, TAC rows |
| W12 | Triples, quadruples, indirect triples, backpatching | ICG representations and trace |
| W13 | DAG, optimization, loops, unrolling | Optimize graph and transformation labs |
| W14 | Loop jamming, folding, redundancy, peephole, machine idioms | Optimize actual transformations and guards |
| W15 | File handling, liveness, target generation | File tools, IN/OUT, registers, assembly, assembler, JS |
| W16 | Project/PBL | Entire app, demonstration and report |

This map is inherited from the supplied implementation plan, not independently verified against the unavailable teacher PDF. When provided, attach actual syllabus and solved examples to audit, add exact page/lecture references, and run matching fixtures. Keep all requested topics even if extra to course.

**G12:** all navigation links functional; diagnostic fixtures and phase stop verified; origin links work through assembly and runtime; viva/demo/checklist covers every required topic and no false green; teacher fixtures evaluated or explicitly pending.

---

## 14. Phase 13 — testing, release, final report and demonstration [M]

### 14.1 Test strategy and directory contracts

Use existing framework or Vitest. Add unit tests per algorithm, goldens for small hand-computed sets/tables/trees, property tests with seeded bounded inputs, differential tests across engines, integration tests for stage order, browser end-to-end tests (Playwright or equivalent existing), offline manual verification. No flaky random seeds, no relying on timing for correctness. Test fixture has source/grammar/assembly, expected phase/status, diagnostic codes/spans, expected normalized logs or table facts, optional fixed tick count, provenance. Store expected values independently, not regenerate golden outputs from system under test without review. CLI and UI share fixtures and core. Test report states actual command, test count/pass/fail/skips, commit, runtime environment and date. Skipped required tests block release until explained/resolved; don't fabricate test counts.

| Area | Minimum release checks |
|---|---|
| Registry/lexer | exact 37 words and each reachable; all operators/delimiters; raw vs decoded strings; maximal munch; valid/invalid numbers; ASCII/Unicode; CRLF, line spans, EOF; trace/graph consistency for blank/error lines; token counts; NFA/DFA agreement |
| Parser | every statement, precedence/left association, nested expressions, error recovery and termination, CST/AST shape; BNF/LL grammar acceptance compare on corpus; invalid syntax stage only |
| Grammar Lab | nullable chain, FIRST/FOLLOW fixed point, epsilon, recursive/factored grammars, LR0/SLR/CLR/LALR distinction fixtures, operator precedence, ambiguity witness, bounded no-witness status, cancellation and caps; normalized table oracle |
| Semantic | every type/operator combination, widening, const, read-only, symbol lookup, shadowing initializer, recursion, no forward refs, duplicate params, call/return, scope, switch duplicates/labels, try/catch scope, throw type, static-zero with opt both ways, canvas literal/range |
| ICG | typed TAC and backpatch completeness, CFG branches/loops, short-circuit and operand snapshot across side-effectful calls, switch no fallthrough, exception control and no leaked handlers, TAC interpreter, representation consistency |
| Optimization | fold nested constants, `/`, JS `%`, strings, bool, unsafe ints, negative zero, nonfinite, CSE with invalidation, DCE effects, loops eligibility, peephole; CFG invariants and opt/no-opt equivalence |
| Target/assembly | fixed-point liveness including loops/exception, interference and spills, actual loads/stores, recursive frames, parameter/return tags, labels, corrupt assembly rejection, verified handler behavior, legal constant mutation changes output |
| Assembly-to-JS | strict backend input contract, no AST bypass, actual assembly parsing in integration, deterministic syntax, debug mapping, ordered outputs equivalent TAC/VM/JS, malformed assembly blocks JS |
| Runtime | static graphics, render ticks, pause/step/reset, persistent globals, print/caught/uncaught, infinite loop and recursion limit, command caps, injection strings, stale worker handling, offline export |
| UI | splash skip, 37 cards, sidebar/dropdowns/links, line DFA, all parser tabs and conflicts, drawer symbol/error click, trace controls, tables export, Canvas stale flag/Stop, presentation and keyboard, file handling, no placeholder/fake data |

Regression fixtures explicitly include original spec L1–L13, P1–P13, S1–S23, F1–F11, G1–G10, E1–E5 *intentions*. Adapt old codegen assertions (`pc_x`, `__run(__render)`) to true assembly/JS ABI assertions; old direct JS strings are not release requirements. Fix malformed old examples missing annotations and illegal integer literals. Preserve error semantics; compare old valid outputs where possible. Add tests for switch and try/catch across all phases. Include program-generated multiple errors, invalid grammar, unknown assembly opcode, timeout.

### 14.2 Required standalone demo corpus

Store examples with README and expected output; all snippets below valid under §2 except explicitly invalid. Keep original basic shape/variables/loops/checkerboard/animation examples from old repo if present; supplement, not overwrite working examples without reason.

**D1 Static shapes**
```pixelcraft
canvas(800,600);
draw_rect(100,100,100,50,"#3b82f6");
draw_circle(300,150,50,"#ef4444");
draw_line(50,300,400,350,"#22c55e");
draw_pixel(10,10,"#ffffff");
draw_text("PixelCraft",100,180,"#ffffff");
```
Expected one each shape and text, no render ticks. **D2 Fold/type** `let x:int=10+5*2; let h:float=7/2; let r:int=-7%3; print(x); print(h); print(r);` prints 20,3.5,-1, opt/no-opt match. **D3 Loop** `for(let i:int=0;i<10;i+=1){draw_rect(i*60,100,50,50,"#3b82f6");}` ten rects x 0..540. **D4 Checkerboard** nested for rows/cols 0..9, `if ((r+c)%2==0)` alternating #3b82f6/#0f172a; 100 draws (one tick if in render).

**D5 Main animation**
```pixelcraft
canvas(800,600);
let x : int = 50;
let speed : int = 3;
on_render {
  clear();
  draw_rect(x,100,50,50,"#3b82f6");
  x += speed;
  if (x > 700) { x = 0; }
}
```
Expected first three rect x: 50,53,56, clear before each; `frame=0,1,2` at starts and time 0,1/60,2/60. Use demo for teacher phase walkthrough. **D6 Built-ins** `on_render {clear(); draw_circle(100+frame%600,300,20,rgb(255,120,0)); print(time);}`.

**D7 Switch / no fall-through**
```pixelcraft
let level:int=2;
switch(level) {
  case 1: { print("one"); }
  case 2: { print("two"); draw_circle(100,100,40,"#22c55e"); }
  default: { print("other"); }
}
```
Expected only `two` and one circle. Additional string and unmatched tests.

**D8 Recursion and exception propagation**
```pixelcraft
fn descend(n:int):int {
  if (n==0) { throw "bottom"; }
  return descend(n-1);
}
try { print(descend(3)); } catch(err) { print(err); }
print("recovered");
```
Expected `bottom`, `recovered`; frame unwinds, no outer print of result. Test recursion normal return separately: factorial with base return, 5 -> 120. **D9 Shadowing** `let x:int=7; { let x:int=x+1; print(x); } print(x);` -> 8,7. **D10 Short circuit** `fn side():bool { print("bad"); return true; } if(false&&side()){print("bad");} if(true||side()){print("ok");}` -> only ok.

**D11 Handler cleanup**
```pixelcraft
for(let i:int=0;i<2;i+=1) {
  try { continue; } catch(err) { print("bad"); }
}
try { throw "correct"; } catch(err) { print(err); }
```
Expected correct once, no leaked handlers (add independent uncaught throw after loop test to prove no accidental catch). **D12 Spill** function `sum6(a:int,b:int,c:int,d:int,e:int,f:int):int {return a+b+c+d+e+f;}` called with six nonconstant separately computed expression args, plus nested arithmetic live-temp fixture to force >4 simultaneously live; assert actual spill and result (choose input 1..6 ->21). **D13 String safety** print `"</script><script>bad</script>"` and escaped quotes as literal text only. **D14 Failure corpus:** `@`, `3.`, unterminated string, missing semicolon, `let x:int="hello";`, `y=10;`, `frame=3;`, `let x:float=5/(2-2);`, duplicate switch label, `throw 2;`, missing return, uncaught `throw "fail";`, `while(true){}` hits runtime limit. Include independently malformed assembly and grammar. **D15 Showcase** optional richer animation with moving shapes, loops, switch selecting colors, helper functions, guarded catch; keep source small enough for viva. No unsupported graphics features added just for visual appeal.

### 14.3 Presentation script and proof checklist

Recommended 8–12 minute walkthrough (adapt time to teacher):

1. Splash and homepage: purpose, 37 words, types, precedence, show compiler pipeline ending in assembly → JS → Canvas.
2. Load D5, Compile. Token summary and click line -> real DFA, master transition diagram, demonstrate `>=` or malformed char with separate fixture.
3. Show EBNF, BNF, FIRST/FOLLOW, RD call stack and CST vs AST. In Grammar Lab choose small LR grammar, inspect closure/GOTO and ACTION/GOTO; show CLR-vs-LALR conflict fixture and explain parser conflict vs ambiguity. Show all parser types available without claiming all accept production grammar.
4. Symbol table/scopes and type errors using D9 and invalid type fixture; SDD binary 1011→11; activation record with recursive demo.
5. ICG D2 or D5: TAC, quadruple/triple, branch backpatch and CFG. Optimize before/after D2, no-opt still valid. Liveness and register allocation; forced spill fixture available.
6. Open real `.pasm`; show LD/ST/ALU/branch/CALL; label resolution/PC; select one instruction and its generated JS. In assembly Lab change legal immediate and show new output; invalid opcode blocks execution. This is the mandatory teacher requirement, not just a visual.
7. Run D5 via assembly-derived JS; Canvas and tick step. Show exception D8, actual frame stack/catch and error drawer. Stop infinite-loop fixture safely if asked.
8. Export `.pasm`, JS, self-contained HTML; open saved HTML offline. Requirements evidence and test results; explain limitations (virtual ISA approval, ambiguity bounds, conservative optimizations, simulation tick, numeric representation). Use viva quick jump when interrupted.

### 14.4 Report and repository deliverables

- README: project objectives, install/run/build/test/CLI, offline instructions, short language reference, assembly ISA distinction, known limitations, screenshots from actual app, links to docs. Include platform versions and lockfile.
- Consolidated spec v2 or adopted ADR annex, full EBNF and machine-generated BNF/sets, lexer transition registry and diagrams, parser tables/fixtures, AST and semantic rules, ICG/TAC/CFG, optimization safeguards and before/after, target liveness/allocation/frame layout, PCASM ISA/assembler/JS mapping, runtime, security limits, tests and results, course traceability. Report chapters: Introduction, Language Design, Lexical Analysis, Syntax Analysis, Semantic/SDD, ICG, Optimization, Target Assembly, Assembly→JS/Execution, Testing/Results, Limitations/Future Work. Include code excerpts only from actual implementation, not this plan as if implemented.
- Required files: source repository, lockfile, docs/audit and decisions, fixture corpus, scripts, automated test suite, `dist` build or reproducible build command, exported sample `.pxl/.pasm/.js/.html`, diagrams/tables (SVG/CSV), evidence manifest with actual checks and commit, viva bank and demo script. No secrets, unrelated generated caches or personal data in release. Test on teacher's presentation machine/browser and offline before viva; keep portable backup of standalone sample HTML and PDF/print report if desired.

**G13 release acceptance:** clean build/typecheck/lint (or documented accepted project checks), all mandatory tests pass, every mandatory/E topic demonstrated on real data, no mock/silent fallback, PCASM or agreed ISA approved, assembly text actually parsed and required for JS, standalone HTML works offline, instructor-style samples checked if supplied, traceability complete. If any gate not met, mark project incomplete and list exact blocker; do not claim full course compliance.

---

## 15. Implementation dependency order and deliverable handoff for AI agents

| Gate | Phase | Core acceptance | Frontend acceptance |
|---|---|---|---|
| G0 | Audit | real baseline, compatibility/ISA ADR | existing app preserved |
| G1 | Foundation | registry/phase contracts/toolchain | shell/splash/home/editor |
| G2 | Lexer | actual DFA/token/traces | line/master DFA, summary |
| G3 | Syntax | production RD, grammar, CST/AST | grammar, tree, RD replay |
| G4 | Grammar Lab | all parser engines, sets/conflicts/transforms | tables/automata/replay/lab |
| G5 | Semantics | typed AST, symbols/SDD/returns | scope/type/SDD/frame views |
| G6 | ICG | valid TAC/CFG/backpatch/interpreter | all representations and trace |
| G7 | Optimization | real safe passes/labs and equivalence | DAG/before-after/metrics |
| G8 | Target analysis | liveness, allocation, spill/frame | graph/sets/locations |
| G9 | Assembly | text emitter, assembler, reference VM | assembly/label/PC views |
| G10 | JS backend | verified assembly→JS, no bypass | synchronized mapping/export |
| G11 | Runtime | Canvas/worker/CLI/offline | Run/Stop/tick/logs |
| G12 | Evaluation | diagnostic/origin/checklist | viva, self-test, cross-links |
| G13 | Release | integration and evidence | rehearsed complete demo |

Critical path G0→G1→G2→G3→G5→G6→G7→G8→G9→G10→G11→G12→G13. G4 can run concurrently after G3 on separate module branch; must merge before release. Build UI views alongside each core phase, never save all frontend until end. E labs may parallelize once IR contracts stable; keep actual algorithm outputs. Prioritize vertical slice (`print(2+3)` through assembly and JS) soon after TAC/target contracts available, then expand to all language features; do not postpone discovering backend feasibility until splash/visual polish done. Existing work may satisfy gates after evidence review; do not repeat working implementations unnecessarily. No calendar estimates without team size/current code/deadline; sequence by dependencies and acceptance, not artificial dates.

### 15.1 Per-phase agent operating instructions (copy into each task)

1. Read this entire contract and actual audit/decisions; inspect current git status and relevant code/tests. Do not assume earlier conversation. Identify current gate, dependencies and existing implementation. Reuse compatible modules and public API, avoid duplicating engines.
2. Define exact files/functions to change and acceptance tests from gate. Add failing regression fixture when fixing bug. Implement core algorithm first with structured trace and diagnostics, then wire frontend to real outputs. Use small commits; do not hardcode teacher examples as algorithm results or build fake UI. Do not change language without ADR and explicit scope approval. Don't use source-to-JS shortcut.
3. Run relevant unit/golden/differential tests plus shared build/typecheck and browser checks as feasible. Record actual output, skipped tests and blockers. Compare previously passing fixture outputs; migration tests preserve old behavior except approved changes. Keep phase work bounded; if missing prerequisite, implement adapter/contract or mark blocked rather than fabricate.
4. Deliver code and tests, updated audit matrix, docs explanation and actual demo steps (source/grammar input, route, expected/observed artifact). List changed files, decisions, remaining limitations and exact next gate. Update requirement evidence only when test run supports it. No background promises or invented test pass counts.
5. Definition of done for each phase: algorithm works on general supported input, edge/error cases tested, UI displays real outputs and handles empty/error/limit states, exports/cross-links where relevant, previous regressions pass, docs updated. If only partially implemented mark partial; never present as complete.

### 15.2 Non-negotiable final checklist

- [ ] Existing implementation audited and preserved; accepted spec changes recorded.
- [ ] Exactly 37 reserved words; full operators, explicit types and all stated language constructs.
- [ ] Real per-character DFA and per-line/master graph; token counts and lexical recovery.
- [ ] Complete production grammar, recursive descent/CST/AST, syntax recovery.
- [ ] FIRST/FOLLOW, transformations, bounded ambiguity witnesses; all requested parser algorithms and actual tables/traces/conflicts.
- [ ] Semantic checks, symbols/scopes, SDD, activation records; valid typed AST only.
- [ ] Real TAC, quadruples/triples/indirect triples, backpatching, CFG, independent interpreter.
- [ ] Real constant folding and all requested optimization demonstrations with safety/equivalence tests.
- [ ] Liveness, register allocation and real spills/frame layout.
- [ ] Approved assembly target, mandatory text generation, assembler validation, reference execution.
- [ ] JavaScript generated exclusively from parsed/verified assembly; mutation proof and bypass test.
- [ ] Canvas runtime, safe Stop/limits, deterministic tick, CLI, offline HTML.
- [ ] Full dashboard/sidebar/trace/export, splash/home, error/symbol drawers and evaluation mode.
- [ ] All release tests/evidence/report/demo completed; actual teacher approval of ISA/notation recorded or pending clearly marked.

---

## 16. References, research basis and unresolved decisions

### 16.1 Supplied project sources (design basis)

1. `PixelCraft_Spec (2).md`, v1.0, 5 October 2026: original locked language, lexer, EBNF/BNF, type rules, AST, semantic checks, folding, runtime, CLI, regression tests and roadmap. Old Python/direct AST JS/31 words explicitly superseded as described in §0; remaining language rules retained unless documented.
2. `PixelCraft_Language_Document (1).docx`, pp. 1–5: updated 37 words, switch and try/catch/throw, graphics and example syntax. New semantic details in §2.6 are proposed where this document is underspecified.
3. `PixelCraft Compiler Studio – Implementation Plan.md`, v1.0, 4 December 2026: R1–R18, W1–W16, TypeScript/browser architecture, UI layout, splash, registry, phase navigation. Supplied file ends at §5.5; this revision completes the implementation phases.
4. Latest user instruction: teacher requires assembly first, followed by JS/other execution target. No actual ISA or teacher PDF/solved tables supplied. No implementation repository provided in this conversation.

### 16.2 External research used for algorithm and architecture cross-checks

These are references for developers; the specification above is an independently authored implementation plan, not a verbatim reproduction of lecture notes. Check actual teacher notes as soon as available. Links are web-verified during preparation; no live external dependency in the delivered app.

- Cornell University, CS 4120 Spring 2026, **Automating Lexical Analysis** — lexical automata and scanner construction: https://www.cs.cornell.edu/courses/cs4120/2026sp/notes/leximpl/
- Cornell University, **Top-down Parsing** — nullable/FIRST/FOLLOW and predictive tables: https://www.cs.cornell.edu/courses/cs4120/2026sp/notes/topdown/
- Cornell University, **LR(1) and LALR Parsing** — lookahead items and merging/conflicts: https://www.cs.cornell.edu/courses/cs4120/2026sp/notes/lr/
- GNU Bison manual, **Understanding Your Parser** — interpreting shift/reduce and reduce/reduce conflicts: https://www.gnu.org/software/bison/manual/html_node/Understanding.html
- GNU Bison 3.8.1 manual — canonical LR and LALR behavior, optional independent oracle: https://www.gnu.org/software/bison/manual/bison.html
- INFLIBNET, **Backpatching and Procedures – Compiler Design** — backpatch list operations: https://ebooks.inflibnet.ac.in/csp10/chapter/backpatching-and-procedures/
- University of Cambridge, **Optimising Compilers lecture slides 2025–26** — TAC, backwards liveness and allocation topic references: https://www.cl.cam.ac.uk/teaching/2526/OptComp/slides/
- Purdue University ECE 468/573/595, **Step 5: Register Allocation** — basic blocks, liveness and target assembly workflow: https://cap.ecn.purdue.edu/compilers/project/step5/
- Brabrand, Giegerich, Møller, **Analyzing ambiguity of context-free grammars** — general ambiguity undecidability, analysis limitations: https://www.sciencedirect.com/science/article/pii/S0167642309001506
- MDN, **Using Web Workers** and **Worker.terminate()** — worker isolation of computation and cancellation: https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers and https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate
- MDN, **OffscreenCanvas** — optional worker-side rendering capability: https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas
- W3C, **WebAssembly Core Specification 1.0**, and MDN **Understanding WebAssembly text format** — examples of standard virtual instruction machine design, not the proposed PCASM ISA: https://www.w3.org/TR/wasm-core-1/ and https://developer.mozilla.org/en-US/docs/WebAssembly/Guides/Understanding_the_text_format

### 16.3 Decision log to resolve in G0

| Item | Proposed default in this plan | Verification needed |
|---|---|---|
| ISA | PCASM register VM, assembler and actual assembly→JS | teacher acceptance or exact mandated ISA |
| Parser terminology | LALR(1), not undocumented `LLR` | match actual PDF/teacher samples |
| Existing implementation | preserve working TS/React/lexer/parser/etc through audit/adapters | repository, current branch, test evidence |
| Case labels | int/string literals incl negative ints, default final, implicit no fallthrough | confirm previously implemented/approved detail |
| Catch | mandatory catch string binding, mutable, scoped, user throw only | confirm previously implemented detail |
| Numeric faults | known zero rejected at compile; dynamic zero legacy IEEE; host faults distinct | record policy in spec, tests |
| Source positions | UTF-16 offsets, 1-based lines/columns, CRLF normalization | adapt existing spans without regressions |
| Optimization | safe production fold, conservative additional passes and real constrained labs | decide default pass set after equivalence tests |
| Offline Studio | local static build/server with no internet; direct offline HTML export | browser/worker/CSP compatibility test |

**End of standalone master plan.** Begin with G0, not a blind rewrite. Do not report implementation completion until actual code, tests and teacher-required target acceptance support it.
