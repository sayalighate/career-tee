import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/preact';
import { App } from '../src/App';

beforeEach(() => { cleanup(); localStorage.clear(); });

describe('tree view', () => {
  it('starts at Class 1 and expands branches on tap', async () => {
    location.hash = '#/tree';
    render(<App />);
    await waitFor(() => expect(screen.getByText('Class 1-5 (Primary)')).toBeTruthy());
    expect(screen.getByText('Class 6-8 (Middle school)')).toBeTruthy(); // root opens one level
    expect(screen.queryByText('Class 9-10 (Secondary)')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Class 6-8 (Middle school)' }));
    await waitFor(() => expect(screen.getByText('Class 9-10 (Secondary)')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Class 6-8 (Middle school)' }));
    await waitFor(() => expect(screen.queryByText('Class 9-10 (Secondary)')).toBeNull());
  });

  it('can root the tree at any step and link back to the full tree', async () => {
    location.hash = '#/tree/f-medical';
    render(<App />);
    await waitFor(() => expect(screen.getByText('Medicine & Healthcare')).toBeTruthy());
    expect(screen.getByText('NEET-UG')).toBeTruthy();
    expect(screen.getByText('Show full tree from Class 1')).toBeTruthy();
  });

  it('pages long branches with show more', async () => {
    location.hash = '#/tree/f-handicrafts';
    render(<App />);
    const fam = await screen.findAllByRole('button', { expanded: false });
    // open the largest family and check paging appears when > 50 children
    for (const b of fam) fireEvent.click(b);
    await waitFor(() => expect(screen.getAllByText(/Show more/).length).toBeGreaterThan(0));
  });
});
