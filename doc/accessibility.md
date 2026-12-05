# Accessibility and presentation notes

**Status:** partial audit. This document records what is implemented and what is
still untested; it is not a conformance claim.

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

## Not verified / pending

- Full screen-reader walkthrough (NVDA/JAWS/VoiceOver) has not been recorded.
- Contrast ratios were not measured with an automated accessibility tool.
- Focus trapping in the splash modal is not implemented; the modal is simple and
  skippable.
- Presentation-mode font enlargement is implemented through browser zoom and
  print CSS, not a dedicated in-app zoom control.
- The presentation browser/machine (Q B9) is still untested.

## Reproduce a basic check

1. Start `npm run dev -- --port 5180`.
2. Navigate by keyboard only through Home → Compile → Evaluate.
3. Enable OS “reduce motion” and confirm transitions stop.
4. Print `Evaluate → Cheat sheets`; Studio chrome should be hidden.
5. Tab through the Canvas dock and confirm Run/Pause/Step/Stop focus is visible.
