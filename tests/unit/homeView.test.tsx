import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HomeView } from '../../ui/views/HomeView.tsx';

describe('home keyword cards', () => {
  it('renders exactly 37 cards from the registry', () => {
    render(
      <HomeView section="keywords" onNavigate={vi.fn()} onLoadExample={vi.fn()} />,
    );
    expect(screen.getAllByTestId('keyword-card')).toHaveLength(37);
    expect(screen.getByText('All 37 reserved words')).toBeInTheDocument();
    expect(screen.getByText('Showing 37 of 37 words')).toBeInTheDocument();
  });

  it('filters by search without inventing matches', () => {
    render(
      <HomeView section="keywords" onNavigate={vi.fn()} onLoadExample={vi.fn()} />,
    );
    fireEvent.change(screen.getByPlaceholderText(/Search words/), {
      target: { value: 'switch' },
    });
    const cards = screen.getAllByTestId('keyword-card');
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent('switch');
    expect(cards[0]).toHaveTextContent('KW_SWITCH');
    for (const card of cards) {
      expect(card.textContent?.toLowerCase()).toContain('switch');
    }
  });

  it('filters by category', () => {
    render(
      <HomeView section="keywords" onNavigate={vi.fn()} onLoadExample={vi.fn()} />,
    );
    fireEvent.change(screen.getByLabelText('Filter keyword category'), {
      target: { value: 'Error handling' },
    });
    const cards = screen.getAllByTestId('keyword-card');
    expect(cards).toHaveLength(3);
    expect(cards.map((card) => card.querySelector('.keyword-word')?.textContent)).toEqual([
      'try',
      'catch',
      'throw',
    ]);
  });

  it('shows the assembly-first pipeline and honest build status', () => {
    render(
      <HomeView section="overview" onNavigate={vi.fn()} onLoadExample={vi.fn()} />,
    );
    expect(screen.getByText('PCASM assembly text')).toBeInTheDocument();
    expect(screen.getByText(/P1 foundation/)).toBeInTheDocument();
    expect(screen.queryByText(/All tests passed/)).not.toBeInTheDocument();
  });
});
