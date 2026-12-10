import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { NAV_GROUPS } from '../navigation.ts';
import type { NavGroup, ViewId } from '../navigation.ts';
import {
  BookIcon,
  ChevronIcon,
  ClipboardCheckIcon,
  CpuIcon,
  FlaskIcon,
  HomeIcon,
  ListIcon,
  MonitorPlayIcon,
  ScanIcon,
  SearchIcon,
  ShapeIcon,
  SlidersIcon,
  TreeIcon,
} from './icons.tsx';
import { EASE } from './motion.ts';

export type PhaseStatus = 'not-run' | 'ok' | 'error';

export interface SidebarProps {
  activeView: ViewId;
  onSelect: (view: ViewId) => void;
  /** Real per-destination phase result; absent means "not run yet". */
  statusByView?: Partial<Record<ViewId, PhaseStatus>>;
}

const GROUP_ICONS: Record<string, ReactNode> = {
  home: <HomeIcon />,
  reference: <BookIcon />,
  lexical: <ScanIcon />,
  syntax: <TreeIcon />,
  semantic: <ShapeIcon />,
  icg: <ListIcon />,
  optimize: <SlidersIcon />,
  target: <CpuIcon />,
  execution: <MonitorPlayIcon />,
  'grammar-lab': <FlaskIcon />,
  evaluate: <ClipboardCheckIcon />,
};

function StatusDot({ status }: { status: PhaseStatus }) {
  const label = status === 'ok' ? 'passed' : status === 'error' ? 'failed' : 'not run yet';
  return <span className={`status-dot ${status}`} title={label} aria-hidden="true" />;
}

function groupSummary(group: NavGroup, statusByView?: SidebarProps['statusByView']): PhaseStatus | null {
  if (!statusByView) return null;
  let seen = false;
  let failed = false;
  let passed = 0;
  for (const item of group.items) {
    const status = statusByView[item.id];
    if (!status) continue;
    seen = true;
    if (status === 'error') failed = true;
    if (status === 'ok') passed += 1;
  }
  if (!seen) return null;
  if (failed) return 'error';
  if (passed === group.items.length) return 'ok';
  return 'not-run';
}

export function Sidebar({ activeView, onSelect, statusByView }: SidebarProps) {
  const activeGroup = NAV_GROUPS.find((group) =>
    group.items.some((item) => item.id === activeView),
  );
  const [open, setOpen] = useState<string | null>(activeGroup?.id ?? 'home');
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (activeGroup) setOpen(activeGroup.id);
  }, [activeGroup]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      event.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const needle = query.trim().toLowerCase();
  const groups = useMemo(() => {
    if (!needle) return NAV_GROUPS.map((group) => ({ group, items: group.items }));
    return NAV_GROUPS.map((group) => ({
      group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(needle) ||
          group.label.toLowerCase().includes(needle),
      ),
    })).filter((entry) => entry.items.length > 0);
  }, [needle]);

  const matchCount = groups.reduce((total, entry) => total + entry.items.length, 0);

  const toggle = (groupId: string) => {
    setOpen((current) => (current === groupId ? null : groupId));
  };

  const statusOf = (view: ViewId): PhaseStatus => statusByView?.[view] ?? 'not-run';
  const anyStatus = Boolean(statusByView && Object.keys(statusByView).length > 0);

  return (
    <nav className="sidebar" aria-label="Compiler phases">
      <div className="sidebar-head">
        <span className="sidebar-title">Compiler</span>
        <span className="sidebar-progress">
          {anyStatus ? 'live status' : 'not run'}
        </span>
      </div>

      <div className="sidebar-search">
        <SearchIcon aria-hidden="true" />
        <input
          ref={searchRef}
          type="search"
          value={query}
          placeholder="Filter"
          aria-label="Filter destinations"
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setQuery('');
              searchRef.current?.blur();
            }
          }}
        />
        {needle ? (
          <span className="sidebar-search-count">{matchCount}</span>
        ) : (
          <kbd aria-hidden="true">/</kbd>
        )}
      </div>

      <div className="sidebar-scroll">
        {groups.length === 0 ? (
          <p className="sidebar-empty">Nothing matches “{query.trim()}”.</p>
        ) : null}

        {groups.map(({ group, items }) => {
          const isOpen = needle ? true : open === group.id;
          const hasActive = group.items.some((item) => item.id === activeView);
          const summary = groupSummary(group, statusByView);
          return (
            <section className="nav-group" key={group.id}>
              <button
                type="button"
                className={hasActive ? 'nav-group-title active' : 'nav-group-title'}
                aria-expanded={isOpen}
                onClick={() => toggle(group.id)}
              >
                <span className="nav-icon" aria-hidden="true">
                  {GROUP_ICONS[group.id] ?? <ListIcon />}
                </span>
                <span className="nav-group-label">{group.label}</span>
                {summary ? <StatusDot status={summary} /> : <span />}
                <span className="nav-count" aria-hidden="true">
                  {needle ? items.length : group.items.length}
                </span>
                <span className={isOpen ? 'chevron open' : 'chevron'} aria-hidden="true">
                  <ChevronIcon />
                </span>
              </button>
              {isOpen ? (
                <motion.ul
                  className="nav-items"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                >
                  {items.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={item.id === activeView ? 'nav-item active' : 'nav-item'}
                        aria-current={item.id === activeView ? 'page' : undefined}
                        onClick={() => onSelect(item.id)}
                      >
                        {item.id === activeView ? (
                          <motion.span
                            layoutId="nav-active"
                            className="nav-active-bar"
                            transition={{ duration: 0.3, ease: EASE }}
                          />
                        ) : null}
                        <span className="nav-label">{item.label}</span>
                        {statusByView?.[item.id] ? (
                          <StatusDot status={statusOf(item.id)} />
                        ) : (
                          <span />
                        )}
                      </button>
                    </li>
                  ))}
                </motion.ul>
              ) : null}
            </section>
          );
        })}
      </div>

      <p className="sidebar-note">
        <span className="sidebar-note-dot" aria-hidden="true" />
        Ctrl K jumps anywhere
      </p>
    </nav>
  );
}
