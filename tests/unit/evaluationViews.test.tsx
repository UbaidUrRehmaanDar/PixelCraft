import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChecklistView } from '../../ui/views/ChecklistView.tsx';
import { VivaView } from '../../ui/views/VivaView.tsx';
import { SelfTestView } from '../../ui/views/SelfTestView.tsx';
import { DemoView } from '../../ui/views/DemoView.tsx';
import { CheatSheetsView } from '../../ui/views/CheatSheetsView.tsx';
import { DiagnosticsView } from '../../ui/views/DiagnosticsView.tsx';
import { ExportView } from '../../ui/views/ExportView.tsx';
import { REQUIREMENT_ROWS } from '../../evaluation/requirements.ts';
import { VIVA_QUESTIONS } from '../../evaluation/viva.ts';

const phases = [
  { label: 'Lexical', status: 'ok' as const, detail: '7 tokens' },
  { label: 'Syntax', status: 'not-run' as const, detail: 'no parse result' },
];

describe('evaluation views', () => {
  it('renders the checklist with real status counts and no all-green claim', () => {
    render(<ChecklistView onNavigate={() => {}} />);
    expect(screen.getByTestId('checklist-table')).toBeVisible();
    expect(screen.getByTestId('checklist-count-passed').textContent).toBe(
      String(REQUIREMENT_ROWS.filter((row) => row.status === 'passed').length),
    );
    expect(screen.getByTestId('checklist-count-pending-teacher').textContent).toBe('0');
    expect(screen.getByTestId('checklist-count-owner-decided').textContent).toBe('3');
    expect(document.body.textContent).toContain('not teacher acceptance');
    expect(screen.getAllByRole('button', { name: 'Open' }).length).toBeGreaterThan(10);
  });

  it('filters viva questions and shows the answer with a deep link', () => {
    const onNavigate = vi.fn();
    render(<VivaView onNavigate={onNavigate} />);
    expect(screen.getByText(`${VIVA_QUESTIONS.length} questions`)).toBeVisible();
    fireEvent.change(screen.getByLabelText('Search viva questions'), { target: { value: 'liveness' } });
    expect(screen.getAllByRole('button', { name: /liveness/i }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /liveness/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Show in app' }));
    expect(onNavigate).toHaveBeenCalledWith('liveness');
  });

  it('scores the self-test and reveals rationales', () => {
    render(<SelfTestView onNavigate={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Check answers' }));
    expect(screen.getByTestId('self-test-result')).toHaveTextContent('Score 0 / 12');
    expect(screen.getAllByRole('button', { name: 'Review this phase' }).length).toBe(12);
  });

  it('walks demo steps and opens the linked route without replacing source', () => {
    const onNavigate = vi.fn();
    render(<DemoView onNavigate={onNavigate} />);
    expect(screen.getByTestId('demo-step')).toHaveTextContent('Start with the pipeline');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('demo-step')).toHaveTextContent('Compile the D5 animation');
    fireEvent.click(screen.getByTestId('demo-open'));
    expect(onNavigate).toHaveBeenCalledWith('tokens');
  });

  it('renders cheat sheets and the complete code registry', () => {
    render(<CheatSheetsView onNavigate={() => {}} />);
    expect(document.body.textContent).toContain('Scanner and DFA');
    expect(document.body.textContent).toContain('PCASM');

    render(<DiagnosticsView diagnostics={[]} source={'print(1);'} phases={phases} onNavigate={() => {}} />);
    expect(screen.getByTestId('diagnostics-empty')).toBeVisible();
    expect(document.body.textContent).toContain('RUN001');
    expect(document.body.textContent).toContain('ASM002');
  });

  it('blocks HTML export without a verified artifact', () => {
    render(<ExportView js={null} artifactReady={false} onExport={() => {}} onBack={() => {}} />);
    expect(screen.getByTestId('export-not-ready')).toBeVisible();
    expect(screen.queryByTestId('export-html-button')).not.toBeInTheDocument();
  });
});
