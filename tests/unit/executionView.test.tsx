import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { assemble, emitAssembly, emitJavaScript } from '../../core/target/index.ts';
import { ExecutionView } from '../../ui/views/ExecutionView.tsx';
import type { ExecutionState } from '../../ui/runtime/useExecution.ts';

function artifact() {
  const parsed = parse(lex('print(2+3);'), 'print(2+3);');
  const semantic = analyze(parsed.ast);
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized);
  const assembled = assemble(emitAssembly(optimized.optimized, target).text);
  if (!assembled.program) throw new Error('assembly failed');
  const js = emitJavaScript(assembled.program);
  return { js, mapped: js.debugMap[0] };
}

function state(overrides: Partial<ExecutionState> = {}): ExecutionState {
  return {
    status: 'paused',
    engine: 'PCASM → JS worker',
    runId: 'run-test',
    frame: 4,
    time: 0.066,
    instructions: 12,
    framesPeak: 1,
    globals: [],
    draws: [],
    output: [],
    droppedLines: 0,
    trace: [],
    traceTruncated: false,
    throwEvents: [],
    error: null,
    message: '',
    ...overrides,
  };
}

describe('Execution views', () => {
  it('does not invent execution evidence before a run', () => {
    render(<ExecutionView mode="vm-trace" state={state({ status: 'idle', runId: null })} js={null} stale={false} onBack={() => {}} />);
    expect(screen.getByTestId('execution-not-run')).toBeVisible();
    expect(screen.queryByTestId('execution-trace-table')).not.toBeInTheDocument();
  });

  it('renders real sampled registers and source mapping in the trace', () => {
    const { js, mapped } = artifact();
    render(
      <ExecutionView
        mode="vm-trace"
        js={js}
        stale={false}
        onBack={() => {}}
        state={state({
          trace: [
            {
              frame: 2,
              time: 0.033,
              functionName: mapped?.functionName ?? '__init',
              pc: mapped?.pc ?? 0,
              opcode: mapped?.opcode ?? 'LDI',
              registers: [5, null, null, null, null, null, null, null],
              slots: [],
              handlers: [],
            },
          ],
        })}
      />,
    );
    const row = screen.getByTestId('execution-trace-table').querySelector('tbody tr');
    expect(row?.textContent).toContain('R0=5');
    expect(row?.textContent).toContain(mapped?.functionName ?? '__init');
    expect(row?.textContent).toContain(`asm ${mapped?.assemblyLine}`);
  });

  it('shows an uncaught runtime error with PC and call stack', () => {
    render(
      <ExecutionView
        mode="execution-errors"
        js={artifact().js}
        stale={false}
        onBack={() => {}}
        state={state({
          status: 'error',
          error: {
            code: 'RUN001',
            message: 'Uncaught user throw',
            value: 'boom',
            pc: { functionName: '__init', pc: 0 },
            callStack: [{ functionName: '__init', pc: 0 }],
          },
          throwEvents: [{ type: 'throw', value: 'boom', caught: false, frame: 0 }],
        })}
      />,
    );
    expect(screen.getByTestId('execution-error')).toHaveTextContent('RUN001');
    expect(screen.getByTestId('execution-error')).toHaveTextContent('boom');
    expect(within(screen.getByTestId('execution-error')).getAllByText(/__init:0/).length).toBeGreaterThan(0);
  });
});
