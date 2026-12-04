/** Stable, per-compilation identifiers. Names never leak into generated JS. */

export type IdPrefix =
  | 'tok'
  | 'cst'
  | 'ast'
  | 'sym'
  | 'tac'
  | 'lab'
  | 'asm'
  | 'js'
  | 'ev'
  | 'diag'
  | 'run'
  | 'art'
  | 'orig';

export class IdFactory {
  readonly #counters = new Map<IdPrefix, number>();

  next(prefix: IdPrefix): string {
    const n = (this.#counters.get(prefix) ?? 0) + 1;
    this.#counters.set(prefix, n);
    return `${prefix}:${n}`;
  }

  peek(prefix: IdPrefix): number {
    return this.#counters.get(prefix) ?? 0;
  }

  reset(): void {
    this.#counters.clear();
  }
}

export function createRunId(now = Date.now(), random = Math.random): string {
  const stamp = now.toString(36);
  const suffix = Math.trunc(random() * 0xffffff)
    .toString(36)
    .padStart(4, '0');
  return `run-${stamp}-${suffix}`;
}

/** FNV-1a 32-bit, used only for short artifact fingerprints in the UI. */
export function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function sanitizeFileName(name: string): string {
  const base = name.replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return base.length > 0 ? base.slice(0, 120) : 'pixelcraft';
}
