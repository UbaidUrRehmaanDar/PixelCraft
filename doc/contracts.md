# PixelCraft — Interface Contracts (v1)

**Status:** accepted for implementation (ADR-001, ADR-007). Schemas are
**versioned and frozen**; changing a field is an ADR + change-log entry.
Owner files: `core/common/*.ts`, `runtime/workerProtocol.ts`, `docs/contracts.md`.

All schemas use `version: 1` unless stated. Unknown versions are rejected
(`JSG001`, `RUN005`, `IOF002`). All IDs are stable ASCII within one compilation.
No contract carries HTML, raw JS or executable strings except the explicitly
named JS artifact text.

---

## 1. Common types

```ts
type Phase = 'lexical'|'syntax'|'semantic'|'type'|'icg'|'optimization'|
 'target'|'assembly'|'jsgen'|'runtime'|'grammar'|'io';

interface Span {                 // UTF-16 code units, 1-based line/col
  start: number; end: number;
  line: number; col: number; endLine: number; endCol: number;
}
interface Diagnostic {
  id: string;                    // unique per compilation, e.g. 'd-17'
  code: string;                  // 'TYP001' (see diagnostic-registry.md)
  phase: Phase;
  severity: 'error'|'warning'|'info';
  message: string;
  span?: Span;
  related?: { span: Span; message: string }[];
  hint?: string;
  artifactId?: string;           // token/tac/asm/JS id when applicable
}
interface Step {
  id: string; title: string; detail: string;
  highlightIds: string[];
  sourceSpans?: Span[];
  event: string;                 // 'dfa.transition', 'rd.enter', 'patch.apply', ...
  data: unknown;                 // per-event payload, see §7
}
interface PhaseResult<T> {
  status: 'ok'|'error'|'partial'|'skipped'|'cancelled';
  output?: T;
  diagnostics: Diagnostic[];
  steps: Step[];
  traceTruncated?: boolean;
  elapsedMs: number;
}
interface LimitConfig {           // defaults in runtime-and-limits.md
  sourceBytes: number; instructionBudget: number; callDepth: number;
  canvasMin: number; canvasMax: number; drawPerTick: number;
  consoleLines: number; consoleBytes: number; stringBytes: number;
  grammarProductions: number; grammarStates: number; grammarItems: number;
  grammarMs: number; compileMs: number; outputBytes: number;
}
interface CompileOptions {
  optimize: boolean; passes: string[];
  trace: 'summary'|'full';
  limits: LimitConfig;
}
interface Compilation {
  version: 1; runId: string; sourceVersion: number; source: string;
  options: CompileOptions;
  phases: Partial<Record<Phase, PhaseResult<unknown>>>;
  sourceMap: OriginMap;
  artifacts: ArtifactRef[];
}
```

`StatusCode` is exactly the five `PhaseResult.status` values. A skipped or
cancelled phase is **never** rendered green.

---

## 2. OriginMap — the cross-phase join

One graph per compilation, stored as side tables plus forward/backward indices.

```ts
interface OriginNode {
  id: string;                    // 'tok:12' 'ast:41' 'tac:88' 'asm:__render#17'
  kind: 'token'|'cst'|'ast'|'symbol'|'tac'|'optimized'|'alloc'|'asm'|
        'js'|'event'|'diagnostic';
  span?: Span;                   // absent for synthetic/host artifacts
  synthetic?: true;              // explicitly labelled in the UI
  label: string;                 // short human label, escaped text only
  parentIds: string[];           // structural parent(s)
  removedBy?: string;            // pass id when an artifact was optimized away
}
interface OriginEdge {
  from: string; to: string;
  relation: 'derived-from'|'lowered-to'|'maps-to'|'declared-at'|'used-at'|
            'folded-from'|'spilled-to'|'executes-as'|'caused';
  note?: string;
}
interface OriginMap {
  version: 1; compilationId: string;
  nodes: OriginNode[]; edges: OriginEdge[];
  bySpanStart: Record<number, string[]>;   // index, rebuilt on load
  byArtifactId: Record<string, string[]>;
}
```

**Rules.** Every token, AST node, TAC instruction, assembly instruction and JS
range has exactly one origin node. A folded instruction keeps a `removedBy`
node and a `folded-from` edge to its replacement — the UI shows "optimized
away", never a fake PC. Click-through uses edges only, never text matching.
Synthetic nodes (trampoline, handler cleanup, spill loads) are marked.

`.map.json` export = `{ version, compilationId, sourceHash, asmTextHash,
jsHash, nodes, edges }`. Debug metadata can never change execution semantics;
tampering with the sidecar yields `ASM`/`JSG` warnings, not altered behaviour.

---

## 3. Assembled program and JS artifact

`AssembledProgram` is defined in `isa.md` §7. Additional JSON artifact:

```ts
interface JsArtifact {
  version: 1; compilationId: string; runId: string;
  engine: 'pcasm-to-js';           // never 'ast'
  asmTextHash: string;             // ties JS to the exact assembled text
  code: string;                    // executable module text; escaped, no eval of source
  lineMap: { jsLine: number; asmLine: number; functionId: string;
             instructionIndex: number; originIds: string[] }[];
  canvas: { width: number; height: number };
  limits: LimitConfig;
}
```

**Backend invariant.** `emitJavaScript` accepts only a verified
`AssembledProgram`. The production pipeline may not import the legacy AST
backend; a test asserts no `ast→js` import on the Run/Export path, and that
`emitAssembly → text → assemble(text) → emitJavaScript` is actually called.

---

## 4. Worker protocol (compile worker and execution worker are separate)

Envelope, both directions:

```ts
interface Envelope<T> {
  version: 1; runId: string; sourceVersion: number;
  seq: number;                    // monotonic per worker
  type: string; payload: T;
}
```

Main → compile worker: `compile` `{ source, options }`, `cancel` `{ runId }`.
Compile worker → main: `phase` `{ phase, result }` (streamed),
`compiled` `{ compilation, artifacts }`, `error` `{ diagnostics }`,
`limit` `{ phase, code, detail }`, `cancelled` `{ runId }`.

Main → execution worker: `start` `{ artifact: JsArtifact | AssembledProgram,
tickHz: 60, limits }`, `tick` `{ count }`, `pause`, `resume`, `step`,
`reset`, `stop`.
Execution worker → main: `ready`, `commands` `{ batch: DrawCommand[] }`,
`console` `{ lines: string[] }`, `state` `{ frame, time, pc, functionId,
registers, slots, globals, handlers, pendingException }`,
`error` `{ diagnostic, callStack }`, `limit` `{ code, detail }`,
`done` `{ reason: 'eof'|'stopped'|'error'|'limit' }`.

```ts
type DrawCommand =
 | { op:'clear' }
 | { op:'fillRect'; x:number; y:number; w:number; h:number; color:string }
 | { op:'arc'; x:number; y:number; r:number; color:string }
 | { op:'line'; x1:number; y1:number; x2:number; y2:number; color:string }
 | { op:'pixel'; x:number; y:number; color:string }
 | { op:'text'; text:string; x:number; y:number; color:string };
// each command carries { seq, frame, originIds } in the batch row
```

**Main-thread validation.** Check envelope version, `runId` equals the current
run, `sourceVersion` equals the current editor version, message schema, array
bounds, draw argument ranges, color format, console/byte caps and the host
whitelist. Drop stale results silently; terminate the previous worker on a new
Run. A compile error blocks `start` (`JSG001` if attempted).

**Cancellation/limits.** Stop terminates the worker immediately. Compile
timeout `IOF`/`GRM005` uses the configured limit. An incomplete trace is
`traceTruncated: true` + a visible cap banner.

---

## 5. Diagnostic pipeline rule

Phases run in order; the first phase with `severity:'error'` stops downstream
production work while keeping all earlier artifacts inspectable.

```
lexical → syntax → semantic/type → icg → optimization → target →
assembly → jsgen → runtime
```

Grammar Lab results are independent and never block a production Run. Runtime
diagnostics never erase compile artifacts; the last successful Canvas frame is
shown with a **stale** label. A caught user exception is an `event`, not a
failed compilation.

---

## 6. Persistence / export artifacts

| Artifact | Extension | Contents |
|---|---|---|
| Source | `.pxl` | exact UTF-8 source text |
| Assembly | `.pasm` | canonical PCASM text |
| JS | `.js` | `JsArtifact.code` only, plus a header comment with hashes (no secrets) |
| Standalone | `.html` | self-contained: styles, canvas, console, inlined generated JS + fixed runtime prelude, escaped metadata |
| Provenance | `.map.json` | OriginMap export + hashes |
| Tables | `.csv` | tokens, symbols, sets, tables, liveness, allocation, changes |
| Diagrams | `.svg` / `.png` | generated from the same data as the on-screen graph |

Exports are written atomically only on success; the source file is never
overwritten. HTML export never interpolates user source into script position:
only escaped strings in constant/data position.

---

## 7. Step payload catalogue (minimum)

| `event` | Payload |
|---|---|
| `dfa.transition` | `{ from, to, char, charClass, consumed, accepting }` |
| `lex.emit` | `{ tokenId, kind, lexeme, value, span }` |
| `rd.enter/consume/return/error/recover` | `{ rule, productionId?, lookahead, stack }` |
| `grammar.first/fo/follow` | `{ symbol, added[], iteration, reason }` |
| `lr.closure/goto/state/action/conflict` | `{ stateId, items[], symbol, target }` |
| `sem.declare/lookup/type/return` | `{ symbolId, scopeId, type, expected? }` |
| `tac.emit/patch/makelist/merge` | `{ instructionId, list, label }` |
| `opt.change` | `{ pass, beforeIds, afterIds, reason, preconditions }` |
| `live.iter/use/def` | `{ blockId, inSet, outSet, iteration }` |
| `alloc.pick/spill` | `{ tempId, register, slot, order }` |
| `asm.parse/resolve/verify` | `{ line, label, pc, rule, ok }` |
| `vm.step/call/throw/catch/halt` | `{ pc, opcode, before, after, originIds }` |

Steps never store a full copy of growing state; store deltas/checkpoints, and
bounded traces disclose truncation.

---

## 8. Compatibility and versioning

- One `artifactSchemaVersion` per artifact; the UI rejects mismatches with
  `JSG001`/`IOF002` and offers "recompile".
- Old public interfaces (`ok/output/errors`) are preserved only via adapters
  for tests; new code uses `PhaseResult`.
- A persistent `docs/implementation-audit.md` records the actual commands,
  tool versions and evidence for the empty greenfield baseline.
