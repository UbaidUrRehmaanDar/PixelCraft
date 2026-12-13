import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
  PanelIcon,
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

const RAIL_KEY = 'pixelcraft.sidebar.rail';
const OPEN_KEY = 'pixelcraft.sidebar.open';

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

function readRail(): boolean {
  try {
    return window.localStorage.getItem(RAIL_KEY) === '1';
  } catch {
    return false;
  }
}

function readOpenGroups(fallbackId: string): string[] {
  try {
    const raw = window.localStorage.getItem(OPEN_KEY);
    if (raw !== null) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string');
      }
    }
  } catch {
    /* Unreadable storage is not fatal — fall back to the active group. */
  }
  return [fallbackId];
}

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

function groupTally(group: NavGroup, statusByView?: SidebarProps['statusByView']) {
  let passed = 0;
  let failed = 0;
  for (const item of group.items) {
    const status = statusByView?.[item.id];
    if (status === 'ok') passed += 1;
    if (status === 'error') failed += 1;
  }
  return { passed, failed };
}

/** Marks the part of a label the filter matched, so the hit is obvious. */
function highlight(label: string, needle: string): ReactNode {
  if (!needle) return label;
  const at = label.toLowerCase().indexOf(needle);
  if (at === -1) return label;
  return (
    <>
      {label.slice(0, at)}
      <mark className="nav-mark">{label.slice(at, at + needle.length)}</mark>
      {label.slice(at + needle.length)}
    </>
  );
}

export function Sidebar({ activeView, onSelect, statusByView }: SidebarProps) {
  const activeGroup = NAV_GROUPS.find((group) =>
    group.items.some((item) => item.id === activeView),
  );
  const [openIds, setOpenIds] = useState<string[]>(() =>
    readOpenGroups(activeGroup?.id ?? 'home'),
  );
  const [rail, setRail] = useState<boolean>(readRail);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);

  // Navigating into a group opens it without closing the ones already open.
  useEffect(() => {
    if (!activeGroup) return;
    setOpenIds((current) =>
      current.includes(activeGroup.id) ? current : [...current, activeGroup.id],
    );
  }, [activeGroup]);

  useEffect(() => {
    try {
      window.localStorage.setItem(OPEN_KEY, JSON.stringify(openIds));
    } catch {
      /* Storage can be disabled; the rail still works for this session. */
    }
  }, [openIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(RAIL_KEY, rail ? '1' : '0');
    } catch {
      /* Storage can be disabled; the rail still works for this session. */
    }
  }, [rail]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        setRail((current) => !current);
        return;
      }

      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (typing) return;
      event.preventDefault();
      setRail(false);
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

  /**
   * Opens a group. Deliberately idempotent: clicking an already-open group
   * leaves it open, so the title never hides the items you just aimed at.
   * Collapsing lives on the chevron button beside it.
   */
  const openGroup = (groupId: string) => {
    setOpenIds((current) => (current.includes(groupId) ? current : [...current, groupId]));
  };

  const collapseGroup = (groupId: string) => {
    setOpenIds((current) => current.filter((id) => id !== groupId));
  };

  const allOpen = NAV_GROUPS.every((group) => openIds.includes(group.id));
  const toggleAll = () => {
    setOpenIds(allOpen ? [] : NAV_GROUPS.map((group) => group.id));
  };

  const openFromRail = (groupId: string) => {
    setRail(false);
    setOpenIds((current) => (current.includes(groupId) ? current : [...current, groupId]));
  };

  const statusOf = (view: ViewId): PhaseStatus => statusByView?.[view] ?? 'not-run';

  const totalDestinations = NAV_GROUPS.reduce((total, group) => total + group.items.length, 0);
  const tally = NAV_GROUPS.reduce(
    (acc, group) => {
      const next = groupTally(group, statusByView);
      return { passed: acc.passed + next.passed, failed: acc.failed + next.failed };
    },
    { passed: 0, failed: 0 },
  );
  const touched = tally.passed + tally.failed;
  const meterPercent = totalDestinations === 0 ? 0 : (touched / totalDestinations) * 100;

  return (
    <nav className={rail ? 'sidebar rail' : 'sidebar'} aria-label="Compiler phases">
      <header className="sidebar-head">
        {rail ? (
          <button
            type="button"
            className="sidebar-toggle"
            onClick={() => setRail(false)}
            aria-label="Expand sidebar"
            aria-expanded={false}
            title="Expand sidebar (Ctrl B)"
          >
            <PanelIcon />
          </button>
        ) : (
          <>
            <div className="sidebar-head-main">
              <span className="sidebar-title">Compiler</span>
              <span className="sidebar-progress">
                {touched > 0 ? `${tally.passed}/${totalDestinations} passed` : 'not run'}
              </span>
            </div>
            <div className="sidebar-actions">
              <button
                type="button"
                className="sidebar-toggle"
                onClick={toggleAll}
                aria-label={allOpen ? 'Collapse all groups' : 'Expand all groups'}
                title={allOpen ? 'Collapse all groups' : 'Expand all groups'}
              >
                <span className={allOpen ? 'chevron open' : 'chevron'} aria-hidden="true">
                  <ChevronIcon />
                </span>
              </button>
              <button
                type="button"
                className="sidebar-toggle"
                onClick={() => setRail(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar (Ctrl B)"
              >
                <PanelIcon />
              </button>
            </div>
          </>
        )}
      </header>

      {rail ? null : (
        <div
          className="sidebar-meter"
          role="img"
          aria-label={`${tally.passed} of ${totalDestinations} destinations passed`}
        >
          <span
            className="sidebar-meter-fill"
            style={{ width: `${meterPercent}%` }}
            data-failed={tally.failed > 0 ? 'true' : undefined}
          />
        </div>
      )}

      {rail ? null : (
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
            <button
              type="button"
              className="sidebar-clear"
              aria-label="Clear filter"
              onClick={() => {
                setQuery('');
                searchRef.current?.focus();
              }}
            >
              {matchCount}
            </button>
          ) : (
            <kbd aria-hidden="true">/</kbd>
          )}
        </div>
      )}

      <div className="sidebar-scroll">
        {rail ? (
          <ul className="rail-list">
            {NAV_GROUPS.map((group) => {
              const hasActive = group.items.some((item) => item.id === activeView);
              const summary = groupSummary(group, statusByView);
              return (
                <li key={group.id}>
                  <button
                    type="button"
                    className={hasActive ? 'rail-item active' : 'rail-item'}
                    aria-label={`Open ${group.label}`}
                    title={group.label}
                    onClick={() => openFromRail(group.id)}
                  >
                    <span className="nav-icon" aria-hidden="true">
                      {GROUP_ICONS[group.id] ?? <ListIcon />}
                    </span>
                    {summary ? <StatusDot status={summary} /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : null}

        {!rail && groups.length === 0 ? (
          <p className="sidebar-empty">Nothing matches “{query.trim()}”.</p>
        ) : null}

        {rail
          ? null
          : groups.map(({ group, items }) => {
              const isOpen = needle ? true : openIds.includes(group.id);
              const hasActive = group.items.some((item) => item.id === activeView);
              const summary = groupSummary(group, statusByView);
              const groupCount = groupTally(group, statusByView);
              const offset = group.items.indexOf(items[0]);
              return (
                <section className="nav-group" key={group.id}>
                  <div className="nav-group-head">
                    <button
                      type="button"
                      className={hasActive ? 'nav-group-title active' : 'nav-group-title'}
                      aria-expanded={isOpen}
                      onClick={() => openGroup(group.id)}
                    >
                      <span className="nav-icon" aria-hidden="true">
                        {GROUP_ICONS[group.id] ?? <ListIcon />}
                      </span>
                      <span className="nav-group-label">{highlight(group.label, needle)}</span>
                      {summary ? <StatusDot status={summary} /> : <span />}
                      <span
                        className="nav-count"
                        aria-hidden="true"
                        title={
                          groupCount.passed > 0
                            ? `${groupCount.passed} passed`
                            : `${group.items.length} destinations`
                        }
                      >
                        {groupCount.passed > 0 ? `${groupCount.passed}/${group.items.length}` : items.length}
                      </span>
                    </button>
                    {/* Name stays generic: putting the group label here would
                        shadow real form labels such as "Lab" in label queries. */}
                    <button
                      type="button"
                      className="nav-group-toggle"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? 'Collapse group' : 'Expand group'}
                      title={isOpen ? 'Collapse group' : 'Expand group'}
                      onClick={() => (isOpen ? collapseGroup(group.id) : openGroup(group.id))}
                    >
                      <span className={isOpen ? 'chevron open' : 'chevron'} aria-hidden="true">
                        <ChevronIcon />
                      </span>
                    </button>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.ul
                        className="nav-items"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.26, ease: EASE }}
                      >
                        {items.map((item, index) => (
                          <li key={item.id}>
                            <button
                              type="button"
                              className={item.id === activeView ? 'nav-item active' : 'nav-item'}
                              aria-current={item.id === activeView ? 'page' : undefined}
                              title={item.label}
                              onClick={() => onSelect(item.id)}
                            >
                              {item.id === activeView ? (
                                <motion.span
                                  layoutId="sidebar-active"
                                  className="nav-active-bar"
                                  transition={{ duration: 0.28, ease: EASE }}
                                />
                              ) : null}
                              <span className="nav-index" aria-hidden="true">
                                {String(offset + index + 1).padStart(2, '0')}
                              </span>
                              <span className="nav-label">{highlight(item.label, needle)}</span>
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
                  </AnimatePresence>
                </section>
              );
            })}
      </div>

      <p className="sidebar-note">
        <span className="sidebar-note-dot" aria-hidden="true" />
        {rail ? 'Ctrl B' : 'Ctrl K jumps anywhere'}
      </p>
    </nav>
  );
}
