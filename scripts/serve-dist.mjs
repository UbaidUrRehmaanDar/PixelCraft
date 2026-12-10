#!/usr/bin/env node
/**
 * Zero-dependency static server for the built Studio.
 *
 * The presentation machine may not have Node/npm at all, in which case use
 * `python -m http.server 8080 --directory release/pixelcraft-studio-<ver>/studio`
 * or open one of the standalone `samples/*.html` files directly in Chrome.
 * When Node is available, this script avoids `npx` downloads entirely.
 *
 * Usage:
 *   node scripts/serve-dist.mjs [--dir DIR] [--port PORT]
 *
 * Reused by `scripts/run-dist.mjs` (the run.bat / run.sh launchers), which
 * imports `createStaticServer` and adds a free-port fallback and browser open.
 */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TYPES = new Map(
  Object.entries({
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.map': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.ico': 'image/x-icon',
    '.woff2': 'font/woff2',
    '.md': 'text/markdown; charset=utf-8',
    '.pasm': 'text/plain; charset=utf-8',
    '.pxl': 'text/plain; charset=utf-8',
  }),
);

/**
 * Build the HTTP server for one directory. No network access, no logging.
 * @param {string} dir directory that contains index.html
 */
export function createStaticServer(dir) {
  const root = resolve(dir);
  return createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const requested = decodeURIComponent(url.pathname);
    const safe = normalize(requested).replace(/^([/\\])+/, '');
    const full = join(root, safe);
    // Refuse to escape the served directory.
    if (resolve(full) !== root && !resolve(full).startsWith(root + sep)) {
      response.writeHead(403).end('forbidden');
      return;
    }
    const candidate = existsSync(full) && statSync(full).isDirectory() ? join(full, 'index.html') : full;
    const file = existsSync(candidate) ? candidate : join(root, 'index.html');
    response.writeHead(200, {
      'content-type': TYPES.get(extname(file).toLowerCase()) ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    createReadStream(file).pipe(response);
  });
}

const argument = (flag, fallback) => {
  const index = process.argv.indexOf(flag);
  return index === -1 ? fallback : process.argv[index + 1];
};

// Only run the CLI when executed directly; `run-dist.mjs` imports the factory.
const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const dir = resolve(argument('--dir', 'dist'));
  const port = Number(argument('--port', process.env.PORT ?? 8080));

  if (!existsSync(join(dir, 'index.html'))) {
    console.error(`error: ${join(dir, 'index.html')} does not exist. Run 'npm run build' or 'npm run release:bundle' first.`);
    process.exit(1);
  }

  const server = createStaticServer(dir);

  server.listen(port, () => {
    console.log(`serving ${dir} at http://localhost:${port}/ (Ctrl+C to stop)`);
    console.log('offline: this server never reaches the network on its own.');
  });
}
