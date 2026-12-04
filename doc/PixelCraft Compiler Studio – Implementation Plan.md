# PixelCraft Compiler Studio – Implementation Plan

*Compiler Construction PBL · Plan v1.0 · 4 December 2026*

## 1. Summary

We will build **PixelCraft Compiler Studio**: one web application that contains (a) the PixelCraft compiler and (b) a dashboard that shows every compiler phase visually, so that any question from the teacher can be answered by clicking, not by explaining from memory.

What the dashboard does, in one paragraph: it opens with an animated splash screen and the compiler logo, then a home screen that lists all 37 reserved words with their meaning, syntax and example. A left sidebar lists the phases (Lexical, Syntax, Semantic, ICG, Code Optimization, Target). The main area has the code editor, the token panel, the DFA views, the live Canvas output, and two always-available buttons for Errors and Symbol Table. Every phase view has a short "How it works" card, a step-by-step replay, and an export button.

**Changes from the locked Spec v1.0 (must be recorded in the spec change log):**

- **Implementation language: Python → TypeScript.** The compiler must run inside the browser so the dashboard needs no server. The command-line tool is kept (Node runs the same code).
- **Language additions:** `switch` / `case` / `default` and `try` / `catch` / `throw` (37 reserved words in total), as already agreed.
- **Extra course phases are added as analysis views:** intermediate code (three-address code), more optimizations, liveness analysis and target code. The executable output still comes from the AST → JavaScript path in the spec; the extra phases are generated from the same program and cross-checked against it.
- **Grammar Lab added:** the same parser engines also run on any grammar the teacher gives us.

**Priority tags used in this plan:** **P0** = must be finished and demonstrable; **P1** = should be finished; **P2** = stretch, only if time remains.

## 2. Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| R1 | Splash screen with animated compiler logo at start (skippable) | P0 |
| R2 | Home screen right after the splash: all 37 reserved words with meaning, syntax, example; operators; delimiters | P0 |
| R3 | Left sidebar with every phase; sub-items open as drop-downs | P0 |
| R4 | Main dashboard: code editor, token panel, live Canvas image | P0 |
| R5 | A DFA trace for every source line, plus the complete (master) DFA diagram | P0 |
| R6 | Token summary: totals, categories, per-line counts, full table, CSV export | P0 |
| R7 | "How it works" card in every phase view: steps, data structures, example (how each thing is done) | P0 |
| R8 | All parsers from the course: recursive descent, LL(1), operator precedence, LR(0), SLR(1), CLR(1), LALR(1), each with item sets, tables, traces and conflicts | P0 |
| R9 | Grammar Lab: paste any grammar and get ambiguity check, left-recursion removal, left factoring, FIRST/FOLLOW, parsing tables | P0 |
| R10 | Symbol Table and Errors buttons always visible; error types listed per phase | P0 |
| R11 | Semantic phase: SDD, syntax tree, type checking, scoped symbol table, activation records | P0 |
| R12 | Intermediate code: three-address code, quadruples, triples, indirect triples, backpatching | P0 |
| R13 | Optimization: constant folding (P0); DAG, common subexpressions, dead code (P1); loop optimizations, peephole (P2) | P0–P2 |
| R14 | Target: JavaScript output (P0); liveness, register allocation, assembly (P1) | P0–P1 |
| R15 | Evaluation Mode: viva question bank, demo script, requirement checklist, self-test, cheat sheets | P0 |
| R16 | File handling: open/save `.pxl`, export tables, diagrams, HTML | P1 |
| R17 | Works offline from a static build, no server | P0 |
| R18 | Language meets PBL rules: 30+ reserved words, all operator classes, if / else if / else / switch, loops, functions, error handling | P0 |

## 3. Course Coverage Map

This table shows where each week of the course contents appears in the app, so we can answer "where is this topic?" immediately.

| Week | Course topic | Where in the app |
| --- | --- | --- |
| W1 | Introduction, phases of a compiler, language processing system | Home screen, pipeline overview, guided walk-through |
| W2 | Errors in all phases, symbol table role, lexical analyzer | Lexical views, Errors drawer, "symbol table in each phase" table |
| W3 | Ambiguous vs unambiguous grammar, precedence, associativity | Grammar Lab: ambiguity and precedence tools |
| W4 | Left recursion, left factoring, parser types | Grammar Lab transformations, parser overview page |
| W5 | Recursive descent, FIRST/FOLLOW, LL(1) | Syntax: recursive-descent trace, FIRST/FOLLOW, LL(1) table and trace |
| W6 | Closure/goto, LR(0), SLR(1) | LR family views |
| W7 | CLR, LALR, operator precedence | LR family and operator-precedence views |
| W8 | Mid-term | Evaluation Mode revision bank |
| W9 | Semantics, SDD, binary-to-decimal SDD | SDD Lab |
| W10 | SDD for syntax tree, symbol table, three-address code; runtime environment | Semantic views, activation records |
| W11 | Activation record, ICG introduction, types of three-address code | ICG views |
| W12 | Triples, quadruples, indirect triples, backpatching | ICG views and backpatching trace |
| W13 | DAG, optimization, loop optimization, unrolling | Optimization views |
| W14 | Loop jamming, folding, redundancy elimination, peephole, machine idioms | Optimization views |
| W15 | File handling, liveness analysis, target code generation | File toolbar, Target views |
| W16 | Project discussion, PBL | The whole application and report |

## 4. Architecture and Technology

### 4.1 Technology choices

- **TypeScript** for all compiler code, so the same code runs in the browser and in Node.
- **Vite + React** for the dashboard (fast build, static output that opens offline).
- **CodeMirror 6** for the editor: custom highlighting for the 37 reserved words, line numbers, error underlines, hover tooltips with each keyword's meaning.
- **Viz.js (Graphviz compiled to WebAssembly)** to draw DFAs, LR automata, parse trees, ASTs and DAGs from text descriptions, with automatic layout. Fallback: Mermaid.
- **Vitest** for tests; **tsx** to run the command-line tool.
- Plain SVG for small charts (token summary bars); no heavy chart library.

### 4.2 Layers and folders

The compiler core is pure functions with no browser code. The UI only displays what the core returns.

```text
pixelcraft-studio/
  core/
    lexer/      tokens.ts  dfa.ts  lexer.ts  keywordTrie.ts  regexToDfa.ts
    grammar/    grammar.ts  analyze.ts  transforms.ts  ambiguity.ts
    parsers/    ll1.ts  recursiveDescent.ts  lrItems.ts  lr0.ts  slr.ts
                clr.ts  lalr.ts  operatorPrecedence.ts  driver.ts
    semantic/   symbols.ts  types.ts  analyzer.ts  sdd.ts  activation.ts
    icg/        tac.ts  backpatch.ts  generate.ts  representations.ts  cfg.ts
    optimize/   fold.ts  dag.ts  cse.ts  dce.ts  loops.ts  peephole.ts
    target/     liveness.ts  regalloc.ts  asm.ts  jsgen.ts  tacInterp.ts
    pipeline.ts
  runtime/      runtime.js
  cli/          main.ts
  ui/           views per phase, diagrams, store, theme
  data/         keywords.json  viva.json  presets.json  grammars.json
  tests/        unit, golden, differential
```

### 4.3 The data contract (what makes step-by-step replay possible)

Every phase and every algorithm returns its result **and a list of steps**. The UI replays the steps with Back / Next / Play, which is what we use during the viva.

```ts
interface Step { title: string; detail: string; highlight?: string[] }
interface CompileError {
  phase: 'lexical' | 'syntax' | 'semantic' | 'type' | 'runtime';
  line: number; col: number; message: string; hint?: string;
}
interface PhaseResult<T> { ok: boolean; output: T; steps: Step[]; errors: CompileError[] }
```

`pipeline.ts` runs the phases in order and stops after the first phase with errors (same rule as the spec). Every phase result is kept, so the sidebar can still show earlier phases when a later one fails.

## 5. Dashboard Design

### 5.1 Layout (based on the whiteboard sketch)

```text
+------------------------------------------------------------------+
| [logo] PixelCraft Studio    [Open] [Save] [Demo v]   [RUN] [Step]|
+-----------+------------------------------------------+-----------+
| SIDEBAR   |  CODE EDITOR  (line numbers, errors)     | TOKEN     |
|           |------------------------------------------| PANEL     |
| Home      |  PHASE VIEW (changes with sidebar):      | (live,    |
| Reserved  |  tabs / drop-downs / tables / diagrams   | click a   |
| Lexical v |  e.g. DFA diagram, parse table, TAC      |  token to |
| Syntax  v |                                          |  jump to  |
| Semantic v|  [How it works]  [Step < > Play]         |  source)  |
| ICG     v |                                          +-----------+
| Optimize v|                                          | CANVAS    |
| Target  v |                                          | OUTPUT    |
| Grammar   |                                          | (docked)  |
|  Lab      |                                          |           |
| Evaluate  |                                          |           |
+-----------+------------------------------------------+-----------+
| [Errors (n)]  [Symbol Table]   status: Lex OK Parse OK Sem OK .. |
+------------------------------------------------------------------+
```

- The **Canvas output is docked on the right in every view**, so the "image" is always visible after Run.
- **Errors** and **Symbol Table** open as bottom drawers (as drawn on the whiteboard).
- The status bar shows one tick or cross per phase.
- Dark and light themes; a **Presentation mode** with larger fonts for the projector.

### 5.2 Splash screen (R1)

- **Logo concept:** a 4×4 grid of pixels in which the lit blue pixels form the letter **P**, with one orange pixel that slides across the grid (a nod to the animation demo). Wordmark "PixelCraft" with the subtitle "Compiler Studio" and the line "A domain-specific language compiler for 2D graphics".
- **Sequence (about 3 seconds):** pixels light up one by one → the P forms → the wordmark fades in → a loading bar fills.
- **The loading bar is real:** it lists actual start-up work: *Building keyword DFA → Building token DFA → Precomputing PixelCraft grammar tables → Loading viva bank → Ready*.
- Skip with any key or click; a "don't show again" option; shortened in Presentation mode.

### 5.3 Home screen with the reserved words (R2)

Shown right after the splash and reachable any time from the sidebar.

1. **Hero strip:** one-sentence description of PixelCraft, the pipeline diagram, and three buttons: *Load demo*, *Open file*, *Open Grammar Lab*.
2. **Reserved words (37)** as cards grouped by category (Declarations 4, Types 6, Selection 5, Loops and jumps 4, Error handling 3, Boolean values 2, Graphics 6, Colors 2, Program and utility 3, Built-in variables 2). Each card shows: the word, its token name (for example `KW_LET`), a one-line meaning, its syntax form, a short example, the grammar rule that uses it, and a "see its DFA path" link. Search box and category filter included.
3. **Operators and delimiters tables** with precedence, associativity and typing notes.
4. **Language at a glance:** types table, one example program per feature (selection, loops, functions, switch, try/catch, graphics).
5. The same data (`keywords.json`) drives the editor tooltips, the keyword DFA, and the home cards, so they can never disagree.

### 5.4 Sidebar tree (R3)

Each group opens as a drop-down; each item is a tab or a table in the main area.

| Group | Items inside |
| --- | --- |
| Home | Splash replay, Reserved words, Operators and delimiters, Language at a glance |
| Lexical | Tokens table · Token summary · Line-by-line DFA · Complete DFA · Keyword DFA · Regex → DFA lab · Lexical errors |
| Syntax | Grammar and notation · Ambiguity and precedence · Left recursion / left factoring · FIRST and FOLLOW · LL(1) table and trace · Recursive-descent trace · Operator precedence · LR(0) · SLR(1) · CLR(1) · LALR(1) · Parser comparison · Parse tree · Syntax errors |
| Semantic | SDD and annotated tree · AST · Scoped symbol table · Type checking log · Activation records · Semantic errors |
| ICG | Three-address code · Quadruples · Triples · Indirect triples · Backpatching trace · Basic blocks and flow graph |
| Code Optimization | Constant folding · DAG · Common subexpressions and dead code · Loop optimizations · Peephole · Before/after statistics |
| Target | Liveness analysis · Register allocation · Assembly listing · Generated JavaScript · Run on Canvas |
| Grammar Lab | Paste any grammar, choose parser, see everything (Section 7.5) |
| Evaluate | Viva bank · Demo script · Requirement checklist · Self-test · Cheat sheets |

### 5.5 Features available in every view

- **How it works** card: steps, data structure, small example, in plain words.
- **Step controls:** Back / Next / Play / Speed, with the current step highlighted in the table or diagram.
- **Export:** PNG or SVG for diagrams, CSV for tables, JSON for raw data, and a print-friendly page for the report.
- **Click-through links:** click a token to jump to its source line; click a source line to open its DFA trace; click a symbol to see where it was declared.
- **Teacher-style settings:** dot notation, state numbering order, `s5 / r2 / acc` versus words, show or hide closure steps (see Section 7.4).
