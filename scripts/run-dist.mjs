#!/usr/bin/env node
/**
 * Open the last build in the browser.
 *
 * Serves an existing build directory (`dist/` by default) with the zero-dependency
 * server from `serve-dist.mjs`, falls forward to the next free port when 8080 is
 * taken, and opens the default browser. Nothing is compiled here — a missing or
 * stale build is reported, never rebuilt silently, so `compile.bat` stays the one
 * place that runs the compiler.
 *
 * Usage:
 *   node scripts/run-dist.mjs [--dir DIR] [--port PORT] [--no-open]
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createStaticServer } from './serve-dist.mjs';

const argument = (flag, fallback) => {
  const index = process.argv.indexOf(flag);
  return index === -1 ? fallback : process.argv[index + 1];
};

const dir = resolve(argument('--dir', 'dist'));
const wantedPort = Number(argument('--port', process.env.PORT ?? 8080));
const shouldOpen = !process.argv.includes('--no-open');
const SOURCE_DIRS = ['core', 'ui', 'cli', 'index.html'];

/** Newest modification time under a file or directory, 0 when absent. */
function newestMtime(target) {
  if (!existsSync(target)) return 0;
  const stats = statSync(target);
  if (!stats.isDirectory()) return stats.mtimeMs;
  let newest = stats.mtimeMs;
  for (const entry of readdirSync(target, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    newest = Math.max(newest, newestMtime(join(target, entry.name)));
  }
  return newest;
}

if (!existsSync(join(dir, 'index.html'))) {
  console.error(`error: no build at ${join(dir, 'index.html')}`);
  console.error("       run 'npm run build' (or double-click compile.bat), then open this again.");
  process.exit(1);
}

const builtAt = statSync(join(dir, 'index.html')).mtime;
const newestSource = Math.max(...SOURCE_DIRS.map((name) => newestMtime(resolve(name))));
const stale = newestSource > builtAt.getTime();

const server = createStaticServer(dir);

/** Listen on wantedPort, then the next 9 ports, then any free port. */
async function listen() {
  const candidates = [...Array.from({ length: 10 }, (_, i) => wantedPort + i), 0];
  for (const port of candidates) {
    try {
      await new Promise((ok, fail) => {
        const onError = (error) => {
          server.removeListener('listening', onListening);
          fail(error);
        };
        const onListening = () => {
          server.removeListener('error', onError);
          ok();
        };
        server.once('error', onError);
        server.once('listening', onListening);
        server.listen(port);
      });
      return server.address().port;
    } catch (error) {
      if (error.code !== 'EADDRINUSE' && error.code !== 'EACCES') throw error;
    }
  }
  throw new Error(`no free port between ${wantedPort} and ${wantedPort + 9}`);
}

function openBrowser(url) {
  const [command, args] =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(command, args, { detached: true, stdio: 'ignore' });
    child.on('error', () => console.log(`(could not open a browser — open ${url} yourself)`));
    child.unref();
  } catch {
    console.log(`(could not open a browser — open ${url} yourself)`);
  }
}

const port = await listen();
const url = `http://localhost:${port}/`;

console.log('PixelCraft Compiler Studio — serving the last build');
console.log(`  folder : ${dir}`);
console.log(`  built  : ${builtAt.toLocaleString()}${stale ? '  (stale)' : ''}`);
if (stale) {
  console.log('  note   : sources are newer than this build — run compile.bat to rebuild.');
}
console.log(`  url    : ${url}`);
console.log('  stop   : Ctrl+C');
console.log('  offline: this server never reaches the network on its own.');
console.log('');

if (shouldOpen) openBrowser(url);

const shutdown = () => {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
