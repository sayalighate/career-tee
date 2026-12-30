import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/preact';
import { App } from '../src/App';
import { buildIssue, validate, REPO_URL, type Suggestion } from '../src/issue';

const base: Suggestion = {
  targetId: 'btech', targetTitle: 'B.Tech / B.E.', newStepName: '', type: 'correction', language: 'hi',
  details: 'Duration is 4 years, not 3.', suggested: '4 years', source: 'https://example.org/x', pageUrl: 'https://x.test/#/n/btech',
};

describe('issue builder', () => {
  it('uses the standard headings in order', () => {
    const { body, title } = buildIssue(base);
    expect(title).toBe('[Correction] B.Tech / B.E.');
    const heads = body.split('\n').filter((l) => l.startsWith('### '));
    expect(heads).toEqual(['### Target step', '### Type', '### Language', '### What is wrong or missing', '### Suggested text or change', '### Source (https link)', '### Submitted via']);
    expect(body).toContain('- ID: `btech`');
  });
  it('targets the configured repo and encodes content', () => {
    const { url } = buildIssue({ ...base, details: 'a & b = c #1' });
    expect(url.startsWith(`${REPO_URL}/issues/new?`)).toBe(true);
    expect(url).toContain(encodeURIComponent('a & b = c #1'));
  });
  it('language only for translations; new step uses given name', () => {
    expect(buildIssue(base).body).toContain('### Language\nn/a');
    const t = buildIssue({ ...base, type: 'translation', targetId: '', newStepName: 'Drone pilot' });
    expect(t.body).toContain('### Language\nhi');
    expect(t.title).toBe('[Translation] Drone pilot');
    expect(t.body).toContain('- ID: (new step)');
  });
  it('keeps URL within limit for huge input', () => {
    expect(buildIssue({ ...base, details: 'x'.repeat(50000) }).url.length).toBeLessThanOrEqual(7200);
  });
  it('validates', () => {
    expect(validate(base)).toEqual({});
    expect(validate({ ...base, details: 'short' }).details).toBeTruthy();
    expect(validate({ ...base, source: 'http://insecure.com' }).source).toBeTruthy();
    expect(validate({ ...base, targetId: '', newStepName: ' ' }).newStepName).toBeTruthy();
  });
});

describe('suggest form', () => {
  beforeEach(() => { cleanup(); localStorage.clear(); });

  it('node page button opens form prefilled; blocks invalid; opens GitHub when valid', async () => {
    const open = vi.fn();
    vi.stubGlobal('open', open);
    location.hash = '#/n/btech';
    render(<App />);
    fireEvent.click(screen.getAllByText('Suggest an update')[0]);
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Suggest an update'));
    expect((screen.getByLabelText('Which step?') as HTMLSelectElement).value).toBe('btech');

    fireEvent.click(screen.getByText(/Open on GitHub/));
    expect(open).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText('Please write at least 10 characters.')).toBeTruthy());

    fireEvent.input(screen.getByLabelText(/^What is wrong or missing\?/), { target: { value: 'Duration should be 4 years' } });
    fireEvent.click(screen.getByText(/Open on GitHub/));
    expect(open).toHaveBeenCalledTimes(1);
    const url = open.mock.calls[0][0] as string;
    expect(url).toContain('github.com/sayalighate/career-tee/issues/new');
    expect(decodeURIComponent(url)).toContain('Duration should be 4 years');
  });
});

