import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SearchIcon, CloseIcon } from './icons.tsx';
import { EASE } from './motion.ts';

export interface CommandAction {
  id: string;
  label: string;
  group: string;
  hint?: string;
  run: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  actions: readonly CommandAction[];
}

/**
 * Keyboard-first launcher for the 70+ destinations and the build actions.
 * It only renders while open, so the rest of the shell keeps a clean tab order.
 */
export function CommandPalette({ open, onClose, actions }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) => {
      const haystack = `${action.group} ${action.label} ${action.hint ?? ''}`.toLowerCase();
      return needle.split(/\s+/).every((part) => haystack.includes(part));
    });
  }, [actions, query]);

  useEffect(() => {
    setActive((current) => Math.min(current, Math.max(0, results.length - 1)));
  }, [results.length]);

  useEffect(() => {
    const node = listRef.current?.querySelectorAll<HTMLButtonElement>('.palette-item')[active];
    node?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const query_text = query.trim();
  const commit = (action: CommandAction | undefined) => {
    if (!action) return;
    onClose();
    action.run();
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="palette-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: EASE }}
          onClick={onClose}
        >
          <motion.div
            className="palette"
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: 0.3, ease: EASE }}
            onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault();
            onClose();
          } else if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((current) => (results.length === 0 ? 0 : (current + 1) % results.length));
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((current) =>
              results.length === 0 ? 0 : (current - 1 + results.length) % results.length,
            );
          } else if (event.key === 'Enter') {
            event.preventDefault();
            commit(results[active]);
          }
        }}
      >
        <div className="palette-search">
          <SearchIcon />
          <input
            ref={inputRef}
            type="text"
            value={query}
            placeholder="Jump to a phase, panel or action…"
            aria-label="Search commands"
            aria-describedby="palette-help"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-autocomplete="list"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
          />
          <button type="button" className="palette-close" onClick={onClose} aria-label="Close command palette">
            <CloseIcon />
          </button>
        </div>
        <p className="palette-count" id="palette-help" aria-live="polite">
          {results.length} {results.length === 1 ? 'match' : 'matches'} · ↑↓ to move · ↵ to open · esc to close
        </p>
        {results.length === 0 ? (
          <p className="palette-empty">Nothing matches “{query_text}”. Try “token”, “liveness” or “export”.</p>
          ) : (
            <ul className="palette-list" id="palette-list" ref={listRef}>
            {results.map((action, index) => (
              <li key={action.id}>
                <button
                  type="button"
                  tabIndex={-1}
                  className={index === active ? 'palette-item active' : 'palette-item'}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => commit(action)}
                >
                  <span className="palette-group">{action.group}</span>
                  <span className="palette-label">{action.label}</span>
                  {action.hint ? <kbd aria-hidden="true">{action.hint}</kbd> : null}
                </button>
              </li>
            ))}
            </ul>
          )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
