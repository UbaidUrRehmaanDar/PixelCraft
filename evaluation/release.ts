import rawManifest from '../doc/test-manifest.json';

export type ReleaseStatus = 'passed' | 'partial' | 'not-tested' | 'pending-teacher' | 'owner-decided';

export interface ReleaseCheck {
  id: string;
  requirement: string;
  command: string;
  status: ReleaseStatus;
  evidence: string;
  note: string;
}

export interface ReleaseManifest {
  recordedAt: string;
  commit: string;
  environment: string;
  unitTests: number;
  unitFiles: number;
  e2eTests: number;
  typecheck: string;
  lint: string;
  build: string;
  evidence: string;
}

interface RecordedManifest {
  recordedAt: string;
  commit: string;
  environment: { os: string; node: string; npm: string; browser: string };
  commands: Array<{ command: string; status: string }>;
  unitTests: number;
  unitFiles: number;
  e2eTests: number;
}

/**
 * Read from the generated manifest rather than retyped, so the page can never
 * show a count, commit or command status that differs from the shipped file.
 * `npm run release:manifest` is the only writer of that file.
 */
const recorded = rawManifest as RecordedManifest;
const commandStatus = (command: string): string =>
  recorded.commands.find((entry) => entry.command === command)?.status ?? 'not recorded';

export const RELEASE_MANIFEST: ReleaseManifest = {
  recordedAt: recorded.recordedAt,
  commit: recorded.commit,
  environment: `${recorded.environment.os} · Node ${recorded.environment.node} · npm ${recorded.environment.npm} · ${recorded.environment.browser}`,
  unitTests: recorded.unitTests,
  unitFiles: recorded.unitFiles,
  e2eTests: recorded.e2eTests,
  typecheck: commandStatus('npm run typecheck'),
  lint: commandStatus('npm run lint'),
  build: commandStatus('npm run build'),
  evidence: 'doc/test-manifest.json; doc/evidence/README.md',
};

export const RELEASE_CHECKS: readonly ReleaseCheck[] = [
  {
    id: 'REL01',
    requirement: 'Clean typecheck, lint and production build',
    command: 'npm run typecheck && npm run lint && npm run build',
    status: 'passed',
    evidence: 'release manifest; CI workflow',
    note: 'All three commands exited 0 on the recorded environment.',
  },
  {
    id: 'REL02',
    requirement: 'All mandatory unit/golden/differential tests pass',
    command: 'npm test',
    status: 'passed',
    evidence: 'evaluation/release.ts; doc/test-manifest.json',
    note: 'Recorded count is in the manifest; skipped required tests would block release.',
  },
  {
    id: 'REL03',
    requirement: 'Browser end-to-end suite passes on real data',
    command: 'npx playwright test',
    status: 'passed',
    evidence: 'tests/e2e/*; doc/evidence/g*.png',
    note: 'Includes canvas pixels, every sidebar destination, offline file:// export and evaluation views.',
  },
  {
    id: 'REL04',
    requirement: 'Assembly text is genuinely required for JavaScript',
    command: 'assembly/JS mutation and bypass tests',
    status: 'passed',
    evidence: 'tests/unit/assembly.test.ts; tests/unit/jsgen.test.ts',
    note: 'Changing a legal assembly constant changes output; invalid assembly produces no JS and no program.',
  },
  {
    id: 'REL05',
    requirement: 'Standalone HTML runs offline in the target browser',
    command: 'Playwright download + file:// run',
    status: 'passed',
    evidence: 'tests/e2e/runtime.spec.ts; doc/evidence/g11-offline-standalone.png',
    note: 'Verified in Chrome with no network. Safari/Firefox file:// behavior is not claimed.',
  },
  {
    id: 'REL06',
    requirement: 'Checked-in sample .pxl/.pasm/.js/.html artifacts',
    command: 'CLI compile --asm/--js/--html',
    status: 'passed',
    evidence: 'public/release/; npm run release:failures',
    note: 'D1–D5, D12, D13 and D15 ship as .pxl/.pasm/.js/.html; the D14 failure corpus log is captured from the CLI.',
  },
  {
    id: 'REL07',
    requirement: 'Final report and evaluation evidence bundle',
    command: 'manual review',
    status: 'passed',
    evidence: 'doc/report.md; doc/test-manifest.json; release page',
    note: 'Report separates implemented/tested facts from pending teacher approval.',
  },
  {
    id: 'REL08',
    requirement: 'No mock, silent fallback or fabricated phase output',
    command: 'source audit + invalid fixtures',
    status: 'passed',
    evidence: 'doc/decisions.md; invalid assembly tests',
    note: 'Failed phases stop downstream work; worker failure is RUN006, never an AST fallback.',
  },
  {
    id: 'REL09',
    requirement: 'Performance on the presentation-sized corpus',
    command: 'npm run release:bench',
    status: 'passed',
    evidence: 'doc/performance.md',
    note: 'Demo corpus compiles in 5–6 ms end to end; a 149 kB source takes ~1.3 s after fixing two quadratic defects. No claim is made for arbitrary inputs.',
  },
  {
    id: 'REL10',
    requirement: 'Accessibility and presentation-mode audit',
    command: 'npm run release:a11y',
    status: 'passed',
    evidence: 'doc/evidence/a11y-audit.json; tests/e2e/a11y.spec.ts; doc/accessibility.md',
    note: 'axe-core 4.14.1 scans all 73 screens of the packaged bundle with zero WCAG A/AA violations; the fixes were real (contrast tokens, tree structure, keyboard-reachable scroll panes). Screen-reader user testing is still not part of the evidence.',
  },
  {
    id: 'REL11',
    requirement: 'Full demo rehearsed on the presentation environment',
    command: 'npm run release:rehearse',
    status: 'passed',
    evidence: 'doc/evidence/g13-presentation-rehearsal.json/.md + rehearsal/D01–D12 screenshots',
    note: 'All twelve steps driven with their real actions against the packaged bundle in Chrome at 1366×768, 33 checks, 2.8 s, no console errors. A different physical machine or projector remains untested.',
  },
  {
    id: 'REL12',
    requirement: 'Real-lecturer confirmation of the custom virtual ISA PCASM (Q1)',
    command: 'owner decision (ADR-021)',
    status: 'owner-decided',
    evidence: 'doc/instructor-rulings.md; doc/decisions.md ADR-021',
    note: 'Decided by the project owner: PCASM ships as the custom virtual ISA with the recorded register convention. This is a project decision, not a lecturer approval; a real lecturer answer would replace this row.',
  },
  {
    id: 'REL13',
    requirement: 'Real-lecturer confirmation of the course meaning of “LLR” (Q2)',
    command: 'owner decision (ADR-021)',
    status: 'owner-decided',
    evidence: 'doc/instructor-rulings.md; doc/decisions.md ADR-021',
    note: 'Decided by the project owner: “LLR” is treated as LALR(1) and is named LALR(1) everywhere. Not a lecturer approval; the question stays available for the viva.',
  },
  {
    id: 'REL14',
    requirement: 'Real course materials and the official requirement list (Q3)',
    command: 'owner decision (ADR-021)',
    status: 'owner-decided',
    evidence: 'doc/requirements-traceability.md; doc/decisions.md ADR-021',
    note: 'Decided by the project owner: submission is measured against this repository’s own 33-row matrix (every implemented row traceable to code and test). No official course list was ever supplied, and none is claimed.',
  },
  {
    id: 'REL16',
    requirement: 'Demo corpus beyond the two original samples',
    command: 'CLI --asm/--js/--html per sample',
    status: 'passed',
    evidence: 'public/release/README.md with expected outputs',
    note: 'D2, D3, D4, D12, D13 and D15 added with expected output verified by running the generated JavaScript; D14 failures captured in a log.',
  },
  {
    id: 'REL17',
    requirement: 'Layout fits projector-sized viewports',
    command: 'npx playwright test tests/e2e/responsive.spec.ts',
    status: 'passed',
    evidence: 'tests/e2e/responsive.spec.ts',
    note: 'No horizontal overflow at 1366×768 or 1920×1080 across every sidebar destination.',
  },
  {
    id: 'REL19',
    requirement: 'Register and calling convention match the approved ABI',
    command: 'npm test -- tests/unit/abi.test.ts',
    status: 'passed',
    evidence: 'tests/unit/abi.test.ts; doc/isa.md §1/§4',
    note: 'Only R1–R3 are allocated, every RET names R0, no instruction writes R0 as a temp, R7 is rejected by the verifier, and a value live across a call keeps its value in both the VM and the generated JavaScript.',
  },
  {
    id: 'REL20',
    requirement: 'Every requirement row links implementation and test',
    command: 'npm test -- tests/unit/traceability.test.ts',
    status: 'passed',
    evidence: 'tests/unit/traceability.test.ts; evaluation/requirements.ts',
    note: 'A test fails if any non-external row lacks an implementation path, a test path, or names a file that does not exist. Documentation alone never counts.',
  },
  {
    id: 'REL18',
    requirement: 'Report follows the mandated twelve-section structure',
    command: 'manual review',
    status: 'passed',
    evidence: 'doc/report.md §1–§12 + references, doc/report.pdf',
    note: 'Sections are the twelve mandated headings in order, with references [1]–[8] and a reproduction appendix; PDF rendered from the same source.',
  },
  {
    id: 'REL15',
    requirement: 'Packaged offline build with verifiable hashes',
    command: 'npm run release:bundle',
    status: 'passed',
    evidence: 'release/pixelcraft-studio-<version>/ (git-ignored)',
    note: 'Studio build, samples, report, performance and accessibility notes plus evidence; SHA256SUMS.txt verified after packing.',
  },
] as const;

export const RELEASE_STATUS_LABELS: Record<ReleaseStatus, string> = {
  passed: 'passed',
  partial: 'partial',
  'not-tested': 'not tested',
  'pending-teacher': 'pending teacher',
  'owner-decided': 'owner decision',
};

export const RELEASE_LIMITATIONS: readonly string[] = [
  'PCASM is a custom virtual educational ISA (a register machine with its own text form and assembler), not native machine assembly. It ships by the recorded owner decision ADR-021, which is not a lecturer approval, and it is not x86, MIPS, RISC-V, ARM or WAT.',
  'The execution trace is sampled from the generated dispatcher and may be truncated; it is not the reference VM.',
  'The origin inspector joins token IDs → CST node → AST origin IDs → TAC → assembly PC → JS line → runtime, and says “no CST span recorded” when a span has no node.',
  'Optimization is conservative: unsafe integers, non-finite values and negative zero are handled with guards; no speedup claim is made from instruction counts.',
  'General ambiguity and program termination are undecidable; ambiguity search and execution are bounded and report incompleteness.',
  'Standalone HTML worker execution was verified in Chrome from file://; Safari/Firefox file:// behavior is not claimed.',
  'The full Studio static build is served locally; double-clicking dist/index.html is not promised.',
  'Accessibility has labels, focus styles and reduced-motion support, but a full screen-reader audit is still pending.',
  'Teacher approval of the ISA, of the “LLR” terminology and of the course materials is still pending and is never inferred from the test suite; the equivalence of “LLR” and LALR(1) is unconfirmed.',
] as const;
