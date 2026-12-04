# G2 evidence — lexical analysis, master DFA, keyword trie, regex lab

Captured in local Chrome against the built Studio (`npm run dev`, 1440×1000).
These are actual screenshots, not mockups.

| File | What it shows |
|---|---|
| `g2-home-after-compile.png` | Shell after Compile: real token count/DFA events, token dock, honest "no parser yet" message |
| `g2-master-dfa.png` | 20-state / 64-transition master DFA graph and the full transition table |
| `g2-keyword-trie.png` | Keyword trie built from the 37-word registry, with terminal table |
| `g2-regex-lab.png` | `(a|b)*abb` built by Thompson construction + subset construction, simulation and tables |

**Automated evidence**

- `npm test` — 78 tests pass, including 5 master-DFA conformance tests, 5 keyword-trie
  tests, 8 regex/automata tests and 6 lexical-view tests.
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
