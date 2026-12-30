import { describe, it, expect } from 'vitest';
import { allNodes, graph, START_ID } from '../src/data';
import { KINDS } from '../src/types';
import { findCycle, reachable } from '../src/graph';
import { uiKeys, uiLocales } from '../src/i18n';
import { readdirSync } from 'node:fs';

describe('data integrity', () => {
  it('file names match ids', () => {
    const files = readdirSync('data/nodes').map((f) => f.replace('.json', '')).sort();
    expect(files).toEqual(allNodes.map((n) => n.id).sort());
  });
  it('ids unique and kebab-case', () => {
    expect(graph.size).toBe(allNodes.length);
    for (const n of allNodes) expect(n.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });
  it('kinds valid', () => { for (const n of allNodes) expect(KINDS, n.id).toContain(n.kind); });
  it('next/related reference existing nodes', () => {
    for (const n of allNodes) for (const r of [...n.next, ...(n.related ?? [])]) expect(graph.has(r), `${n.id} -> ${r}`).toBe(true);
  });
  it('english title required', () => { for (const n of allNodes) expect(n.text.en?.title, n.id).toBeTruthy(); });
  it('links are https with labels', () => {
    for (const n of allNodes) for (const l of n.links ?? []) { expect(l.url, n.id).toMatch(/^https:\/\//); expect(l.label).toBeTruthy(); }
  });
  it('no cycles', () => { expect(findCycle(graph)).toBeNull(); });
  it('start exists and everything non-hobby is reachable from it', () => {
    expect(graph.has(START_ID)).toBe(true);
    const r = reachable(graph, START_ID);
    for (const n of allNodes) if (n.kind !== 'hobby' && n.id !== START_ID) expect(r.has(n.id), `${n.id} unreachable`).toBe(true);
  });
});

describe('ui locales', () => {
  it('every locale only uses known keys', () => {
    for (const [code, m] of Object.entries(uiLocales())) for (const k of Object.keys(m)) expect(uiKeys(), `${code}:${k}`).toContain(k);
  });
  it('hi and mr cover all keys', () => {
    for (const code of ['hi', 'mr']) expect(Object.keys(uiLocales()[code]).sort()).toEqual([...uiKeys()].sort());
  });
});
