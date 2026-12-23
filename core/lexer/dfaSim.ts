import {
  DFA_STATES,
  DFA_TRANSITIONS,
  classifyChar,
  type DfaStateDef,
  type DfaTransitionDef,
} from './dfa.ts';

export interface DfaSimStep {
  /** Zero-based index of the consumed character. */
  index: number;
  char: string;
  charClass: string;
  from: string;
  to: string;
  label: string;
  action: DfaTransitionDef['action'];
  /** Index of the transition inside the transition table. */
  transitionIndex: number;
}

export interface DfaSimFailure {
  index: number;
  char: string;
  charClass: string;
  state: string;
}

export interface DfaSimResult {
  input: string;
  steps: DfaSimStep[];
  /** States visited, starting with the initial state. */
  visited: string[];
  finalState: string;
  accepted: boolean;
  outcome: 'accepted' | 'rejected' | 'missing-transition';
  reason: string;
  failure: DfaSimFailure | null;
}

const ACCEPT_ACTIONS: ReadonlySet<DfaTransitionDef['action']> = new Set([
  'accept',
  'skip',
  'keyword',
]);

function selectTransition(
  transitions: readonly DfaTransitionDef[],
  from: string,
  char: string,
): { transition: DfaTransitionDef; index: number } | null {
  const charClass = classifyChar(char);
  let classMatch: { transition: DfaTransitionDef; index: number } | null = null;
  let anyMatch: { transition: DfaTransitionDef; index: number } | null = null;
  for (let index = 0; index < transitions.length; index += 1) {
    const transition = transitions[index];
    if (transition.from !== from) continue;
    if (char !== '' && transition.exact && transition.on === char) {
      return { transition, index };
    }
    if (!transition.exact && transition.on === charClass && classMatch === null) {
      classMatch = { transition, index };
    }
    if (transition.on === 'any' && anyMatch === null) {
      anyMatch = { transition, index };
    }
  }
  return classMatch ?? anyMatch;
}

/**
 * Runs the master lexical DFA over real character classes. Exact-character
 * transitions win over character-class transitions, which win over `any`,
 * matching the scanner's transition registry.
 */
export function simulateDfa(
  input: string,
  states: readonly DfaStateDef[] = DFA_STATES,
  transitions: readonly DfaTransitionDef[] = DFA_TRANSITIONS,
): DfaSimResult {
  const startState = states[0]?.id ?? 'S';
  const acceptingStates = new Set(states.filter((state) => state.accepting).map((state) => state.id));
  const visited: string[] = [startState];
  const steps: DfaSimStep[] = [];
  let current = startState;

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const charClass = classifyChar(char);
    const match = selectTransition(transitions, current, char);
    if (!match) {
      return {
        input,
        steps,
        visited,
        finalState: current,
        accepted: false,
        outcome: 'missing-transition',
        reason: `No transition from state ${current} on character ${JSON.stringify(char)} (class ${charClass}).`,
        failure: { index, char, charClass, state: current },
      };
    }
    const { transition, index: transitionIndex } = match;
    steps.push({
      index,
      char,
      charClass,
      from: current,
      to: transition.to,
      label: transition.label,
      action: transition.action,
      transitionIndex,
    });
    current = transition.to;
    visited.push(current);
    if (transition.action === 'error') {
      return {
        input,
        steps,
        visited,
        finalState: current,
        accepted: false,
        outcome: 'rejected',
        reason: `Transition ${transition.from} → ${transition.to} on ${JSON.stringify(char)} reports a malformed token.`,
        failure: { index, char, charClass, state: transition.to },
      };
    }
  }

  const last = steps[steps.length - 1] ?? null;
  if (steps.length === 0) {
    return {
      input,
      steps,
      visited,
      finalState: current,
      accepted: false,
      outcome: 'rejected',
      reason: 'Empty input consumes no token.',
      failure: null,
    };
  }
  const acceptedByState = acceptingStates.has(current);
  const acceptedByAction = last !== null && ACCEPT_ACTIONS.has(last.action);
  const accepted = acceptedByState || acceptedByAction;
  return {
    input,
    steps,
    visited,
    finalState: current,
    accepted,
    outcome: accepted ? 'accepted' : 'rejected',
    reason: acceptedByState
      ? `Ended in accepting state ${current}.`
      : acceptedByAction
        ? `Last transition reported ${last?.action} and returned to ${current}.`
        : `Ended in non-accepting state ${current} with action ${last?.action ?? 'none'}.`,
    failure: null,
  };
}
