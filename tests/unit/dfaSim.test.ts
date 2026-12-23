import { describe, expect, it } from 'vitest';
import { DFA_STATES, DFA_TRANSITIONS } from '../../core/lexer/dfa.ts';
import { simulateDfa } from '../../core/lexer/dfaSim.ts';
import { layeredLayout } from '../../ui/diagrams/elkLayout.ts';

describe('master DFA simulation', () => {
  it('accepts identifiers, numbers, strings and two-character operators', () => {
    expect(simulateDfa('abc').outcome).toBe('accepted');
    expect(simulateDfa('42').outcome).toBe('accepted');
    expect(simulateDfa('3.14').outcome).toBe('accepted');
    expect(simulateDfa('"hi"').outcome).toBe('accepted');
    expect(simulateDfa('==').outcome).toBe('accepted');
  });

  it('rejects incomplete operators, malformed numbers and unterminated strings', () => {
    expect(simulateDfa('=').outcome).toBe('rejected');
    expect(simulateDfa('123abc').outcome).toBe('rejected');
    expect(simulateDfa('"abc').outcome).toBe('rejected');
    expect(simulateDfa('').outcome).toBe('rejected');
  });

  it('records real transitions and the visited state sequence', () => {
    const result = simulateDfa('ab');
    expect(result.steps).toHaveLength(2);
    expect(result.visited).toEqual(['S', 'ID', 'ID']);
    expect(result.steps[0].from).toBe('S');
    expect(result.steps[0].to).toBe('ID');
    expect(result.steps[1].transitionIndex).toBe(
      DFA_TRANSITIONS.findIndex(
        (transition) => transition.from === 'ID' && transition.to === 'ID' && transition.on === 'letter',
      ),
    );
    expect(DFA_STATES.find((state) => state.id === 'ID')?.accepting).toBe(true);
  });

  it('reports the missing transition position instead of inventing a state', () => {
    const result = simulateDfa('\\');
    expect(result.outcome).toBe('missing-transition');
    expect(result.failure).toMatchObject({ index: 0, state: 'S' });
    expect(result.steps).toHaveLength(0);
  });

  it('rejects a character that hits an error transition', () => {
    const result = simulateDfa('@');
    expect(result.outcome).toBe('rejected');
    expect(result.failure).toMatchObject({ index: 0, char: '@', state: 'S' });
  });
});

describe('deterministic layered fallback layout', () => {
  it('positions every DFA state and is stable across calls', () => {
    const nodes = DFA_STATES.map((state) => ({ id: state.id, width: 84, height: 84 }));
    const edges = DFA_TRANSITIONS.map((transition) => ({ from: transition.from, to: transition.to }));
    const first = layeredLayout(nodes, edges, 'RIGHT');
    const second = layeredLayout(nodes, edges, 'RIGHT');
    expect(first.size).toBe(DFA_STATES.length);
    expect([...first.entries()]).toEqual([...second.entries()]);
    expect(first.get('S')?.x).toBe(0);
    expect((first.get('ID')?.x ?? 0)).toBeGreaterThan(0);
  });
});
