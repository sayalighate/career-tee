import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/preact';
import { App } from '../src/App';
import { load, toggleDone, markVisited, empty } from '../src/store';

beforeEach(() => { cleanup(); localStorage.clear(); location.hash = '#/'; });

describe('store', () => {
  it('toggles done and tracks visited without duplicates', () => {
    let p = toggleDone(empty(), 'a');
    expect(p.done).toEqual(['a']);
    expect(toggleDone(p, 'a').done).toEqual([]);
    p = markVisited(markVisited(p, 'x'), 'x');
    expect(p.visited).toEqual(['x']);
  });
  it('survives corrupt storage', () => {
    localStorage.setItem('career-tree:v1', '{oops');
    expect(load().lang).toBe('en');
  });
});

describe('app', () => {
  it('home -> start -> next step', async () => {
    render(<App />);
    fireEvent.click(screen.getByText(/Start from Class 1/));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Class 1-5 (Primary)'));
    fireEvent.click(screen.getByText('Class 6-8 (Middle school)'));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Class 6-8 (Middle school)'));
    expect(screen.getByText('Drawing & Art')).toBeTruthy(); // hobby shown as related
  });

  it('multiple paths from Class 9-10', async () => {
    location.hash = '#/n/class-9-10';
    render(<App />);
    await waitFor(() => expect(screen.getByText('Diploma (Polytechnic)')).toBeTruthy());
    expect(screen.getByText('Class 11-12 Science')).toBeTruthy();
    expect(screen.getByText('ITI (Industrial Training)')).toBeTruthy();
  });

  it('switches language to Marathi and falls back to English for missing text', async () => {
    location.hash = '#/n/class-9-10';
    render(<App />);
    fireEvent.change(screen.getByLabelText('Language'), { target: { value: 'mr' } });
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('इयत्ता 9-10 (माध्यमिक)'));
    fireEvent.change(screen.getByLabelText('भाषा'), { target: { value: 'ta' } }); // no Tamil data yet
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Class 9-10 (Secondary)'));
  });

  it('marking done persists and shows on My path with reachable jobs', async () => {
    location.hash = '#/n/btech';
    render(<App />);
    fireEvent.click(screen.getByText('I have done this'));
    expect(load().done).toEqual(['btech']);
    location.hash = '#/path';
    await waitFor(() => expect(screen.getByText('You can still reach')).toBeTruthy());
    expect(screen.getAllByText('Software Engineer').length).toBeGreaterThan(0);
  });

  it('unknown id shows not found', async () => {
    location.hash = '#/n/nope';
    render(<App />);
    await waitFor(() => expect(screen.getByText('Step not found')).toBeTruthy());
  });
});
