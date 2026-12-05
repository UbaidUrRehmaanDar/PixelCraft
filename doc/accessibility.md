# Accessibility and presentation notes

**Status:** automated audit complete (axe-core 4.14.1, WCAG 2.0/2.1 A and AA,
all 73 screens of the packaged bundle, **zero violations**). Screen-reader user
testing is still not part of the evidence, so this is not a conformance claim.

Reproduce: `npm run release:a11y` (writes `doc/evidence/a11y-audit.json`).
`tests/e2e/a11y.spec.ts` re-checks a representative set on every CI run.

## Implemented

- Semantic page headings and `main`/`nav`/`footer` landmarks.
- Sidebar disclosure buttons expose `aria-expanded`; the active view uses
  `aria-current="page"`.
- Form controls have visible labels or `.sr-only` labels.
- Status updates use `role="status"` / `aria-live` where provided.
- Canvas has an accessible name; the runtime Canvas also has PNG export.
- Global `:focus-visible` outline for keyboard users.
- `prefers-reduced-motion: reduce` disables animations and transitions.
- Print CSS hides Studio chrome so cheat sheets/report tables can be printed.
- Table headers use `<th>`; diagrams that are visual have text/table equivalents
  in their views.
- Empty/not-run/error states are text, not colour-only indicators.

## Checked manually in this repository

- Keyboard: Tab reaches sidebar buttons, editor, Compile/Run, filters and phase
  actions; Space/Enter activate buttons.
- Escape closes the splash; splash can be skipped.
- Colour is not the only signal: badges also contain text (`passed`, `partial`,
  `pending teacher`, `error`, `not run`).
- At 1440×1300 the demo pages do not horizontally overflow the main content
  except inside deliberate `.table-wrap` scroll regions.

## Defects found by the audit and fixed

| Finding | Screens | Fix |
|---|---|---|
| `color-contrast` — muted text `#74839b` on `#14213a` (4.17:1) and `#0f1b30` (4.47:1) | 61 | token changed to `#94a3b8` (≥6:1) |
| `color-contrast` — editor gutter/comment `#64748b` on `#0b1220` (3.93:1) | all | gutter/comment colour changed to `#94a3b8` |
| `color-contrast` — primary button `#e6edf7` on `#2563eb` (4.38:1) | all | button background `#1d4ed8`, text `#ffffff` (≥5:1, hover `#1e40af`) |
| `scrollable-region-focusable` | 18 | `pre`, `.table-wrap`, `.graph-scroll` and `.step-list` are keyboard focusable; the graph region has `role="region"` and a name |
| `nested-interactive` — focusable button inside `<summary>` | 1 (annotated tree) | tree rows now use two sibling controls (disclosure + select) instead of nesting |
| `label-content-name-mismatch` — `aria-label` hid the visible text | 1 | the tree's select button uses its own text as the accessible name with `aria-pressed` |

## Not verified / pending

- Full screen-reader walkthrough (NVDA/JAWS/VoiceOver) has not been recorded.
- Contrast is measured by axe-core's automated check, not by a human with a
  colourimeter on a projector.
- Focus trapping in the splash modal is not implemented; the modal is simple and
  skippable.
- Presentation-mode font enlargement is implemented through browser zoom and
  print CSS, not a dedicated in-app zoom control.
- The presentation browser/machine (Q B9) is still untested.

## Reproduce a basic check

1. Start `npm run dev -- --port 5189`.
2. Navigate by keyboard only through Home → Compile → Evaluate.
3. Enable OS “reduce motion” and confirm transitions stop.
4. Print `Evaluate → Cheat sheets`; Studio chrome should be hidden.
5. Tab through the Canvas dock and confirm Run/Pause/Step/Stop focus is visible.
