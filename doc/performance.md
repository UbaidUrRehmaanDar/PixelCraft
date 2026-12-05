# Performance pass (G13)

**Status:** measured on the developer machine. These are numbers from this
repository, not projections, and they are not a claim about arbitrary or
adversarial inputs or about the teacher's presentation machine.

Reproduce with:

```bash
npx tsx scripts/benchmark.ts --runs 5
```

## Method

- The script calls the same core pipeline the CLI and the Studio call, in the
  same order: lex → parse → semantic → TAC/CFG → optimize → target analysis →
  assembly text → assemble → generated JavaScript.
- One warm-up run per corpus is discarded, then the **median of 5 runs** is
  reported per stage in milliseconds.
- Corpus: the two checked-in release samples (D1 shapes, D5 animation) plus two
  synthetic programs of 150 and 600 declarations. The synthetic sources are
  scaling probes, not shipped samples.
- Environment: Windows, AMD Ryzen 5 4500U, 15.4 GiB RAM, Node v26.13.1,
  runner `tsx` (TypeScript executed directly, no bundling).

## Results — presented pipeline

| Corpus | lex | parse | semantic | tac | optimize | target | asm text | assemble | JS | total |
|---|---|---|---|---|---|---|---|---|---|---|
| D1 shapes | 0.24 | 0.25 | 0.39 | 0.27 | 2.48 | 0.54 | 0.15 | 0.89 | 0.59 | **6.20** |
| D5 animation | 0.21 | 0.34 | 0.42 | 0.39 | 3.65 | 0.39 | 0.13 | 0.61 | 0.56 | **7.54** |
| Synthetic 150 declarations | 1.81 | 2.54 | 2.37 | 1.50 | 22.17 | 2.02 | 1.09 | 3.84 | 2.85 | **40.90** |
| Synthetic 600 declarations | 7.63 | 6.55 | 6.52 | 4.86 | 89.46 | 12.31 | 4.70 | 17.57 | 9.69 | **159.64** |

The demo corpus compiles end-to-end in **6–8 ms**; a 4× larger synthetic source
costs ~3.9× the time, i.e. growth is roughly linear rather than quadratic.

Measured after the register-convention change (`R1–R3` allocatable instead of
`R0–R3`), which moves a little more pressure onto spill slots: the numbers above
are the current ones, and the earlier table in this file's history is superseded.

## Two real quadratic defects found and fixed

Both were found by this pass, fixed in source, and are guarded by
`tests/unit/performance.test.ts`.

**1. Span positions rebuilt the line table per call.**
`positionAt` (in `core/common/span.ts`) recomputed `computeLineStarts(source)`
for every token *and* every scanner transition, so scanning was O(n²). It now
uses a single-slot cache for the source being compiled (the cache holds only the
current source, so nothing is retained after a compile).

| 150 declarations | before | after |
|---|---|---|
| lex | 89.45 ms | 2.10 ms |
| parse | 24.97 ms | 1.40 ms |
| pipeline total | 145.85 ms | 36.30 ms |

**2. Symbol lookup scanned every symbol in the scope.**
`SymbolTable.local/lookup` (in `core/semantic/symbols.ts`) walked the scope's
symbol list and compared names, so each declaration was O(scope size) and a file
of top-level declarations was O(n²). Both now use the existing name index; scope
links still decide visibility, so shadowing semantics are unchanged.

| 149 kB source (8 000 declarations) | before | after |
|---|---|---|
| semantic analysis | 1 608.7 ms | 96.4 ms |
| whole pipeline (to generated JS) | ~2.6 s | ~1.33 s |

**After the register-convention change** the same 149 kB source takes **~3.1 s**
end to end: with three allocatable registers instead of four, far more temps
spill, and the spill loads/stores lengthen selection, assembly and translation.
It is still inside the 10 s `compileMs` budget, but the headroom is now ~3×
rather than ~7×. The presentation corpus is unaffected (6–8 ms), and the demo
sources are two orders of magnitude smaller than this probe.

Remaining time at that size is dominated by the optimizer (~856 ms), which
clones the program per pass; it is linear-ish with a large constant and is the
next candidate if larger inputs ever matter.

## Limits compared with measurement

| Limit (`DEFAULT_LIMITS`) | Value | Measured |
|---|---|---|
| `sourceBytes` | 256 KiB | 149 KiB measured at ~1.3 s total |
| `compileMs` | 10 000 ms | 5–6 ms for the demo corpus, ~1.3 s at 149 KiB |
| `instructionBudget` (runtime, per run) | 100 000 | reached in ~0.3 s in the infinite-loop test |

The Studio is not claimed to be fast on arbitrarily large inputs: the practical
target is the demo corpus, and the 149 KiB measurement is included precisely so
the headroom (or lack of it) is visible rather than implied.

## Not measured here

- Browser (worker) execution speed and Canvas paint time; the runtime suite
  checks budgets and frame behaviour, not throughput.
- Memory use of the Studio tab while running an animation.
- Any third-party machine, including the presentation machine.
