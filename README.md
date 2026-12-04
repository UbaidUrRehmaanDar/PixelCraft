# PixelCraft Compiler Studio

An offline-capable educational compiler IDE for **PixelCraft**, a small,
statically typed, C-like DSL for 2D graphics and animation.

> **Current status: P1 foundation + Phase 2 lexical analysis (honest, not a finished compiler).**
> The Studio shell, 37-word registry, contracts, diagnostic registry and
> fixture runner exist and are tested. A real hand-written DFA scanner produces
> tokens, spans, trivia, diagnostics and per-character transition events. The
> token table, token summary, per-line DFA projection, lexical errors, master
> DFA, keyword trie and regex→NFA→DFA lab are live. Parsing and later phases
> are **not** implemented, and every unbuilt panel says **not run** instead of
> showing invented data. The JavaScript backend will accept only a verified
> PCASM assembled program — never the AST directly.

## Language target

37 reserved words · `int float string bool color void` ·
`if / else if / else / switch` · `while / for` · functions with direct
recursion · `try / catch / throw` · Canvas drawing and a fixed 60 Hz
`on_render` block.

Pipeline:

```
.pxl → lexer (real DFA) → RD parser (CST + AST) → semantic/types/SDD
     → typed TAC + CFG + backpatching → optimization
     → liveness + register allocation + frame layout
     → PCASM assembly text → assembler + verifier
     → assembly→JS → Canvas
```

PCASM is a **documented virtual register machine, provisional pending teacher
acceptance**; it is not native x86/MIPS/RISC-V/WAT.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production static build in `dist/` |
| `npm run preview` / `npm run serve` | Serve the built app locally |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | ESLint |
| `npm test` | Vitest unit/golden tests |
| `npm run test:e2e` | Playwright (installs browsers separately) |
| `npm run compile -- <file.pxl> [flags]` | CLI; flags are documented in `--help` |

Node 20+ (developed on Node 26), npm only. Install with `npm ci` when a lockfile
is present, otherwise `npm install`.

## Offline

The production build is a static bundle. Serve it locally with
`npm run serve`; this works without internet. A double-clickable
`dist/index.html` is **not** promised until module/worker/CSP behavior is
tested in the presentation browser. Exported standalone `.html` files will be
self-contained and are a Phase 11 (G11) deliverable.

## Repository map

```
core/common/     Span, Diagnostic, Step/PhaseResult, limits, ids, keyword registry
core/lexer/      Tokens + hand-written explicit-state DFA scanner
core/testing/    Versioned fixture runner (no regenerated goldens)
ui/              React shell: splash, sidebar, home, editor, docks
cli/             CLI skeleton (same core APIs)
data/            keywords.json — the single 37-word registry
doc/             Locked spec + master plan + ADRs + contracts + ISA + registry
tests/           Unit tests now; golden/differential/e2e gates later
```

Key documents: `doc/decisions.md` (ADRs, gap closure), `doc/isa.md` (PCASM,
provisional), `doc/contracts.md` (worker/OriginMap/AssembledProgram),
`doc/diagnostic-registry.md`, `doc/runtime-and-limits.md`,
`doc/requirements-traceability.md`, `doc/teacher-questions.md`.

## What works now

- Real scanner over explicit deterministic states, maximal munch, keyword
  lookup after the full identifier, CRLF-aware spans, comments/whitespace
  trivia, lexical recovery for `@`, `3.`, `12abc`, lone `&`/`|`, bad escapes,
  unterminated strings and integer overflow.
- Token table (EOF/trivia toggles), token summary by kind, per-line DFA
  projection from the actual transition events, lexical error cards.
- Master DFA generated from the same transition registry the scanner is tested
  against (20 states, 64 transitions), with table and copyable DOT.
- Keyword trie built from the 37-word registry, with terminal table and search.
- Restricted regex lab: Thompson NFA, subset-construction DFA, input simulation,
  tables and diagrams; malformed patterns report GRM001 with a position.
- Registry/diagnostic/limit contracts and a versioned fixture runner.
- CLI loads and validates a source file then refuses to emit fake artifacts.

## What is deliberately absent right now

No parser, semantic analyzer, ICG, optimizer, target code, assembler, JS
generator, runtime worker or Canvas execution. Unbuilt views say "not
implemented" and the CLI exits nonzero rather than emitting fake output.

## Next gate

**G3:** grammar registry, recursive-descent parser, CST/AST, panic-mode syntax
recovery, and the grammar/parse-tree views.
