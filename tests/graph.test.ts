import { describe, it, expect } from 'vitest';
import { buildGraph, childrenOf, parentsOf, relatedOf, reachable, reachableFrom, findCycle, search, textOf } from '../src/graph';
import type { NodeData } from '../src/types';

const n = (id: string, next: string[] = [], extra: Partial<NodeData> = {}): NodeData =>
  ({ id, kind: 'course', next, text: { en: { title: id.toUpperCase() }, hi: { title: 'हि-' + id } }, ...extra });
const g = buildGraph([n('a', ['b', 'c']), n('b', ['d']), n('c', ['d']), n('d', [], { related: ['h'] }), n('h', [], { kind: 'hobby' })]);

describe('graph', () => {
  it('children/parents (multi-path)', () => {
    expect(childrenOf(g, 'a').map((x) => x.id)).toEqual(['b', 'c']);
    expect(parentsOf(g, 'd').map((x) => x.id).sort()).toEqual(['b', 'c']);
  });
  it('related is bidirectional', () => {
    expect(relatedOf(g, 'd').map((x) => x.id)).toEqual(['h']);
    expect(relatedOf(g, 'h').map((x) => x.id)).toEqual(['d']);
  });
  it('reachable', () => {
    expect([...reachable(g, 'a')].sort()).toEqual(['b', 'c', 'd']);
    expect([...reachableFrom(g, ['b', 'c'])]).toEqual(['d']);
  });
  it('cycle detection', () => {
    expect(findCycle(g)).toBeNull();
    expect(findCycle(buildGraph([n('x', ['y']), n('y', ['x'])]))).not.toBeNull();
  });
  it('language fallback and search', () => {
    expect(textOf(g.get('a')!, 'hi').title).toBe('हि-a');
    expect(textOf(g.get('a')!, 'ta').title).toBe('A');
    expect(search(g, 'हि-b', 'hi').map((x) => x.id)).toEqual(['b']);
    expect(search(g, 'b', 'ta').map((x) => x.id)).toEqual(['b']);
    expect(search(g, '  ', 'en')).toEqual([]);
  });
});
