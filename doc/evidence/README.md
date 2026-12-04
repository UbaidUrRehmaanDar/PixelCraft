# G2 evidence — lexical analysis, master DFA, keyword trie, regex lab

Captured in local Chrome against the built Studio (`npm run dev`, 1440×1000).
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

**Automated evidence**

- `npm test` — 102 tests pass, including 5 master-DFA conformance tests, 5 keyword-trie
  tests, 8 regex/automata tests, 6 lexical-view tests, 18 parser tests and 6 grammar
  registry tests.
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
  operator parser rejects unsupported grammars and broken input. No semantic
  typing exists yet.
