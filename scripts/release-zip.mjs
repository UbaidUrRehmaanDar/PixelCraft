#!/usr/bin/env node
/**
 * Zips a built bundle for the course portal.
 *
 * The archive contains one folder (release/pixelcraft-studio-<version>/), so
 * extracting it never scatters files into the marking directory. Nothing is
 * uploaded: this only creates a local file and reports its size against the
 * limits that were actually stated (25 MB accepted, 6 MB minimal fallback).
 *
 * Usage: node scripts/release-zip.mjs [--minimal]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const minimal = process.argv.includes('--minimal');
const bundleName = readdirSync('release', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name.startsWith('pixelcraft-studio-'))
  .map((entry) => entry.name)
  .sort()
  .at(-1);
if (!bundleName) {
  console.error('error: no bundle found. Run `npm run release:bundle` first.');
  process.exit(1);
}
const bundleDir = join('release', bundleName);
if (!existsSync(join(bundleDir, 'README.md'))) {
  console.error(`error: ${bundleDir} looks incomplete. Re-run \`npm run release:bundle\`.`);
  process.exit(1);
}

const zipPath = join('release', `${bundleName}.zip`);
if (existsSync(zipPath)) execFileSync(process.execPath, ['-e', `require('node:fs').rmSync(${JSON.stringify(zipPath)})`]);

const isWindows = process.platform === 'win32';
if (isWindows) {
  // Compress-Archive is present on Windows PowerShell 5.1 and PowerShell 7.
  const shell = existsSync('C:/Program Files/PowerShell/7/pwsh.exe') ? 'pwsh' : 'powershell';
  execFileSync(
    shell,
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${bundleDir}' -DestinationPath '${zipPath}' -CompressionLevel Optimal -Force`,
    ],
    { stdio: 'inherit' },
  );
} else {
  // `cwd` is release/, so both arguments are relative to it: passing the
  // repo-relative zip path here made zip look for release/release/… and it
  // could not create the archive on Linux (Windows never noticed, it uses
  // Compress-Archive with absolute paths).
  execFileSync('zip', ['-r', '-q', `${bundleName}.zip`, bundleName], { stdio: 'inherit', cwd: 'release' });
}

const size = statSync(zipPath).size;
const mb = size / 1024 ** 2;
console.log(`wrote ${zipPath} (${mb.toFixed(2)} MiB)`);
if (mb > 25) {
  console.error('warning: larger than the 25 MB limit that was stated; rebuild with `--minimal`.');
  process.exitCode = 1;
} else if (!minimal && mb > 6) {
  console.log('note: the minimal bundle (no screenshots/PDF) is the fallback if a smaller limit appears.');
}
