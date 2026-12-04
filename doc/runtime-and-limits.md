# PixelCraft — Runtime Configuration, Limits and Repository Setup v1

**Status:** accepted (ADR-009). These values are defaults; the UI may expose
lower/higher values only within the documented hard caps. Every cap produces a
diagnostic, never a silent truncation of semantics.

---

## 1. Concrete limits

### 1.1 Source, lexer and compiler

| Limit | Default | Hard cap | Diagnostic |
|---|---|---|---|
| Source size | 256 KiB (262 144 bytes UTF-8) | 1 MiB | `IOF003` |
| Tokens per compilation | 100 000 | 250 000 | `LEX`/`IOF003` |
| Lexical errors collected | 20 | 20 | cap banner |
| Syntax errors collected | 20 | 20 | cap banner |
| Semantic/type errors collected | 20 | 20 | cap banner |
| String literal length | 1 MiB decoded | 4 MiB | `LEX002`/`IOF003` |
| Identifier length | 255 chars | 4096 | `SYN002` |
| TAC instructions per function | 100 000 | 250 000 | `ICG002` |
| Assembly text | 8 MiB | 32 MiB | `ASM009` |
| Compile worker wall clock | 10 s | 60 s | `IOF003`/`GRM005` |
| Generated JS size | 16 MiB | 64 MiB | `JSG003` |

### 1.2 Grammar Lab

| Limit | Default | Hard cap | Diagnostic |
|---|---|---|---|
| Productions | 200 | 1 000 | `GRM005` |
| Symbols per production | 64 | 256 | `GRM005` |
| LR states | 10 000 | 50 000 | `GRM005` |
| Items/steps per analysis | 100 000 | 500 000 | `GRM005` |
| Analysis wall clock | 5 s | 30 s | `GRM005` |
| Ambiguity witness: terminal-string length | 8 | 12 | `GRM005` (inconclusive) |
| Ambiguity witness: derivation trees | 10 000 | 100 000 | `GRM005` |

Any cap result is reported as **incomplete**, never as a rejection, and never
as "proved unambiguous".

### 1.3 Execution / Canvas

| Limit | Default | Hard cap | Diagnostic |
|---|---|---|---|
| Instruction budget per `init` call | 100 000 | 1 000 000 | `RUN002` |
| Instruction budget per tick | 100 000 | 1 000 000 | `RUN002` |
| Call depth | 256 | 1 024 | `RUN003` |
| Frame stack bytes (estimated) | 8 MiB | 32 MiB | `RUN003` |
| Canvas width/height | 1..4096 (literal) | 4096 | `SEM013`/`RUN004` |
| Draw commands per tick | 10 000 | 50 000 | `RUN002` |
| Retained console lines | 2 000 | 10 000 | `RUN007` |
| Retained console bytes | 1 MiB | 4 MiB | `RUN007` |
| String value bytes | 1 MiB | 4 MiB | `RUN007` |
| Ticks caught up per animation callback | 5 | 5 | UI banner only |
| Ticks per `step` command | 1 | 1 | — |
| Message batch size (main↔worker) | 1 000 rows / 1 MiB | 5 000 / 4 MiB | `RUN005` |
| Worker restart on new Run | always | — | — |

Tick model: fixed `dt = 1/60`; `frame` starts at 0 and increments **after** a
successful tick; `time = frame / 60`; both zero during initialization; both
read-only. Pause freezes simulation; step runs exactly one tick; speed changes
scheduling only. Uncaught throw stops animation. No implicit `clear()`.

---

## 2. CSP and browser security

Served document header (and `<meta http-equiv>` fallback for exported HTML):

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' blob:;
  worker-src 'self' blob:;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self';
  connect-src 'none';
  object-src 'none';
  base-uri 'none';
  form-action 'none';
  frame-ancestors 'none';
```

- **No** `eval`, `new Function`, `document.write`, `innerHTML` with user text,
  remote scripts, CDNs, telemetry or network calls.
- Compilation and execution run in **separate workers**; the execution worker
  receives only a verified `JsArtifact`/`AssembledProgram`, never source text.
- Main thread validates every worker message and the host whitelist.
- Stop calls `Worker.terminate()` immediately; a hostile infinite loop cannot
  block the studio UI.
- User strings render with `textContent`/canvas `fillText`; SVG/HTML exports
  escape labels, and JS constants escape `<`, U+2028 and U+2029.

---

## 3. Offline strategy

**Studio offline.** `npm run build` produces a static `dist/` with bundled
assets. Offline use is one of:
1. `npm run serve` — bundled local static server (`vite preview`, no internet), or
2. an installed single-file Studio build, if module/worker policy permits.

Double-clicking `dist/index.html` is **not** promised unless tested in the
target browser, because `file://` module/worker CSP differs. This limitation is
stated in `docs/limitations.md` and the README.

**Standalone export.** `output/<name>.html` is one self-contained file:
styles, canvas, console, inlined generated JS and the fixed runtime prelude.
No server, no internet; opens from `file://` in the target browser. If Blob
workers are blocked, exported HTML uses the documented bounded main-thread
dispatch fallback with strict yields/Stop — explicitly labelled, never an AST
fallback. Studio itself always isolates long jobs in workers.

**Pre-viva test matrix.** Chrome/Edge/Firefox current on the teacher's
presentation machine: Studio offline build, `.pasm` export, `.js` export,
exported `.html` from `file://`, Stop on infinite loop, injection strings.

---

## 4. Repository and tooling setup (greenfield)

```
PixelCraft/
  package.json  package-lock.json  tsconfig.json  vite.config.ts
  eslint.config.js  playwright.config.ts  vitest.config.ts
  index.html  README.md  LICENSE?  .gitignore
  core/  runtime/  cli/  ui/  data/  examples/  tests/  docs/
```

- **Single npm package**, no workspaces. Node 20+ LTS, TypeScript `strict`.
- Dependencies: `react`, `react-dom`, `codemirror` (+ language packages),
  `viz.js` or `@viz-js/viz`, `vite`, `@vitejs/plugin-react`, `typescript`,
  `vitest`, `@playwright/test`, `tsx`, `eslint` (+ TS plugin).
- Scripts (exact names are the contract):

```json
{
  "dev": "vite",
  "build": "tsc -b && vite build",
  "typecheck": "tsc --noEmit",
  "lint": "eslint .",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test",
  "serve": "vite preview",
  "compile": "tsx cli/main.ts"
}
```

- CLI surface: `npm run compile -- examples/D5.pxl -o output/D5.html
  --tokens --ast --symbols --tac --asm --js --no-opt`, plus
  `assemble <file.pasm>` and `translate <file.pasm> -o <out.js>`.
- CI (when set up): install from lockfile → lint → typecheck → unit/golden →
  build → e2e. No cached/dirty artifacts in release.
- Git: `main` protected by convention; small commits per gate; `docs/` ships
  with the code; no secrets, no `node_modules`, no generated `dist` committed
  unless the deliverable explicitly requires a build snapshot.

---

## 5. Where each limit is enforced

| Layer | Enforces |
|---|---|
| Lexer | source size, string length, int range, error cap |
| Parser | tokens, error cap, recovery progress |
| Semantic | error cap, static zero, color ranges |
| ICG/optimizer | instruction/block caps, fixed-point iteration caps |
| Target | liveness iterations, temp/slot caps, spill count |
| Assembler | text size, instruction/slot/global/constant caps, verifier |
| JS generator | artifact schema/version, code size |
| Worker host | wall-clock, message bounds, runId/sourceVersion, termination |
| VM/runtime | instruction, call depth, draws, console, string, output budgets |

Each enforcement point emits the registry code from §1, attaches the source
span (or artifact location when no source exists), and is covered by a fixture
in `tests/golden/limits/`.
