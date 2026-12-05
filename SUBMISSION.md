# Submission

**Project:** PixelCraft Compiler Studio — an offline educational compiler IDE for
the PixelCraft 2D-graphics DSL.
**Repository:** https://github.com/UbaidUrRehmaanDar/PixelCraft (public)
**Recorded suite:** see `doc/test-manifest.json` (unit, browser and the commit
the counts were measured at).
**Status:** complete. 329 unit tests, 23 browser tests, axe-core audit with zero
WCAG A/AA violations, 12/12 rehearsal steps, verified bundle and ZIP.

## What is in the submission

| Item | Where |
|---|---|
| Source code, lockfile, tests, scripts | the repository (this folder) |
| Setup and build/run instructions | `README.md` (commands table) and the bundle README |
| Release report (Markdown + PDF) | `doc/report.md`, `doc/report.pdf` |
| Performance measurements | `doc/performance.md` |
| Accessibility notes | `doc/accessibility.md` |
| Evidence (screenshots, rehearsal, failure corpus, manifest) | `doc/evidence/` |
| Demo corpus with real artifacts | `public/release/` |
| Offline bundle (build + samples + docs + hashes) | `release/pixelcraft-studio-<version>/` |
| Implementation checklist derived from the rulings | `doc/implementation-checklist.md` |

## Run it

```bash
npm ci                 # install (Node 20+)
npm run typecheck && npm run lint && npm test && npm run build
npm run dev            # Studio at the printed address
npm run serve:dist     # or serve the production build, no downloads needed
```

No network access is required to run the Studio or the exported pages.

## Offline / presentation fallbacks

1. `release/pixelcraft-studio-<version>/studio/` served with
   `python -m http.server 8080 --directory studio` (no Node needed).
2. `release/pixelcraft-studio-<version>/samples/d15-showcase.html` opened
   directly from disk in Chrome (no server needed).

## Honest status

The implementation through G13 is complete and tested. PCASM, the LALR(1)
terminology, the behaviour defaults and the grading split are recorded in
`doc/instructor-rulings.md` as a **simulated** ruling (project owner acting as
instructor) — not the real lecturer's approval. The real lecturer's confirmation
of the ISA, terminology and course materials, the real deadline and the real
submission portal remain open; nothing in this submission invents them.
