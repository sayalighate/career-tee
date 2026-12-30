import { useEffect, useState } from 'preact/hooks';
import type { NodeData, Kind } from './types';
import { KINDS } from './types';
import { graph, allNodes, START_ID } from './data';
import { childrenOf, parentsOf, relatedOf, reachableFrom, search, textOf } from './graph';
import { LANGS, t } from './i18n';
import { REPO_URL } from './issue';
import { Suggest } from './Suggest';
import { Tree } from './Tree';
import { load, save, toggleDone, markVisited, type Progress } from './store';


function useHash(): string {
  const [h, setH] = useState(location.hash || '#/');
  useEffect(() => {
    const f = () => { setH(location.hash || '#/'); window.scrollTo(0, 0); };
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return h;
}

export function App() {
  const hash = useHash();
  const [p, setP] = useState<Progress>(() => load());
  const upd = (f: (x: Progress) => Progress) => setP((x) => { const n = f(x); save(n); return n; });
  const lang = p.lang;
  const tr = (k: string, v?: Record<string, string | number>) => t(lang, k, v);
  const [, route, arg] = hash.split('/');

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (route === 'n' && graph.has(arg)) upd((x) => markVisited(x, arg)); }, [route, arg]);

  const ctx = { p, lang, tr, upd };
  return (
    <>
      <header>
        <a class="brand" href="#/">🌳 {tr('app_title')}</a>
        <nav>
          <a href="#/tree">{tr('tree')}</a>
          <a href="#/explore">{tr('explore')}</a>
          <a href="#/path">{tr('my_path')}{p.done.length ? ` (${p.done.length})` : ''}</a>
          <select aria-label={tr('language')} value={lang} onChange={(e) => upd((x) => ({ ...x, lang: (e.target as HTMLSelectElement).value }))}>
            {LANGS.map((l) => <option value={l.code}>{l.name}</option>)}
          </select>
        </nav>
      </header>
      <main>
        {route === 'n' ? <NodePage id={arg} {...ctx} /> : route === 'path' ? <PathPage {...ctx} /> : route === 'explore' ? <Explore {...ctx} /> : route === 'suggest' ? <Suggest id={arg} {...ctx} /> : route === 'tree' ? <Tree id={arg} {...ctx} /> : <Home {...ctx} />}
      </main>
      <footer>
        <p>{tr('source_nco')} (<a href="https://www.ncs.gov.in" target="_blank" rel="noopener noreferrer">ncs.gov.in</a>)</p><a href={'#/suggest' + (route === 'n' && graph.has(arg) ? '/' + arg : '')}>{tr('suggest')}</a> · <a href={REPO_URL} target="_blank" rel="noopener noreferrer">{tr('contribute')}</a></footer>
    </>
  );
}

export interface Ctx { p: Progress; lang: string; tr: (k: string, v?: Record<string, string | number>) => string; upd: (f: (x: Progress) => Progress) => void }

const ICON: Record<Kind, string> = { stage: '🏫', exam: '📝', course: '🎓', field: '🧭', job: '💼', hobby: '🎨', skill: '🛠️', family: '🧩' };

function Card({ n, c }: { n: NodeData; c: Ctx }) {
  const x = textOf(n, c.lang);
  const done = c.p.done.includes(n.id);
  return (
    <a class={'card' + (done ? ' done' : '')} href={`#/n/${n.id}`}>
      <span class="ico" aria-hidden="true">{ICON[n.kind]}</span>
      <span class="body"><b>{x.title}</b><small>{c.tr('kind_' + n.kind)}{n.duration ? ` · ${n.duration}` : ''}</small></span>
      {done && <span class="tick" aria-label={c.tr('done')}>✓</span>}
    </a>
  );
}

const PAGE = 60;
function List({ nodes, c }: { nodes: NodeData[]; c: Ctx }) {
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [nodes.length, nodes[0]?.id]);
  return (
    <div class="list">
      {nodes.slice(0, shown).map((n) => <Card n={n} c={c} />)}
      {nodes.length > shown && <button class="btn" onClick={() => setShown(shown + PAGE * 3)}>{c.tr('show_more', { n: nodes.length - shown })}</button>}
    </div>
  );
}

function SearchBox({ c, q, setQ }: { c: Ctx; q: string; setQ: (s: string) => void }) {
  return <input class="search" type="search" placeholder={c.tr('search')} value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />;
}

function Home(c: Ctx) {
  const [q, setQ] = useState('');
  const hits = search(graph, q, c.lang);
  return (
    <>
      <p class="tagline">{c.tr('app_tagline')}</p>
      <SearchBox c={c} q={q} setQ={setQ} />
      {q.trim() ? (hits.length ? <List nodes={hits} c={c} /> : <p class="muted">{c.tr('no_results')}</p>) : (
        <>
          <a class="btn big" href={`#/n/${START_ID}`}>▶ {c.tr('start')}</a>
          <h2>{c.tr('explore')}</h2>
          <div class="chips">
            {KINDS.filter((k) => allNodes.some((n) => n.kind === k)).map((k) => <a class="chip" href={`#/explore/${k}`}>{ICON[k]} {c.tr('kind_' + k)}</a>)}
          </div>
        </>
      )}
    </>
  );
}

function Explore(c: Ctx) {
  const [, , kind] = (location.hash || '').split('/');
  const [q, setQ] = useState('');
  const [k, setK] = useState<string>(KINDS.includes(kind as Kind) ? kind : '');
  useEffect(() => { setK(KINDS.includes(kind as Kind) ? kind : ''); }, [kind]);
  let nodes = q.trim() ? search(graph, q, c.lang) : allNodes;
  if (k) nodes = nodes.filter((n) => n.kind === k);
  return (
    <>
      <SearchBox c={c} q={q} setQ={setQ} />
      <div class="chips">
        <button class={'chip' + (!k ? ' on' : '')} onClick={() => setK('')}>{c.tr('all_kinds')}</button>
        {KINDS.filter((x) => allNodes.some((n) => n.kind === x)).map((x) => <button class={'chip' + (k === x ? ' on' : '')} onClick={() => setK(x)}>{ICON[x]} {c.tr('kind_' + x)}</button>)}
      </div>
      {nodes.length ? <List nodes={nodes} c={c} /> : <p class="muted">{c.tr('no_results')}</p>}
    </>
  );
}

function NodePage({ id, ...c }: { id: string } & Ctx) {
  const n = graph.get(id);
  if (!n) return <><h1>{c.tr('not_found')}</h1><a class="btn" href="#/">{c.tr('home')}</a></>;
  const x = textOf(n, c.lang);
  const next = childrenOf(graph, id), from = parentsOf(graph, id), rel = relatedOf(graph, id);
  const done = c.p.done.includes(id);
  return (
    <article>
      <button class="link" onClick={() => history.length > 1 ? history.back() : (location.hash = '#/')}>← {c.tr('back')}</button>
      <p class="kind">{ICON[n.kind]} {c.tr('kind_' + n.kind)}{n.duration ? ` · ${c.tr('duration')}: ${n.duration}` : ''}</p>
      <h1>{x.title}</h1>
      {x.summary && <p class="summary">{x.summary}</p>}
      {x.tips && <p class="summary">{x.tips}</p>}
      {!!x.subjects?.length && <><h2>{c.tr('subjects')}</h2><div class="chips">{x.subjects.map((s) => <span class="chip static">{s}</span>)}</div></>}
      <button class={'btn' + (done ? ' on' : '')} onClick={() => c.upd((p) => toggleDone(p, id))}>{done ? `✓ ${c.tr('done')} · ${c.tr('unmark')}` : c.tr('mark_done')}</button>
      <h2>{c.tr('next')}</h2>
      {next.length ? <List nodes={next} c={c} /> : <p class="muted">{c.tr('no_next')}</p>}
      {!!rel.length && <><h2>{c.tr('related')}</h2><List nodes={rel} c={c} /></>}
      <h2>{c.tr('from')}</h2>
      {from.length ? <List nodes={from} c={c} /> : <p class="muted">{c.tr('no_parent')}</p>}
      <p><a class="btn" href={'#/suggest/' + id}>{c.tr('suggest')}</a> <a class="btn" href={'#/tree/' + id}>{c.tr('view_tree')}</a></p>
      {!!n.links?.length && <><h2>{c.tr('links')}</h2><ul class="links">{n.links.map((l) => <li><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>)}</ul></>}
    </article>
  );
}

function PathPage(c: Ctx) {
  const doneNodes = c.p.done.map((i) => graph.get(i)).filter((n): n is NodeData => !!n);
  const reach = [...reachableFrom(graph, c.p.done)].map((i) => graph.get(i)!).filter((n) => n && !c.p.done.includes(n.id));
  const jobs = reach.filter((n) => n.kind === 'job' || n.kind === 'field');
  const visited = c.p.visited.map((i) => graph.get(i)).filter((n): n is NodeData => !!n && !c.p.done.includes(n.id));
  return (
    <>
      <h1>{c.tr('my_path')}</h1>
      {!doneNodes.length && !visited.length && <p class="muted">{c.tr('my_path_empty')}</p>}
      {!!doneNodes.length && <><h2>✓ {c.tr('done')}</h2><List nodes={doneNodes} c={c} /></>}
      {!!jobs.length && <><h2>{c.tr('can_reach')}</h2><List nodes={jobs} c={c} /></>}
      {!!visited.length && <><h2>{c.tr('visited')}</h2><List nodes={visited} c={c} /></>}
      {(!!doneNodes.length || !!visited.length) && <button class="link danger" onClick={() => confirm(c.tr('clear') + '?') && c.upd((x) => ({ ...x, done: [], visited: [] }))}>{c.tr('clear')}</button>}
    </>
  );
}
