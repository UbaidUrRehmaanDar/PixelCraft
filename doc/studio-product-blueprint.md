# PixelCraft Studio — Product, Dashboard and Page Blueprint

**Status:** working blueprint
**Last updated:** 2026-12-10
**Audience:** product, design and frontend work on PixelCraft Studio
**Ground truth:** the current repository (`ui/`, `core/`, `cli/`, `evaluation/`) and the authoritative v2 implementation plan. This document describes what exists, what the dashboard must contain, and what each page is for. It does not replace `doc/contracts.md` or the compiler specification.

---

## 1. What PixelCraft is

PixelCraft Studio is an **offline educational compiler workbench** for a small, statically typed, C-like language that draws 2D graphics and animation.

A student or examiner can:

1. write or load a `.pxl` program,
2. compile it through every real compiler phase,
3. inspect the evidence for each phase,
4. run the assembly-derived program in an isolated worker,
5. see the result on a Canvas,
6. use the same evidence for viva, demo, checklist and release review.

The product is not a code editor with a fake compiler. Every phase is implemented and chained. A failed phase blocks the later phases, and every page must say **“not run”** rather than invent a result.

### Non-negotiables

- **Offline:** no network calls, no CDN assets, no remote fonts. `index.html` sets `connect-src 'none'`.
- **Real evidence:** no prefilled token counts, ASTs, tables, assembly or canvas output.
- **Gate order:** lexical → syntax → semantic → ICG/CFG → optimize → target → assembly/verify → JS → runtime.
- **One primary action per page.**
- **Accessibility:** WCAG AA, keyboard reachable, visible focus, reduced-motion support.
- **Reproducibility:** deterministic outputs and stable evidence where the compiler guarantees it.

---

## 2. Current technical shape

| Layer | What is used |
|---|---|
| UI | React 19, TypeScript, Vite 8, CodeMirror 6, Motion, GSAP |
| Compiler | Pure TypeScript modules in `core/` |
| Execution | Assembly-derived JavaScript in a Blob Web Worker |
| CLI | Node CLI over the same `core/` modules |
| Tests | Vitest (330 unit tests) and Playwright (23 browser tests) |
| Deployment | Static `dist/` served locally by a zero-dependency Node server |
| Data | Local files and compiler artifacts; no backend, database or Python |

### Pipeline

```text
.pxl source
  → lexer (real DFA + keyword trie)
  → recursive-descent parser (CST + AST)
  → semantic analysis (symbols, types, SDD, activation)
  → typed TAC + CFG + backpatching
  → optimization passes + equivalence checks
  → liveness → interference → register allocation → frame layout
  → PCASM assembly text
  → assembler + verifier
  → generated JavaScript
  → isolated worker + Canvas
```

### Shell

- Top bar: brand/splash, breadcrumb, file, command search, file actions, build state, Compile, Run, export, editor toggle.
- Sidebar: 11 groups, 72 destinations, one group open at a time, filter and `/`.
- Main column: source editor (CodeMirror, resizable, 22vh default), phase content.
- Results tray: Tokens / Symbols / Canvas, auto-opens when results arrive.
- Status bar: nine real phase segments, passed count, errors, symbols and a phases popover.
- Command palette: `Ctrl+K`.
- Splash: auto-start and replay from the logo.

The shell is **light** (white surfaces, near-black navy ink, one vivid blue accent). Geist is the interface font; Geist Mono is the code/data font.

---

## 3. Product principles

1. **The compiler is the product.** Navigation and chrome exist to reveal real compiler state, not to decorate it.
2. **Show, do not claim.** Every count, tree, table, register, instruction and pixel comes from the current source or an explicit “not run” state.
3. **Phase-first navigation.** A user should always know which phase they are in and what comes next.
4. **Quiet chrome.** One accent, thin borders, white surfaces, no gradients or glows except the single hero heading treatment.
5. **Two levels, not seventy choices.** The sidebar groups pages; the dashboard is an entry point, not a directory of all 72 destinations.
6. **The next action is obvious.** Each page has one primary action; blocked states explain the blocker and link to the phase that produced it.
7. **Offline is a feature, not a fallback.** No requests, no remote assets, no hidden dependency on a service.
8. **Evidence is reusable.** The same compiler artifacts feed the Studio, the viva, the demo, the checklist and the report.

---

## 4. Dashboard: Workspace

The dashboard is the **Workspace** page (`ViewId: home`, Home → Workspace). It is a working entry point, not a marketing landing page.

### Purpose

Answer four questions in one screen:

1. What is this tool?
2. Where do I start?
3. What is the current compiler state?
4. What should I do next?

### Required content

| Block | Requirement |
|---|---|
| Identity | Eyebrow “Workspace”, title “PixelCraft Compiler Studio”, one short sentence describing the language and the compile/run loop. |
| Primary actions | **Load demo** (primary) and **Open pipeline** (secondary). |
| Explore cards | Three plain cards: **Pipeline walkthrough**, **Project overview**, **Assessment**. Each has a one-line description and a destination. |
| Build state | Real state: not run, verified, failed or stale. After a compile, show phases passed, token count and the first blocking error if any. |
| Run state | If a run exists: running, paused, stopped or error, with a link to Canvas or VM trace. |
| Version/offline | A small line: version, verified state and “offline”. No decorative chips. |
| Optional next step | “Continue where you left off” from localStorage. Planned; only add if it remains one line. |
| Optional canvas preview | A small preview of the last run. Planned; not required for MVP. |

### State model

| State | What the dashboard shows |
|---|---|
| No build | “Not run yet”, Load demo / Open pipeline, no fake counts. |
| Build failed | The phase that failed, the diagnostic code and a link to that phase’s error page. Later phases say “not run”. |
| Verified | Phases passed, token count, instructions/symbols if useful, Run enabled. |
| Source changed after compile | “Source changed — recompile”, with the last verified run marked stale. |
| Running / paused / stopped | Runtime status and a link to Canvas / VM trace. |
| Runtime error | Error code, message and a link to Runtime errors. |

### Explicitly out of scope for the dashboard

- The large hero, eyebrow campaign copy and long marketing description. Those belong on **Project overview**.
- The full 12-stage pipeline list. The project page owns it; the dashboard can show a compact status.
- The 37 keyword cards, operator table or language tables. Those are Reference pages.
- A second copy of the sidebar navigation.
- Fake demo values before a compile.

### Data sources (no new backend)

- `ui/App.tsx` state: `lexResult`, `parseResult`, `semanticResult`, `icgResult`, `optimizeResult`, `targetResult`, `assemblyArtifacts`, `execution.state`, `phaseStatusRows`, `runId`, `dirty`, `source`.
- `ui/views/HomeView.tsx` currently renders Workspace and Project overview.
- Optional “recent run” values would come from localStorage; no network.

### Acceptance criteria

- At 1366×768, the title, both actions and the three cards are visible without scrolling beyond the phase area.
- Every value corresponds to the current compile or says “not run”.
- The page never uses fake counts or placeholder compiler output.
- Compile from the dashboard updates the status and the results tray.
- The logo replays the splash; the dashboard does not need a “Splash replay” sidebar item.
- No duplicate page strip above the content.

---

## 5. Global shell requirements

### Top bar

- Brand/logo: click replays the splash. Accessible name includes “PixelCraft”.
- Breadcrumb: group / current page, not a second navigation.
- File chip: current file, dirty state.
- Command search: opens the palette (`Ctrl+K`).
- File actions: Open, Save, Demo; grouped and quiet.
- Build: small status dot; no second version pill.
- Primary: Compile. Secondary: Run. Export HTML in the execution group.
- Editor toggle: show/hide the source editor.
- One-line status message, with a tone (log / ok / error).

### Sidebar

- 11 groups, 72 destinations.
- Only one group open at a time.
- Search filters destinations; `/` focuses the filter; Escape clears.
- Counts per group; status dots only on real compiler phases.
- Active item: blue tint and a 2px indicator.
- Footer: `Ctrl K` hint only.

### Editor

- CodeMirror 6, light theme, Geist Mono.
- 22vh default, 14vh minimum, resizable, persisted height.
- Source changes mark the build stale; compile does not run automatically.
- The editor remains visible on pipeline and lab pages; collapsing it gives reading pages more room.

### Results tray

- Tabs: Tokens, Symbols, Canvas.
- Auto-opens when a compile produces tokens; switches to Canvas when a run starts.
- Collapsible to one quiet row.
- Token rows can report the token; symbol rows can open the symbol table.
- Canvas keeps the dark drawing surface; the shell stays light.

### Status bar

- Nine phase segments with real states: not run, ok, error, running.
- “N of 9 passed”, error count, symbol count, file.
- A Phases popover with full labels for assistive users.
- Do not duplicate the whole phase list in the top bar.

### Command palette

- `Ctrl+K`, searchable, grouped by navigation group.
- Actions: Go to page, Compile, Run, Load demo, Open, Save, Export HTML, Replay splash.
- Escape closes; arrow keys move; Enter activates.

### Splash

- Shown on first visit (unless dismissed).
- Replayed by clicking the logo.
- “Don’t show again” persists.
- Any key or Skip closes it.
- Motion is reduced when `prefers-reduced-motion` is set.

---

## 6. Page map — 11 groups, 72 pages

The page labels below are the current `NAV_GROUPS` in `ui/navigation.ts`.

### Home

| Page | Purpose | Must show |
|---|---|---|
| Workspace | Daily dashboard | Identity, Load demo/Open pipeline, three entry cards, build/run state, version/offline |
| Project overview | Orientation and evidence narrative | Hero, 12-stage pipeline, assembly gate, honest status rule, reference/grammar/assessment entry cards |

### Reference

| Page | Purpose | Must show |
|---|---|---|
| Reserved words | Language vocabulary | 37 keyword cards with category, meaning and demo usage |
| Operators & delimiters | Language surface | Operator/delimiter table, precedence, associativity and examples |
| Language at a glance | Language orientation | Types, declarations, statements, graphics primitives and runnable examples |
| Cheat sheets | Printable revision | Scanner/DFA, parser, semantic, ICG, optimizer, target and runtime sheets; print layout |

### Lexical

| Page | Purpose | Must show |
|---|---|---|
| Token table | Inspect the real token stream | Kind, lexeme, span, line/column; token click reports in the status line |
| Token summary | Aggregate lexer results | Counts by kind, accepted/rejected, DFA events, per-line coverage |
| Line-by-line DFA | Trace the scanner | Per-line start state, transitions and accepting state |
| Complete DFA | Whole scanner automaton | 20-state/64-transition graph, categories, transition table, accessible text fallback |
| Keyword DFA | Keyword recognition | Keyword trie, terminal table and accepted/failed words |
| Regex → DFA lab | Experiment with regex | Pattern input, NFA/DFA construction, transition table, diagnostics |
| Lexical errors | Error evidence | Diagnostic code, message, span, caret excerpt, suggested fix |

### Syntax

| Page | Purpose | Must show |
|---|---|---|
| Syntax overview | Parser entry point | Grammar status, parser strategy and links to the detailed labs |
| Grammar & BNF | Grammar evidence | EBNF/BNF productions and rule detail |
| Ambiguity | Grammar quality | Ambiguity checks and explanations |
| Left recursion / factoring | Grammar transformation | Detected recursion, factoring and before/after rules |
| FIRST & FOLLOW | Set computation | Nullable, FIRST and FOLLOW sets from the real grammar |
| LL(1) table & trace | Predictive parsing | LL(1) table, conflicts, trace and prediction steps |
| Recursive descent | Actual parser | RD function trace, CST construction and diagnostics |
| Operator precedence | Expression parsing | Precedence/associativity table and parse evidence |
| LR(0) | LR automaton | Items, closure/goto, states, conflicts and table |
| SLR(1) | SLR parser | SLR table, reductions and conflicts |
| CLR(1) | Canonical LR | LR(1) items, states and table |
| LALR(1) | LALR parser | Merged states, table and conflicts |
| Parser comparison | Method comparison | Side-by-side LL/LR characteristics and results |
| CST / AST | Tree structure | CST/AST tree with node selection and source links |
| Syntax errors | Error evidence | Code, message, span, caret excerpt and recovery context |

### Semantic

| Page | Purpose | Must show |
|---|---|---|
| SDD / SDT | Attribute grammar | Production rules, synthesized/inherited attributes and evaluation |
| Annotated tree | Attribute evidence | Tree with evaluated attributes at each selected node |
| AST | Semantic tree | Typed AST with declarations, statements and expressions |
| Symbol table | Scope evidence | Scopes, symbols, types, declaration/use locations |
| Type checking | Type evidence | Expression types, conversions, errors and inferred results |
| Activation records | Runtime layout | Frame slots, parameters, locals, temporaries and offsets |
| Semantic errors | Error evidence | Diagnostic code, message, span, caret and symbol context |

### ICG

| Page | Purpose | Must show |
|---|---|---|
| Three-address code | TAC listing | Typed instructions, temporaries, labels and line mapping |
| Quadruples | TAC representation | Operator, arg1, arg2, result |
| Triples | TAC representation | Operator and operand references |
| Indirect triples | TAC representation | Triple table plus instruction pointer table |
| Backpatching | Control-flow generation | Patch events, lists and final labels |
| Basic blocks | CFG blocks | Leaders, blocks, successors and instruction ranges |
| CFG | Control-flow graph | Nodes, edges, entry/exit and accessible fallback |
| TAC interpreter | Reference execution | Step trace, values, output and errors |

### Optimize

| Page | Purpose | Must show |
|---|---|---|
| Constant folding | Basic optimization | Fold records, before/after and diagnostics |
| DAG | Expression reuse | DAG nodes, common subexpressions and reconstruction |
| Common subexpressions | CSE pass | Eliminated expressions and replacements |
| Dead code | DCE pass | Removed instructions and reasons |
| Loop labs | Loop optimization | Loop structure, invariants and transformations |
| Peephole | Local optimization | Matched patterns and replacements |
| Machine idioms | Target idioms | Idiom opportunities and selected forms |
| Before / after | Aggregate evidence | Input/output instructions, changes and equivalence result |

### Target

| Page | Purpose | Must show |
|---|---|---|
| Liveness | Data-flow evidence | Live-in/live-out sets per instruction and block |
| Interference graph | Allocation constraint | Nodes, edges, conflicts and selected colors |
| Register allocation | Allocation result | Assigned registers, spills and allocation trace |
| Frame layout | Runtime layout | Frame size, slots, offsets and alignment |
| PCASM assembly | Assembly text | Real `.pasm` listing with source/instruction mapping |
| Assembler & labels | Assembly pipeline | Labels, symbol resolution, encoded program and verifier result |
| Assembly → JS map | Backend bridge | Assembly instruction to generated JS mapping |
| Generated JavaScript | Backend output | Generated module, hashes and metadata |
| Target errors | Target diagnostics | Codes, messages, spans and blocked-phase explanation |

### Execution

| Page | Purpose | Must show |
|---|---|---|
| VM trace | Reference execution | Instructions, registers, frames, ticks and trace batches |
| Canvas | Visual output | Runtime canvas, run/pause/step/stop, speed, status and error |
| Runtime errors | Runtime diagnostics | Code, message, frame/tick and recovery context |
| Export HTML | Offline artifact | Self-contained HTML preview and download; only for a verified artifact |

### Grammar Lab

| Page | Purpose | Must show |
|---|---|---|
| Paste any grammar | Arbitrary grammar analysis | Grammar input, FIRST/FOLLOW, LL(1), LR tables, ambiguity and diagnostics from the real engine |

### Evaluate

| Page | Purpose | Must show |
|---|---|---|
| Viva bank | Oral assessment | Searchable questions, answers, follow-ups and source references |
| Demo script | Presentation rehearsal | Ordered steps, checks, timings and evidence links |
| Requirement checklist | Requirements traceability | Requirement, status, evidence and owner/teacher decisions |
| Self-test | Knowledge check | Questions, options, score, rationale and weak-area links |
| Origin inspector | End-to-end traceability | Token → CST → AST → TAC → assembly → JS → runtime join |
| Diagnostic catalogue | Error reference | Registered codes, meanings, phase, severity and examples |
| Release evidence | Release proof | Artifacts, hashes, tests, manifest, known limitations and offline evidence |

---

## 7. What each page needs (shared rules)

Every page must:

1. Render a real `h1` or `h2` and a one-line purpose.
2. Show its source of truth: current compile artifact, static grammar/language data, or an explicit “not run”.
3. Have **one primary action**. Secondary actions go in a small toolbar or inline row.
4. Show a useful empty state before compile: what to do and which phase will produce the data.
5. Show a blocked state when an earlier phase failed, with a link to that phase’s error page.
6. Use tables, code blocks or trees for evidence; do not summarize away the data.
7. Keep counts, labels and status text derived from artifacts, not hardcoded.
8. Be keyboard reachable; canvas and graphs need text fallbacks.
9. Avoid a second navigation inside the page.
10. Avoid marketing copy on phase or evaluation pages.

### Page types

| Type | Examples | Primary action |
|---|---|---|
| Dashboard | Workspace | Load demo |
| Orientation | Project overview | Open pipeline |
| Reference | Keywords, operators, language, cheat sheets | Filter / print |
| Evidence | Tokens, grammar, TAC, assembly, JS | Compile or Analyze |
| Lab | Regex lab, Grammar Lab, parser comparison | Analyze |
| Runtime | Canvas, VM trace | Run / Pause |
| Assessment | Viva, demo, self-test, checklist | Check / Next |
| Release | Release evidence | Export / verify |

---

## 8. Do we need new pages?

For the **MVP: no new page is required.** The current 72 destinations cover the compiler, reference, runtime and assessment. The dashboard is Workspace; the orientation narrative is Project overview.

Add a page only when:

- it owns a distinct data source or workflow that cannot fit an existing page,
- it has a clear primary action,
- it does not duplicate an existing page or the sidebar,
- it has an empty/not-run state and evidence rules,
- it is added to `ui/navigation.ts`, `ViewId`, `App.tsx`, tests and evidence.

Optional later pages, only if they remain useful and quiet:

- **Settings** — font size, editor height, reduced motion, reset local state. Do not add if browser defaults suffice.
- **Keyboard shortcuts** — a help page. The command palette and tooltips may be enough.
- **About / licences** — project, third-party licences and offline policy. Could live in Project overview.

Do **not** add a second “Home”, a second “Dashboard”, a duplicate phase list, or a page strip under the top bar.

---

## 9. Navigation and HCI rules

- Sidebar is the only page navigator.
- Top bar shows location, not a second set of page tabs.
- One group open at a time; the active group opens automatically.
- Search filters; `/` focuses; Escape clears.
- Status dots only on the seven real compiler phases, not on reference or evaluation pages.
- Active page: blue tint + 2px indicator; do not use glows.
- Command palette is the fast path; every destination must appear with its group.
- Breadcrumb is text, not navigation duplication.
- The dashboard and project page are different jobs: dashboard = act; project = understand.
- Never show a full 72-item list at once.

---

## 10. Design system

### Palette

| Role | Value |
|---|---|
| Page | `#F7F9FE` |
| Surface | `#FFFFFF` |
| Ink | `#000018` |
| Secondary text | `#475569` |
| Muted text | `#5B6577` |
| Accent | `#1078FF` (decorative) / `#0B6BEE` (buttons) |
| Pale blue | `#F2F6FC` / `#E7EEF8` |
| Success / warning / error | `#0F6B32` / `#8A4F00` / `#C02626` |

### Type

- Geist for interface, Geist Mono for code, data and keycaps.
- Scale: 12 / 14 / 16 / 20 / 24 / 30 / 36.
- Weights: 400 / 500 / 600. No italics, no uppercase tracking.
- Headings balance; body text uses pretty wrapping.
- Tables use tabular numbers.

### Shape and depth

- Radii: 8 / 12 / 16.
- Spacing: 8 / 12 / 16 / 24 / 32 / 48.
- Hairline borders; white surfaces; no generic border + shadow + white card stack.
- Shadows only for overlays: palette, splash, status popover.
- One gradient exception: the hero heading on Project overview.
- No glows, no pill-shaped metadata, no decorative glass.

### Motion

- One easing: `cubic-bezier(0.22, 1, 0.36, 1)`.
- 200ms for colour/opacity, 300ms for movement, 500ms for layout.
- Page entrance, sidebar indicator, palette, tray and messages use Motion.
- Splash and pipeline entrance use GSAP.
- Respect `prefers-reduced-motion`.
- No infinite decorative animation, no scroll-jacking.

### Icons and assets

- One inline line-icon set, 16px in shell, 1em inline.
- Icons are decorative; controls keep labels or `aria-label`.
- Local fonts only. No CDN images, fonts or scripts.

---

## 11. Data and contracts

| Contract | Source | Use |
|---|---|---|
| Token stream | `core/lexer/tokens.ts` / `lexer.ts` | Lexical pages, results tray |
| Parse result | `core/parsers/recursiveDescent.ts` | Syntax pages, CST/AST |
| Semantic result | `core/semantic/analyzer.ts` | Semantic pages |
| TAC + CFG | `core/icg/generate.ts`, `core/icg/cfg.ts` | ICG pages, optimizer |
| Optimized program | `core/optimize/optimize.ts` | Optimize pages, target |
| Target analysis | `core/target/analyze.ts` | Liveness, interference, regalloc, frames |
| Assembly | `core/target/asm.ts`, `assembler.ts`, `verifier.ts` | PCASM, assembler, verifier |
| JS artifact | `core/target/jsgen.ts` | Generated JS, worker, export |
| Runtime draw commands | `core/runtime/host.ts`, `protocol.ts` | Canvas |
| Worker source | `core/runtime/workerSource.ts` | Browser execution |
| Standalone HTML | `core/runtime/standalone.ts` | Offline export |
| Diagnostics | `core/common/diagnostic.ts` | Errors, catalogue, status |

There is **no HTTP API**. The UI imports the compiler directly. Execution crosses one boundary: the Web Worker `postMessage` protocol. Any design integration that introduces a server is a new architecture, not a restyle.

---

## 12. Performance rules

- Compilation is synchronous on the main thread. Do not add per-keystroke compile or expensive derived compiler work to dashboard render.
- Compile only on explicit action.
- Keep heavy grammar/LR/DFA computations on explicit Analyze/Build actions, not every render.
- Use `useMemo` for graph layout and filtered data.
- Keep the editor independent of phase rendering.
- Execution stays in the worker; Canvas redraws should stay bounded by the runtime caps.
- Reference numbers: `doc/performance.md` records 6.20ms (D1), 7.54ms (D5), 40.90ms (150 declarations), 159.64ms (600 declarations). Browser worker/Canvas paint is not measured there.
- Limits live in `core/common/limits.ts` (compile, source, grammar states/items, runtime draws/output/trace).

---

## 13. Offline and deployment

- `npm run build` → static `dist/` with `base: './'`.
- `run.bat` / `run.sh` → `scripts/run-dist.mjs` → zero-dependency Node server → browser.
- `compile.bat` / `compile.sh` → install + build + optional run.
- `npm run release:bundle` packages `dist/` and docs; `release:zip` archives it.
- Main Studio runs on localhost; exported standalone HTML can run from `file://`.
- CSP: `default-src 'self'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'`.
- A design with remote fonts, CDN icons, analytics or API calls cannot ship under this policy without a deliberate security change.

---

## 14. Acceptance checklist for the dashboard and pages

- [ ] Workspace fits the first screen at 1366×768: title, actions, three cards, state.
- [ ] Every page has a meaningful title and one primary action.
- [ ] Every page has an explicit not-run/empty state.
- [ ] A failed phase blocks later phases and links to the failing page.
- [ ] Counts, trees, tables and canvas output come from real artifacts.
- [ ] Sidebar has one open group; search and `/` work; status dots only on compiler phases.
- [ ] No duplicate page strip under the top bar.
- [ ] Logo replays the splash; no sidebar splash item.
- [ ] Editor height persists; collapse works; source changes mark the build stale.
- [ ] Results tray auto-opens and can collapse; Canvas tab works.
- [ ] Status bar shows real states and an accessible phase detail.
- [ ] `Ctrl+K` palette reaches every page and action.
- [ ] Keyboard focus is visible; axe has no serious violations; reduced motion works.
- [ ] Offline test passes with no network.
- [ ] Unit, browser, a11y and build checks pass.

---

## 15. Open items

1. **Release evidence is stale.** The ZIP, `doc/test-manifest.json`, the PDF and the presentation-rehearsal images still describe the previous build; regenerate after the final UI is tagged.
2. **Dashboard “recent run” card** is planned, not implemented. Decide whether it earns the space.
3. **Canvas thumbnail on Workspace** is optional; the results tray already owns Canvas.
4. **Settings/help pages** are optional; avoid adding them unless they remove real friction.
5. **High-fidelity design integration** is not yet specified in the repository. Its React version, bundler, routing, CSS stack, icon/font assets and state model will determine how much can be reused.
6. **No Python compiler exists in this repository.** Any plan that assumes a Python backend refers to a different codebase or a new bridge.

---

## 16. Key files

| Area | Files |
|---|---|
| Navigation | `ui/navigation.ts` |
| Shell and state | `ui/App.tsx`, `ui/shell/*` |
| Dashboard / overview | `ui/views/HomeView.tsx` |
| Compiler | `core/lexer`, `core/parsers`, `core/semantic`, `core/icg`, `core/optimize`, `core/target` |
| Runtime | `ui/runtime/useExecution.ts`, `ui/runtime/CanvasSurface.tsx`, `core/runtime/*` |
| Styles | `ui/theme.css` |
| Editor | `ui/editor/CodeEditor.tsx`, `ui/editor/language.ts` |
| Evaluation | `evaluation/*` |
| Release | `scripts/release-*`, `scripts/run-dist.mjs`, `scripts/serve-dist.mjs` |
| Tests | `tests/unit/*`, `tests/e2e/*` |

---

*This blueprint describes the current, verified architecture. It does not recommend a migration path; a frontend replacement decision needs a separate design-compatibility review.*