# Presentation rehearsal — twelve demo steps

Recorded 2026-12-05T19:57:19.411Z by `npm run release:rehearse` against the packaged studio
(`release\pixelcraft-studio-0.1.0\studio`) in Chrome at **1366×768**, served by the zero-dependency server.

**Result: all 12 steps passed in 3.0 s.**

| Step | What was driven | Checks | Time | Screenshot |
|---|---|---|---|---|
| D01 Start with the pipeline | real UI actions | 3 | 25 ms | `doc/evidence/rehearsal/D01-home.png` |
| D02 Compile the D5 animation | real UI actions | 3 | 204 ms | `doc/evidence/rehearsal/D02-tokens.png` |
| D03 Inspect the CST and AST | real UI actions | 2 | 123 ms | `doc/evidence/rehearsal/D03-cst-ast.png` |
| D04 Show typed semantics | real UI actions | 2 | 137 ms | `doc/evidence/rehearsal/D04-annotated-tree.png` |
| D05 Demonstrate FIRST/FOLLOW live | real UI actions | 1 | 104 ms | `doc/evidence/rehearsal/D05-first-follow.png` |
| D06 Show LALR conflict evidence | real UI actions | 2 | 142 ms | `doc/evidence/rehearsal/D06-lalr.png` |
| D07 Trace a typed expression into TAC | real UI actions | 3 | 199 ms | `doc/evidence/rehearsal/D07-tac.png` |
| D08 Prove optimization is guarded | real UI actions | 2 | 156 ms | `doc/evidence/rehearsal/D08-folding.png` |
| D09 Show a spill and its assembly | real UI actions | 4 | 199 ms | `doc/evidence/rehearsal/D09-regalloc.png` |
| D10 Prove assembly drives JavaScript | real UI actions | 2 | 163 ms | `doc/evidence/rehearsal/D10-asm-js.png` |
| D11 Run the animation in the worker | real UI actions | 5 | 1371 ms | `doc/evidence/rehearsal/D11-canvas.png` |
| D12 Close with evidence and honest limits | real UI actions | 4 | 215 ms | `doc/evidence/rehearsal/D12-checklist.png` |

Each check asserts on content that must be visible on screen (tables, headings,
canvas pixels, pending-teacher badges), so a step cannot pass while its page is
empty. Screenshots are captured from the same run.

**Scope:** this is a rehearsal on the designated presentation environment (Chrome
at 1366×768 on the development machine). A different physical machine,
another browser or a real projector is still untested.
