# External items and how they are closed

Everything inside the repository is complete (see
`doc/implementation-checklist.md`). This file is the single record of the items
that are set outside the repository.

**They are closed for this submission by the project owner's decision
(ADR-024).** That is a real decision with a real limit: it means the answers are
mine and are labelled `owner-decided`, and it does **not** mean a lecturer agreed
to anything. The evidence rule below still applies — if a written answer ever
arrives, it supersedes the owner decision in one commit.

**Standing rule (ADR-022).** An item below may be marked `MET` only when a
written source exists: a message, letter or portal receipt, with a date and the
name of the person who wrote it. Until then the row stays `OPEN`, and no
document, application screen, release note or viva script may describe it as
approved, answered or met. Simulated rulings live in
`doc/instructor-rulings.md` and are labelled as simulated everywhere.

Status legend: `DECIDED (owner)` = the project owner answered it and the answer is
labelled as an owner decision · `MET` = a written external source is on file,
recorded with its date · `OPEN` = waiting on a human outside the project, which
nothing is any more.

| ID | Item | Decided as | Status |
|---|---|---|---|
| EXT-1 | Lecturer confirmation of Q1–Q5 (ISA/PCASM, LALR(1) terminology, requirement baseline, behaviour defaults, grading split) | the five answers in `doc/instructor-rulings.md`, labelled `owner-decided`, defended in the viva | **DECIDED (owner)** |
| EXT-2 | The real submission deadline | no committed file depends on it, so none can go stale; submission happens when the owner sends it | **DECIDED (owner)** |
| EXT-3 | Submission channel and archive limits | portal assumed, email and USB as fallbacks; ~9.5 MiB full and sub-6 MiB minimal archives both fit the stated 25 MB limit | **DECIDED (owner)** |

## EXT-1 — lecturer confirmation (optional follow-up, not a gate)

**Send it if you want to:** `doc/lecturer-confirmation-request.md` — already
written, five numbered asks, one reply covers all of them. Sending it changes
nothing about this submission; a reply, if it comes, is applied by the six steps
below.
**Attach or link:** `doc/isa.md` (register table + calling convention),
`doc/report.pdf`, and the released ZIP.
**Exit criterion:** a written reply, dated, naming the person. Then, in **one
commit**:

1. `doc/instructor-rulings.md` — replace the "simulated" provenance paragraph
   with the real source (person, date, channel) and delete the simulated
   wording; if the reply differs, rewrite the affected answer instead.
2. `doc/teacher-questions.md` — flip the status line from "answered — in a
   simulation" to the real answer date, quoting the source.
3. `doc/decisions.md` — append a superseding ADR that records the real source
   and states which of ADR-019 / ADR-021 it confirms or replaces.
4. `doc/implementation-checklist.md` — move the `owner-decided` rows to
   `passed` **only** where the lecturer's reply matches what the code does.
5. `SUBMISSION.md` — update "Honest status" and this table to `MET`.
6. Re-cut the release bundle and ZIP (see "Re-cutting the release" below).

**If the reply differs from the code:** the code follows the reply. The affected
rows go back to `pending` first and the change is made under a new commit, never
by relabelling the existing evidence.

## EXT-2 — deadline

**Exit criterion:** a written date. Then add it to `SUBMISSION.md` (top block)
and `doc/report.md` §12, and check that the rehearsal and the record date in
`doc/test-manifest.json` are still inside it.

**Until then:** the project is deadline-agnostic by design — no committed file
contains a date that would become false, and the ZIP is channel-independent. If
the deadline turns out to be inside the time needed to re-run
`npm run release:check` (about 4 minutes), ship the current ZIP as-is: it is
already verified and hashed.

## EXT-3 — portal and rubric

**Exit criterion:** the portal URL, its accepted archive size/format, and the
receipt after upload. Then: record the URL and limits here, note the receipt in
`SUBMISSION.md`, and delete the "USB as backup" assumption from the report if
the course says otherwise.

**Until then:** two archives already exist and both are inside the limits that
were stated — `release/pixelcraft-studio-0.1.0.zip` (~9.5 MiB, full) and the
minimal variant (`node scripts/release-zip.mjs --minimal`, under 6 MiB).

## Re-cutting the release

The published archive is normally produced by
`.github/workflows/release.yml` (ADR-023): push a tag, or run that workflow with
the tag as its input. It runs the gates, writes the manifest from the test
reports, packs, verifies, zips, uploads with `--clobber` and rewrites the release
notes with the new byte size and SHA256. Use the manual recipe below only when CI
is unavailable; it is the same sequence, done by hand after a real change lands
(not for a docs-only edit):

```bash
npm run release:check                # typecheck, lint, unit, build, e2e
UNIT_TESTS=<n> UNIT_FILES=<n> E2E_TESTS=<n> npm run release:manifest
npm run release:bundle && npm run release:verify-bundle && npm run release:zip
git commit -am "chore(release): re-cut v<version> from <commit>" && git push
gh release upload v<version> release/pixelcraft-studio-<version>.zip --clobber
```

Then put the new ZIP's `sha256` in the release notes, because the asset URL stays
the same while the bytes change. The CI job does this step for you.
