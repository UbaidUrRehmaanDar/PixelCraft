import { useEffect, useState } from 'react';
import { NAV_GROUPS } from '../navigation.ts';
import type { ViewId } from '../navigation.ts';

export interface SidebarProps {
  activeView: ViewId;
  onSelect: (view: ViewId) => void;
}

export function Sidebar({ activeView, onSelect }: SidebarProps) {
  const activeGroup = NAV_GROUPS.find((group) =>
    group.items.some((item) => item.id === activeView),
  );
  const [open, setOpen] = useState<Set<string>>(
    () => new Set([activeGroup?.id ?? 'home']),
  );

  useEffect(() => {
    if (activeGroup) {
      setOpen((current) => new Set(current).add(activeGroup.id));
    }
  }, [activeGroup]);

  const toggle = (groupId: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  return (
    <nav className="sidebar" aria-label="Compiler phases">
      <div className="sidebar-brand">
        <span className="brand-mark" aria-hidden="true">
          PC
        </span>
        <div>
          <strong>PixelCraft</strong>
          <small>Compiler Studio</small>
        </div>
      </div>
      {NAV_GROUPS.map((group) => {
        const isOpen = open.has(group.id);
        const hasActive = group.items.some((item) => item.id === activeView);
        return (
          <section className="nav-group" key={group.id}>
            <button
              type="button"
              className={hasActive ? 'nav-group-title active' : 'nav-group-title'}
              aria-expanded={isOpen}
              onClick={() => toggle(group.id)}
            >
              <span className={isOpen ? 'chevron open' : 'chevron'} aria-hidden="true">
                ▸
              </span>
              {group.label}
            </button>
            {isOpen ? (
              <ul className="nav-items">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={item.id === activeView ? 'nav-item active' : 'nav-item'}
                      aria-current={item.id === activeView ? 'page' : undefined}
                      onClick={() => onSelect(item.id)}
                    >
                      {item.label}
                      <span className="status-dot not-run" title="Not run yet" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        );
      })}
      <p className="sidebar-note">
        Status dots are real: nothing is marked green until a phase runs and passes.
      </p>
    </nav>
  );
}
