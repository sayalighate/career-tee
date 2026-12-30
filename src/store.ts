export interface Progress { lang: string; done: string[]; visited: string[] }
const KEY = 'career-tree:v1';
export const empty = (): Progress => ({ lang: 'en', done: [], visited: [] });

export function load(s: Pick<Storage, 'getItem'> = localStorage): Progress {
  try {
    const p = JSON.parse(s.getItem(KEY) ?? 'null');
    return { ...empty(), ...(p && typeof p === 'object' ? p : {}) };
  } catch { return empty(); }
}
export function save(p: Progress, s: Pick<Storage, 'setItem'> = localStorage) {
  try { s.setItem(KEY, JSON.stringify(p)); } catch { /* storage full/blocked: keep working in memory */ }
}
export const toggleDone = (p: Progress, id: string): Progress =>
  ({ ...p, done: p.done.includes(id) ? p.done.filter((x) => x !== id) : [...p.done, id] });
export const markVisited = (p: Progress, id: string): Progress =>
  p.visited.includes(id) ? p : { ...p, visited: [...p.visited, id] };
