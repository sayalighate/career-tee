import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/preact';
import { App } from '../src/App';
import { buildGraph, nextTrail, shortestPath } from '../src/graph';
import type { NodeData } from '../src/types';

const n = (id: string, next: string[] = []): NodeData => ({ id, kind: 'course', next, text: { en: { title: id } } });
const g = buildGraph([n('a', ['b', 'c']), n('b', ['d']), n('c', ['d']), n('d'), n('x')]);

describe('trail logic', () => {
  it('shortest path', () => {
    expect(shortestPath(g, 'a', 'd')).toEqual(['a', 'b', 'd']);
    expect(shortestPath(g, 'a', 'x')).toBeNull();
  });
  it('keeps the route the user took', () => {
    expect(nextTrail(g, ['a', 'c'], 'd', 'a')).toEqual(['a', 'c', 'd']); // not the shorter a-b-d
  });
  it('cuts back when going to an earlier step', () => {
    expect(nextTrail(g, ['a', 'c', 'd'], 'c', 'a')).toEqual(['a', 'c']);
  });
  it('rebuilds from start when jumping elsewhere, or stands alone if unreachable', () => {
    expect(nextTrail(g, ['a', 'b'], 'c', 'a')).toEqual(['a', 'c']);
    expect(nextTrail(g, [], 'x', 'a')).toEqual(['x']);
  });
});

describe('tree page', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });
  const h1 = () => screen.getByRole('heading', { level: 1 }).textContent;

  it('walk down shows the trunk, tap a trunk dot to go back', async () => {
    location.hash = '#/n/class-1-5';
    render(<App />);
    await waitFor(() => expect(h1()).toBe('Class 1-5 (Primary)'));
    expect(screen.queryByLabelText('Your path so far')).toBeNull();

    fireEvent.click(screen.getByText('Class 6-8 (Middle school)'));
    await waitFor(() => expect(h1()).toBe('Class 6-8 (Middle school)'));
    fireEvent.click(screen.getByText('Class 9-10 (Secondary)'));
    await waitFor(() => expect(h1()).toBe('Class 9-10 (Secondary)'));

    const trunk = screen.getByLabelText('Your path so far');
    expect([...trunk.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['Class 1-5 (Primary)', 'Class 6-8 (Middle school)']);
    expect(screen.getByText('Choose your next step')).toBeTruthy();
    expect(screen.getByText('ITI (Industrial Training)')).toBeTruthy();

    fireEvent.click(trunk.querySelector('a')!);
    await waitFor(() => expect(h1()).toBe('Class 1-5 (Primary)'));
  });

  it('direct link builds the shortest trail from Class 1', async () => {
    location.hash = '#/n/mbbs';
    render(<App />);
    await waitFor(() => expect(h1()).toBe('MBBS'));
    const trunk = screen.getByLabelText('Your path so far');
    expect(trunk.querySelector('a')!.textContent).toBe('Class 1-5 (Primary)');
    expect(screen.getByText('Doctor')).toBeTruthy();
  });

  it('long branches are paged', async () => {
    location.hash = '#/n/f-handicrafts';
    render(<App />);
    await waitFor(() => expect(h1()).toBe('Handicrafts & Traditional Crafts'));
    location.hash = '#/n/nco-f-7313';
    await waitFor(() => expect(screen.getByText(/Show more/)).toBeTruthy());
  });

  it('tabs are present and language switch keeps working', async () => {
    location.hash = '#/n/class-9-10';
    render(<App />);
    expect(screen.getByText(/Tree/, { selector: '.tabs a' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'hi' } });
    await waitFor(() => expect(h1()).toBe('कक्षा 9-10 (माध्यमिक)'));
    expect(screen.getByText('अपना अगला कदम चुनें')).toBeTruthy();
  });
});
