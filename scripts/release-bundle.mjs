#!/usr/bin/env node
/**
 * Builds the packaged offline release bundle.
 *
 * Layout (release/pixelcraft-studio-<version>/):
 *   studio/        production build (serve locally; do not double-click index.html)
 *   samples/       checked-in D1/D5 .pxl/.pasm/.js/.html artifacts
 *   docs/          release report, test manifest, accessibility notes, evidence
 *   README.md      what the bundle is and how to run it offline
 *   SHA256SUMS.txt hash per file so a copied bundle can be verified
 *
 * Nothing is uploaded and nothing is faked: the build is the real `npm run
 * build` output and the counts in docs/test-manifest.json come from
 * `npm run release:manifest`.
 */
import { createHash } from 'node:crypto';
import { execFileSync, execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

const minimal = process.argv.includes('--minimal');
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = pkg.version;
const outRoot = join('release', `pixelcraft-studio-${version}`);

console.log('building production bundle…');
execSync('npm run build', { stdio: 'inherit' });

if (!existsSync('dist/index.html')) {
  console.error('error: dist/index.html is missing; the build did not produce a bundle.');
  process.exit(1);
}

rmSync(outRoot, { recursive: true, force: true });
mkdirSync(outRoot, { recursive: true });

const copy = (from, to) => {
  if (!existsSync(from)) {
    console.error(`error: expected ${from} to exist before packaging.`);
    process.exit(1);
  }
  cpSync(from, join(outRoot, to), { recursive: true });
};

copy('dist', 'studio');
if (existsSync('SUBMISSION.md')) copy('SUBMISSION.md', 'SUBMISSION.md');

// Samples ship from the repository's tracked files only, so the archive a
// marker opens is exactly the commit it claims to be. Untracked scratch files
// left in public/release by a local run are reported and left out; if git is
// unavailable the whole folder is copied and that is said out loud.
let trackedSamples = null;
try {
  const listed = execFileSync('git', ['ls-files', '-z', 'public/release'], { encoding: 'utf8' });
  trackedSamples = listed.split('\0').filter(Boolean);
} catch {
  console.warn('warning: git not available — copying public/release wholesale; the bundle may contain untracked files.');
}
if (trackedSamples === null) {
  copy('public/release', 'samples');
} else {
  if (trackedSamples.length === 0) {
    console.error('error: git tracks no files under public/release; nothing to package as samples.');
    process.exit(1);
  }
  for (const file of trackedSamples) {
    if (!existsSync(file)) {
      console.error(`error: ${file} is tracked but missing from the working tree.`);
      process.exit(1);
    }
    const target = join('samples', relative('public/release', file));
    mkdirSync(dirname(join(outRoot, target)), { recursive: true });
    copy(file, target);
  }
  // readdirSync returns platform separators; git lists POSIX paths, so both
  // sides are normalised before they are compared.
  const onDisk = readdirSync('public/release', { recursive: true })
    .map((name) => `public/release/${String(name).split(sep).join('/')}`)
    .filter((name) => statSync(name).isFile());
  const skipped = onDisk.filter((name) => !trackedSamples.includes(name));
  if (skipped.length > 0) {
    console.log(`note: ${skipped.length} untracked file(s) in public/release were left out of samples:`);
    for (const name of skipped) console.log(`  - ${name}`);
  }
}
mkdirSync(join(outRoot, 'docs'), { recursive: true });
for (const file of ['doc/report.md', 'doc/test-manifest.json', 'doc/accessibility.md', 'doc/performance.md']) {
  if (existsSync(file)) copy(file, join('docs', file.split('/').pop()));
}
// Documents that SUBMISSION.md and the report point at, so the archive is
// self-contained for a marker who only has the ZIP.
for (const file of [
  'doc/isa.md',
  'doc/contracts.md',
  'doc/decisions.md',
  'doc/implementation-checklist.md',
  'doc/requirements-traceability.md',
  'doc/open-items.md',
  'doc/lecturer-confirmation-request.md',
  'doc/instructor-rulings.md',
  'doc/teacher-questions.md',
]) {
  if (existsSync(file)) copy(file, join('docs', file.split('/').pop()));
}
for (const file of [
  'g13-demo-rehearsal.json',
  'g13-presentation-rehearsal.json',
  'g13-presentation-rehearsal.md',
  'd14-failure-log.md',
  'README.md',
]) {
  if (existsSync(join('doc/evidence', file))) copy(join('doc/evidence', file), join('docs', 'evidence', file));
}
if (!minimal) {
  for (const png of readdirSync('doc/evidence').filter((name) => name.endsWith('.png'))) {
    copy(join('doc/evidence', png), join('docs', 'evidence', png));
  }
  if (existsSync('doc/evidence/rehearsal')) copy('doc/evidence/rehearsal', join('docs', 'evidence', 'rehearsal'));
  if (existsSync('doc/report.pdf')) copy('doc/report.pdf', join('docs', 'report.pdf'));
}

const manifest = JSON.parse(readFileSync('doc/test-manifest.json', 'utf8'));
const minimalNote =
  '\n**Minimal variant:** screenshots and the PDF were omitted to reduce size; regenerate the full bundle with `npm run release:bundle`.';
writeFileSync(
  join(outRoot, 'README.md'),
  `# PixelCraft Compiler Studio ${version} — offline release bundle

Packaged on ${new Date().toISOString().slice(0, 10)} from commit ${manifest.commit}.
${minimal ? minimalNote : ''}
Recorded suite: ${manifest.unitTests} unit/differential tests in ${manifest.unitFiles} files,
${manifest.e2eTests} browser tests (see \`docs/test-manifest.json\`).

## Contents

| Path | What it is |
|---|---|
| \`studio/\` | Production static build of the Studio |
| \`samples/\` | D1 and D5 \`.pxl\` sources with their real \`.pasm\`, \`.js\` and standalone \`.html\` output |
| \`docs/report.md\` | Release report, including the limitations section |
| \`docs/performance.md\` | Measured stage timings |
| \`docs/accessibility.md\` | Accessibility notes and what is still unaudited |
| \`docs/evidence/\` | Screenshots and the demo-rehearsal log captured from the app |
| \`SHA256SUMS.txt\` | Hash per file, for verifying a copied bundle |

## Running it offline

The Studio is a static bundle: serve the folder, do not double-click \`index.html\`.

\`\`\`bash
npx serve studio        # or: python -m http.server 8080 --directory studio
\`\`\`

Then open the printed address in Chrome. No network access is required.

The standalone pages under \`samples/\` are single self-contained files and can be
opened directly from disk in Chrome (\`d5-animation.html\`, then press Run).

## What this bundle does not claim

PCASM is a virtual register ISA and remains pending teacher approval (Q1). The
“LLR” naming question (Q2) and the course materials (Q3) are still open. The
presentation-machine rehearsal and the full screen-reader audit have not been
recorded. See \`docs/report.md\` §11–§12.
`,
);

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else files.push(full);
  }
};
walk(outRoot);
files.sort();
const sums = files
  .map((file) => {
    const hash = createHash('sha256').update(readFileSync(file)).digest('hex');
    return `${hash}  ${relative(outRoot, file).split('\\').join('/')}`;
  })
  .join('\n');
writeFileSync(join(outRoot, 'SHA256SUMS.txt'), `${sums}\n`);

const bytes = files.reduce((total, file) => total + statSync(file).size, 0);
console.log(`wrote ${outRoot}`);
console.log(`${files.length} files, ${(bytes / 1024).toFixed(0)} kB, ${(bytes / 1024 ** 2).toFixed(2)} MiB`);
