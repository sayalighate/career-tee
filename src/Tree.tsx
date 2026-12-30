import { useState } from 'preact/hooks';
import type { Ctx } from './App';
import { graph, START_ID } from './data';
import { childrenOf, textOf } from './graph';
import type { NodeData } from './types';

const PAGE = 50;

function Item({ n, c, depth, path, open: initOpen }: { n: NodeData; c: Ctx; depth: number; path: string[]; open?: boolean }) {
  const [open, setOpen] = useState(!!initOpen);
  const [shown, setShown] = useState(PAGE);
  const kids = childrenOf(graph, n.id).filter((k) => !path.includes(k.id));
  const done = c.p.done.includes(n.id);
  const t = textOf(n, c.lang);
  return (
    <li>
      <div class={'row' + (done ? ' done' : '')}>
        {kids.length
          ? <button class="tog" aria-expanded={open} aria-label={t.title} onClick={() => setOpen(!open)}>{open ? '▾' : '▸'}</button>
          : <span class="tog leaf" aria-hidden="true">•</span>}
        <a href={`#/n/${n.id}`}>{t.title}</a>
        <small>{c.tr('kind_' + n.kind)}{kids.length ? ` · ${kids.length}` : ''}</small>
        {done && <span class="tick">✓</span>}
      </div>
      {open && !!kids.length && (
        <ul>
          {kids.slice(0, shown).map((k) => <Item key={k.id} n={k} c={c} depth={depth + 1} path={[...path, n.id]} />)}
          {kids.length > shown && <li><button class="link" onClick={() => setShown(shown + PAGE * 4)}>{c.tr('show_more', { n: kids.length - shown })}</button></li>}
        </ul>
      )}
    </li>
  );
}

export function Tree({ id, ...c }: { id?: string } & Ctx) {
  const root = graph.get(id && graph.has(id) ? id : START_ID)!;
  return (
    <>
      <h1>{c.tr('tree')}</h1>
      <p class="muted">{c.tr('tree_help')}</p>
      {root.id !== START_ID && <p><a href="#/tree">{c.tr('tree_from_start')}</a></p>}
      <ul class="tree"><Item n={root} c={c} depth={0} path={[]} open /></ul>
    </>
  );
}
