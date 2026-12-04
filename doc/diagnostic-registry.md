# PixelCraft — Diagnostic Registry v1

**Status:** frozen (ADR-007). One row = one globally unique code. A diagnostic
code is never reused or renumbered. Legacy IDs are **aliases only**.

**Format.** `PREFIX` + 3 digits: `LEX, SYN, SEM, TYP, CTL, GRM, ICG, OPT, TGT,
ASM, JSG, RUN, IOF`. Message prefix per spec §15.4: `Lexical Error at line L,
col C:` / `Syntax Error …` / `Semantic Error …` / `Type Error …` / `Assembly
Error …` / `Runtime Error …`; Grammar Lab uses `Grammar Error` / `Grammar
Conflict`.

**Fixture rule.** Every code has at least one fixture in
`examples/invalid/<phase>/<CODE>-*.pxl` (or `.grm`, `.pasm`, `.js`) and one
assertion on `code + phase + message substring`. `Load invalid example` is
always confirmation-gated.

---

## Lexical — `LEX`

| Code | Severity | Trigger | Alias | Fixture |
|---|---|---|---|---|
| LEX001 | error | Unexpected character (e.g. `@`) | — | `LEX001-at.pxl` |
| LEX002 | error | Unterminated string at EOL/EOF | — | `LEX002-string.pxl` |
| LEX003 | error | Invalid escape (only `\n \t \" \\`) | — | `LEX003-escape.pxl` |
| LEX004 | error | Lone `&` or `\|` | — | `LEX004-amp.pxl` |
| LEX005 | error | Trailing decimal dot (`3.`) | — | `LEX005-dot.pxl` |
| LEX006 | error | Invalid number suffix (`12abc`) | — | `LEX006-suffix.pxl` |
| LEX007 | error | Integer literal > 2147483647 | L01 | `LEX007-overflow.pxl` |
| LEX008 | error | Non-finite/overflowing float literal | — | `LEX008-float.pxl` |

Scanner recovers, emits all lexical errors (bounded), and syntax never runs.

## Syntax — `SYN`

| Code | Severity | Trigger | Alias | Fixture |
|---|---|---|---|---|
| SYN001 | error | Missing delimiter `) ; } :` | P001 | `SYN001-semi.pxl` |
| SYN002 | error | Expected identifier/type/expression | P002 | `SYN002-expr.pxl` |
| SYN003 | error | Invalid statement / chained assignment `x=y=3;` | P003 | `SYN003-chain.pxl` |
| SYN004 | error | Nested function / nested `on_render` | P004 | `SYN004-nested.pxl` |
| SYN005 | error | Malformed `for` header | P005 | `SYN005-for.pxl` |
| SYN006 | error | Malformed `switch`/`try` structure | P006 | `SYN006-switch.pxl` |

Panic-mode synchronization at `; } case default catch else` and statement
starters; recovery cap 20; guaranteed progress.

## Names, scope and calls — `SEM`

| Code | Severity | Trigger | Alias | Fixture |
|---|---|---|---|---|
| SEM001 | error | Undefined variable `'x'` | S01 | `SEM001-undeclared.pxl` |
| SEM002 | error | Undefined function `'f'` | S02 | `SEM002-nofn.pxl` |
| SEM003 | error | Duplicate declaration in same scope | S03 | `SEM003-dup.pxl` |
| SEM004 | error | Duplicate function declaration | S04 | `SEM004-dupfn.pxl` |
| SEM005 | error | Duplicate parameter | S05 | `SEM005-dupparam.pxl` |
| SEM006 | error | `'x'` is not a function | S06 | `SEM006-notfn.pxl` |
| SEM007 | error | Function used as a value | S07 | `SEM007-fnvalue.pxl` |
| SEM008 | error | Assignment to constant | S08 | `SEM008-const.pxl` |
| SEM009 | error | Assignment to `frame`/`time` | S09 | `SEM009-builtin.pxl` |
| SEM010 | error | Assignment to function name | S10 | `SEM010-fnassign.pxl` |
| SEM011 | error | Wrong argument count | C01 | `SEM011-arity.pxl` |
| SEM012 | error | Argument type mismatch | C02 | `SEM012-argtype.pxl` |
| SEM013 | error | `canvas()` args not literal ints in 1..4096 | C03 | `SEM013-canvas.pxl` |
| SEM014 | error | `rgb` component out of 0..255 (literal) | C04 | `SEM014-rgb.pxl` |
| SEM015 | error | `rgba` alpha out of 0..1 (literal) | C05 | `SEM015-alpha.pxl` |
| SEM016 | error | Use before declaration / forward call / mutual recursion | S06 | `SEM016-forward.pxl` |

## Types — `TYP`

| Code | Severity | Trigger | Alias | Fixture |
|---|---|---|---|---|
| TYP001 | error | Cannot assign `T1` to `T2` (init/assignment/compound) | T01 | `TYP001-assign.pxl` |
| TYP002 | error | Operator cannot be applied to `T1,T2` | T02 | `TYP002-op.pxl` |
| TYP003 | error | Unary `-`/`!` operand type invalid | T03 | `TYP003-unary.pxl` |
| TYP004 | error | Condition must be `bool` | T04 | `TYP004-cond.pxl` |
| TYP005 | error | Invalid color literal (not 3/6/8 hex digits) | T05 | `TYP005-color.pxl` |
| TYP006 | error | Expected `T1` but found `T2` (arg/return) | T06 | `TYP006-expected.pxl` |
| TYP007 | error | `void` value used in expression | T07 | `TYP007-void.pxl` |
| TYP008 | error | `print` cannot print `void` | T08 | `TYP008-printvoid.pxl` |
| TYP009 | error | Cannot assign `float` to `int` (division result) | T09 | `TYP009-divint.pxl` |
| TYP010 | error | Statically known zero divisor for `/` or `%` | F10 | `TYP010-zero.pxl` |

TYP010 is reported **whether or not optimization is enabled**, including in
unreachable code.

## Control flow and structure — `CTL`

| Code | Severity | Trigger | Alias | Fixture |
|---|---|---|---|---|
| CTL001 | error | Missing return in non-void function | F01 | `CTL001-missingreturn.pxl` |
| CTL002 | error | `return` outside function | F02 | `CTL002-return.pxl` |
| CTL003 | error | `return` inside `on_render` | F03 | `CTL003-returnrender.pxl` |
| CTL004 | error | Non-void function must return a value of type `T` | F04 | `CTL004-novalue.pxl` |
| CTL005 | error | `void` function cannot return a value | F05 | `CTL005-voidvalue.pxl` |
| CTL006 | error | `break` outside loop | F06 | `CTL006-break.pxl` |
| CTL007 | error | `continue` outside loop | F07 | `CTL007-continue.pxl` |
| CTL008 | error | More than one `on_render` block | F08 | `CTL008-render.pxl` |
| CTL009 | error | `canvas()` not top-level / repeated | F09 | `CTL009-canvas.pxl` |
| CTL010 | warning | Unreachable statement (still type-checked) | — | `CTL010-unreachable.pxl` |
| CTL011 | error | Duplicate `switch` case value / duplicate default | — | `CTL011-case.pxl` |
| CTL012 | error | `switch`/`case` type mismatch or nonconstant label | — | `CTL012-label.pxl` |
| CTL013 | error | `throw` expression not `string` | — | `CTL013-throw.pxl` |
| CTL014 | error | Empty `switch` | — | `CTL014-empty.pxl` |

## Grammar Lab — `GRM`

| Code | Severity | Trigger |
|---|---|---|
| GRM001 | error | Malformed grammar line / invalid production syntax |
| GRM002 | error | Invalid epsilon use, missing start symbol or missing production |
| GRM003 | error | Parser conflict in the selected table (not a proof of ambiguity) |
| GRM004 | error | Grammar unsupported by the selected parser (e.g. not LL(1), not operator grammar) |
| GRM005 | limit | Grammar/search resource cap reached; result incomplete |
| GRM006 | warning | Ambiguity witness found (two distinct derivations of one yield) |
| GRM007 | error | Ambiguous/unproductive/nullable-cyclic grammar condition |

## Intermediate code — `ICG`

| Code | Severity | Trigger |
|---|---|---|
| ICG001 | error | Unresolved backpatch target / list patched twice |
| ICG002 | error | Invalid operand or control edge in generated IR |
| ICG003 | error | Temp use before definition (verified dataflow) |
| ICG004 | error | Handler depth mismatch / normal edge into catch entry |

## Optimization — `OPT`

| Code | Severity | Trigger |
|---|---|---|
| OPT001 | error | Pass produced invalid IR; optimization blocked |
| OPT002 | warning | Pass not applicable / unsupported on this input (skipped with reason) |
| OPT003 | error | Equivalence test failure between before/after IR |

## Target analysis — `TGT`

| Code | Severity | Trigger | Alias |
|---|---|---|---|
| TGT001 | error | Register allocation conflict | C001 |
| TGT002 | error | Illegal frame/slot layout | — |
| TGT003 | error | Unsupported lowering for a TAC construct | C003 |
| TGT004 | error | Invalid target instruction descriptor | C004 |

## Assembly and verifier — `ASM`

| Code | Severity | Trigger |
|---|---|---|
| ASM001 | error | Malformed assembly syntax/directive order/version |
| ASM002 | error | Unknown opcode or builtin name |
| ASM003 | error | Invalid operand, register, slot or global |
| ASM004 | error | Duplicate ID or unresolved/unknown label |
| ASM005 | error | Invalid signature, entry/render, parameter/slot metadata |
| ASM006 | error | Control-flow or handler verification failure |
| ASM007 | error | Register read before definition on a reachable path |
| ASM008 | error | Operand/call/return type verification failure |
| ASM009 | limit | Assembly/instruction/constant cap reached |
| ASM010 | error | Malformed constant literal / `-0` encoding error |

## JS generation — `JSG`

| Code | Severity | Trigger |
|---|---|---|
| JSG001 | error | Invalid artifact schema/version or non-assembled input |
| JSG002 | error | Unmapped opcode/operand during emission |
| JSG003 | error | Code emission failure / generated module fails syntax check |

## Runtime — `RUN`

| Code | Severity | Trigger |
|---|---|---|
| RUN001 | error | Uncaught user `throw` (original span + call stack) |
| RUN002 | limit | Instruction budget exhausted |
| RUN003 | limit | Call-depth/stack budget exhausted |
| RUN004 | error | Host geometry/value fault (e.g. negative radius) |
| RUN005 | error | Invalid runtime state / bad frame or tag |
| RUN006 | error | Worker/CSP/start failure |
| RUN007 | limit | Console/output budget exhausted |
| RUN008 | error | Recursion limit reached inside generated JS trampoline |

## File I/O — `IOF`

| Code | Severity | Trigger |
|---|---|---|
| IOF001 | error | Read/write failure or permission denied |
| IOF002 | error | Unsupported format/extension/schema version |
| IOF003 | error | Invalid encoding or size cap exceeded |

---

## Legacy alias map (non-primary, for migration and report footnotes)

| Legacy | Primary | Legacy | Primary |
|---|---|---|---|
| L01 | LEX007 | F01 | CTL001 |
| S01–S10 | SEM001–SEM010 | F02 | CTL002 |
| T01–T09 | TYP001–TYP009 | F03 | CTL003 |
| C01 | SEM011 | F04 | CTL004 |
| C02 | SEM012 | F05 | CTL005 |
| C03 | SEM013 | F06 | CTL006 |
| C04 | SEM014 | F07 | CTL007 |
| C05 | SEM015 | F08 | CTL008 |
| C001 (v2 alloc) | TGT001 | F09 | CTL009 |
| S010 (v2 missing return) | CTL001 | F10 | TYP010 |
| S011 (v2 break) | CTL006 | S014 (v2 canvas) | CTL009 |
| S012 (v2 return) | CTL002 | S015 (v2 color range) | SEM014 |
| S013 (v2 render) | CTL008 | P001–P006 | SYN001–SYN006 |
