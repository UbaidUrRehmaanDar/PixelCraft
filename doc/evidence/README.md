# Evidence — G2 through G7 (lexer, parser, Grammar Lab, semantics, ICG, optimization)

Captured in local Chrome against the built Studio (`npm run dev`, 1440-wide viewport; G5–G7 pages at 1440×1300).
These are actual screenshots, not mockups.

| File | What it shows |
|---|---|
| `g2-home-after-compile.png` | Shell after Compile: real token count/DFA events, token dock, honest "no parser yet" message |
| `g2-master-dfa.png` | 20-state / 64-transition master DFA graph and the full transition table |
| `g2-keyword-trie.png` | Keyword trie built from the 37-word registry, with terminal table |
| `g2-regex-lab.png` | `(a|b)*abb` built by Thompson construction + subset construction, simulation and tables |
| `g3-grammar.png` | 61-rule registry, selected rule, EBNF and generated BNF (134 lines) |
| `g3-rd-trace.png` | Real recursive-descent enter/consume/return/error/recover events |
| `g3-parse-tree.png` | Distinct CST and AST views, switchable, with spans |
| `g4-grammar-lab-ll1.png` | Grammar Lab: nullable/FIRST/FOLLOW and conflict-free LL(1) table + driver |
| `g4-grammar-lab-lalr.png` | Canonical LR(1) vs LALR(1): merged states and merge-induced conflicts |
| `g4-grammar-lab-operator.png` | FIRSTVT/LASTVT relations and accepted operator-precedence parse |
| `g5-symbol-table.png` | Scope tree, stable symbol IDs, uses and symbol entries |
| `g5-sdd.png` | Real SDD attribute records and the `1011 → 11` binary-to-decimal lab |
| `g5-activation.png` | Conceptual activation frames with globals and no invented offsets |
| `g6-tac.png` | Typed TAC listing with spans, effects and origins |
| `g6-backpatching.png` | Real makelist/merge/patch mutation log |
| `g6-basic-blocks.png` | Leaders, terminators, predecessors/successors and unreachable blocks |
| `g6-cfg.png` | CFG graph and normal/exception edge table |
| `g6-tac-interpreter.png` | Independent TAC oracle output, host log and instruction trace |
| `g7-constant-folding.png` | Real fold records and optimized instruction count |
| `g7-dag.png` | Per-block value DAG with shared nodes and current labels |
| `g7-loop-lab.png` | Natural-loop eligibility, executed unrolling and lab equivalence |
| `g7-before-after.png` | Pass order, counts, change records and TAC-oracle equivalence |

**Automated evidence**

- `npm test` — 247 tests pass across 24 files, including lexer/DFA conformance,
  parser/CST/AST, Grammar Lab, semantic checks, 22 ICG tests, 6 ICG-view tests,
  19 optimization tests and 6 optimization-view tests.
- Conformance test: every scanner transition in the corpus must exist in
  `core/lexer/dfa.ts`; every declared state must be reached.
- Differential test: DFA acceptance equals independent NFA simulation for all
  strings over `{a,b}` up to length 5.

**Honest limits**

- DFA minimisation is not implemented (optional P2 topic); the Lab says so.
- The regex subset rejects lookaround, anchors and backreferences by design.
- The master graph is a layered SVG projection. Copy-DOT is available; Graphviz
  rendering is not a dependency yet.
- Layout is verified by DOM geometry (document `scrollWidth === clientWidth`);
  graph SVGs scroll inside their own container.
- G3 evidence: parser consumes 58/58 tokens for D5, produces 31 AST nodes, and
  reports SYN001–SYN006 on the negative corpus.
- G4 evidence: bounded ambiguity search reports a witness but never claims
  unambiguity; LALR merging is shown with a real merge-induced conflict; the
  operator parser rejects unsupported grammars and broken input.
- G5 evidence: every AST node has a type annotation; every Identifier has a
  resolved `sym:` ID; all SEM001–016, TYP001–010 and CTL001–014 diagnostics are
  fixture-tested. Activation frames are explicitly conceptual: no offsets or
  spills are claimed before G8/G9.
- G6 evidence: no unresolved patch remains; short-circuit calls are skipped;
  recursive throw/catch and return/continue handler unwinding are executed;
  switch matches once with no fall-through; CFG verifies handler depth and
  must-defined temps. The interpreter is labelled an oracle, not the Run path.
- G7 evidence: every default pass is followed by CFG validation; unsafe integer
  products and non-finite results are not folded; negative zero is preserved;
  CSE facts are invalidated by stores; DCE keeps effects and throws; loop
  transformations are checked with the TAC oracle; jamming and machine idioms
  are rejected or deferred rather than faked.
