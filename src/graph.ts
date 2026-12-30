import type { NodeData, Text } from './types';

export type Graph = Map<string, NodeData>;

export function buildGraph(nodes: NodeData[]): Graph {
  return new Map(nodes.map((n) => [n.id, n]));
}

export function parentsOf(g: Graph, id: string): NodeData[] {
  return [...g.values()].filter((n) => n.next.includes(id));
}

export function childrenOf(g: Graph, id: string): NodeData[] {
  return (g.get(id)?.next ?? []).map((i) => g.get(i)).filter((n): n is NodeData => !!n);
}

export function relatedOf(g: Graph, id: string): NodeData[] {
  const n = g.get(id);
  const direct = n?.related ?? [];
  const reverse = [...g.values()].filter((m) => m.related?.includes(id)).map((m) => m.id);
  return [...new Set([...direct, ...reverse])].map((i) => g.get(i)).filter((x): x is NodeData => !!x);
}

/** Roots = nodes nobody points to via `next`. */
export function roots(g: Graph): NodeData[] {
  const targets = new Set([...g.values()].flatMap((n) => n.next));
  return [...g.values()].filter((n) => !targets.has(n.id));
}

/** Everything reachable by following `next` (excluding start). */
export function reachable(g: Graph, id: string): Set<string> {
  const seen = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const nx of g.get(cur)?.next ?? []) if (!seen.has(nx)) { seen.add(nx); stack.push(nx); }
  }
  return seen;
}

/** Fields/jobs a person can still reach from their completed steps. */
export function reachableFrom(g: Graph, ids: string[]): Set<string> {
  const out = new Set<string>();
  for (const id of ids) reachable(g, id).forEach((x) => out.add(x));
  return out;
}

export function textOf(n: NodeData, lang: string): Text {
  return { ...n.text.en, ...(n.text[lang] ?? {}) };
}

export function search(g: Graph, q: string, lang: string): NodeData[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return [...g.values()].filter((n) => {
    const t = textOf(n, lang);
    return [t.title, t.summary ?? '', n.text.en.title, ...(t.subjects ?? [])].join(' ').toLowerCase().includes(s);
  });
}

/** Shortest `next`-path from `from` to `to` (inclusive), or null. */
export function shortestPath(g: Graph, from: string, to: string): string[] | null {
  if (from === to) return [from];
  const prev = new Map<string, string>([[from, '']]);
  const q = [from];
  while (q.length) {
    const cur = q.shift()!;
    for (const nx of g.get(cur)?.next ?? []) {
      if (prev.has(nx)) continue;
      prev.set(nx, cur);
      if (nx === to) {
        const out = [to];
        for (let p = cur; p; p = prev.get(p)!) out.unshift(p);
        return out;
      }
      q.push(nx);
    }
  }
  return null;
}

/** Trail shown above a step: keep the user's own route when it still fits, else the shortest route from start. */
export function nextTrail(g: Graph, prev: string[], id: string, start: string): string[] {
  const i = prev.indexOf(id);
  if (i >= 0) return prev.slice(0, i + 1);
  const last = g.get(prev[prev.length - 1]);
  if (last && (last.next.includes(id) || last.related?.includes(id) || g.get(id)?.related?.includes(last.id))) return [...prev, id];
  return shortestPath(g, start, id) ?? [id];
}

/** Detect cycles in `next` edges. Returns an offending id path or null. */
export function findCycle(g: Graph): string[] | null {
  const state = new Map<string, 1 | 2>();
  const path: string[] = [];
  const visit = (id: string): string[] | null => {
    if (state.get(id) === 2) return null;
    if (state.get(id) === 1) return [...path.slice(path.indexOf(id)), id];
    state.set(id, 1); path.push(id);
    for (const nx of g.get(id)?.next ?? []) { const c = visit(nx); if (c) return c; }
    path.pop(); state.set(id, 2);
    return null;
  };
  for (const id of g.keys()) { const c = visit(id); if (c) return c; }
  return null;
}
