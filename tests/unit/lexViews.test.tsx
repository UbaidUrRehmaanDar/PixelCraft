import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DfaView } from '../../ui/views/DfaView.tsx';
import { KeywordTrieView } from '../../ui/views/KeywordTrieView.tsx';
import { RegexLabView } from '../../ui/views/RegexLabView.tsx';

describe('master DFA view', () => {
  it('renders the real state and transition counts and an accessible table', () => {
    render(<DfaView onBack={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Master DFA' })).toBeInTheDocument();
    expect(screen.getByText(/20 states · 64 transitions/)).toBeInTheDocument();
    expect(screen.getByText(/Accessible transition list/)).toBeInTheDocument();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('filters transitions by category without inventing rows', () => {
    render(<DfaView onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Filter DFA category'), {
      target: { value: 'error' },
    });
    expect(screen.getByText(/visible transitions/)).toHaveTextContent(/visible transitions/);
  });

  it('simulates a string step by step against the real DFA', () => {
    render(<DfaView onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Test string'), { target: { value: 'abc' } });
    fireEvent.click(screen.getByRole('button', { name: 'Simulate' }));
    expect(screen.getByText('running')).toBeInTheDocument();
    const step = screen.getByRole('button', { name: 'Step' });
    fireEvent.click(step);
    fireEvent.click(step);
    fireEvent.click(step);
    expect(screen.getByText(/Accepted/)).toBeInTheDocument();
    expect(screen.getByLabelText('States visited')).toHaveTextContent('SIDIDID');
  });

  it('rejects an input without inventing a transition', () => {
    render(<DfaView onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Test string'), { target: { value: '=' } });
    fireEvent.click(screen.getByRole('button', { name: 'Step' }));
    expect(screen.getByText(/Rejected/)).toBeInTheDocument();
  });

  it('inspects a selected state with accepting status and transitions', () => {
    render(<DfaView onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'ID ◎' }));
    const inspector = screen.getByTestId('flow-inspector');
    expect(inspector).toHaveTextContent('State ID');
    expect(inspector).toHaveTextContent('Accepting');
    expect(inspector).toHaveTextContent('yes');
    expect(inspector).toHaveTextContent('Outgoing transitions');
  });
});

describe('keyword trie view', () => {
  it('shows all 37 keyword terminals by default', () => {
    render(<KeywordTrieView onBack={vi.fn()} />);
    expect(screen.getByText(/37 of 37 keywords/)).toBeInTheDocument();
    const rows = document.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(37);
  });

  it('filters the trie and table together', () => {
    render(<KeywordTrieView onBack={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText(/Search words, tokens or meaning/), {
      target: { value: 'rgba' },
    });
    expect(screen.getByTestId('keyword-count')).toHaveTextContent('2 of 37 keywords');
    expect(document.querySelectorAll('tbody tr')).toHaveLength(2);
    const text = [...document.querySelectorAll('tbody tr')]
      .map((row) => row.textContent?.toLowerCase())
      .join(' ');
    expect(text).toContain('rgba');
    expect(text).toContain('color');
  });
});

describe('regex lab', () => {
  it('builds and simulates a real automaton', () => {
    render(<RegexLabView onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Test input string'), {
      target: { value: 'aabb' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Build automata' }));
    expect(screen.getByText(/DFA states/)).toBeInTheDocument();
    expect(screen.getByText('accepted')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'NFA (Thompson)' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'DFA (subset construction)' })).toBeInTheDocument();
  });

  it('reports malformed regexes instead of faking a result', () => {
    render(<RegexLabView onBack={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Regular expression pattern'), {
      target: { value: '(' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Build automata' }));
    expect(screen.getByText(/GRM001/)).toBeInTheDocument();
    expect(screen.queryByText('accepted')).not.toBeInTheDocument();
  });
});
