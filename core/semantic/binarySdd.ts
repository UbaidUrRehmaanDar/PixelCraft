export interface BinarySddStep {
  index: number;
  bit: string;
  previous: string;
  value: string;
  production: string;
  derivation: string;
}

export interface BinarySddResult {
  status: 'ok' | 'error';
  input: string;
  decimal: string;
  steps: BinarySddStep[];
  error?: string;
  note: string;
}

const MAX_BITS = 512;

/**
 * Executable SDD for the classic left-recursive binary grammar:
 *   B -> B bit | bit
 *   bit -> '0' | '1'
 * Each production application synthesizes B.val = 2 * B_left.val + bit.val.
 */
export function evaluateBinarySdd(input: string): BinarySddResult {
  const text = input.trim();
  if (text.length === 0) {
    return {
      status: 'error',
      input: text,
      decimal: '',
      steps: [],
      error: 'Enter at least one bit.',
      note: 'Left-recursive SDD over B -> B bit | bit.',
    };
  }
  if (!/^[01]+$/.test(text)) {
    return {
      status: 'error',
      input: text,
      decimal: '',
      steps: [],
      error: 'Only the characters 0 and 1 are accepted.',
      note: 'Left-recursive SDD over B -> B bit | bit.',
    };
  }
  if (text.length > MAX_BITS) {
    return {
      status: 'error',
      input: text,
      decimal: '',
      steps: [],
      error: `Input is longer than the ${MAX_BITS}-bit teaching limit.`,
      note: 'The limit keeps the demonstration bounded; it is not a language limit.',
    };
  }

  let value = BigInt(0);
  const steps: BinarySddStep[] = [];
  for (let index = 0; index < text.length; index += 1) {
    const previous = value;
    const bit = BigInt(text[index]);
    value = value * BigInt(2) + bit;
    steps.push({
      index: index + 1,
      bit: text[index],
      previous: previous.toString(),
      value: value.toString(),
      production: index === 0 ? 'B -> bit' : 'B -> B bit',
      derivation: text.slice(0, index + 1),
    });
  }

  return {
    status: 'ok',
    input: text,
    decimal: value.toString(),
    steps,
    note: 'Left-recursive SDD over B -> B bit | bit; values are exact BigInt decimals.',
  };
}
