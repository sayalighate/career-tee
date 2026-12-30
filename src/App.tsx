import { useEffect, useState } from 'preact/hooks';
import type { NodeData, Kind } from './types';
import { KINDS } from './types';
import { graph, allNodes, START_ID } from './data';
import { childrenOf, parentsOf, relatedOf, reachableFrom, search, textOf, nextTrail } from './graph';
import { LANGS, t } from './i18n';
import { REPO_URL } from './issue';
import { Suggest } from './Suggest';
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

const TRAIL_KEY = 'career-tree:trail';
const readTrail = (): string[] => { try { return JSON.parse(sessionStorage.getItem(TRAIL_KEY) ?? '[]'); } catch { return []; } };
const writeTrail = (t: string[]) => { try { sessionStorage.setItem(TRAIL_KEY, JSON.stringify(t)); } catch { /* ignore */ } };

export interface Ctx { p: Progress; lang: string; tr: (k: string, v?: Record<string, string | number>) => string; upd: (f: (x: Progress) => Progress) => void }

export function App() {
  const hash = useHash();
  const [p, setP] = useState<Progress>(() => load());
  const upd = (f: (x: Progress) => Progress) => setP((x) => { const n = f(x); save(n); return n; });
  const lang = p.lang;
  const tr = (k: string, v?: Record<string, string | number>) => t(lang, k, v);
  const [, route = '', arg] = hash.split('/');

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { if (route === 'n' && graph.has(arg)) upd((x) => markVisited(x, arg)); }, [route, arg]);

  const ctx = { p, lang, tr, upd };
  const tab = route === 'explore' ? 'search' : route === 'path' ? 'path' : route === 'n' || route === 'tree' ? 'tree' : '';
  const lastTrail = readTrail();
  const treeHref = `#/n/${lastTrail[lastTrail.length - 1] ?? START_ID}`;

  let page;
  if (route === 'n') page = <StepPage id={arg} {...ctx} />;
  else if (route === 'tree') page = <StepPage id={arg && graph.has(arg) ? arg : START_ID} {...ctx} />;
  else if (route === 'path') page = <PathPage {...ctx} />;
  else if (route === 'explore') page = <Explore {...ctx} />;
  else if (route === 'suggest') page = <Suggest id={arg} {...ctx} />;
  else page = <Home {...ctx} />;

  return (
    <>
      <header>
        <a class="brand" href="#/">🌳 {tr('app_title')}</a>
        <select class="lang" aria-label={tr('language')} value={lang} onChange={(e) => upd((x) => ({ ...x, lang: (e.target as HTMLSelectElement).value }))}>
          {LANGS.map((l) => <option value={l.code}>{l.name}</option>)}
        </select>
      </header>
      <nav class="tabs" aria-label="Main">
        <a class={tab === 'tree' ? 'on' : ''} href={treeHref}>🌳 {tr('tab_tree')}</a>
        <a class={tab === 'search' ? 'on' : ''} href="#/explore">🔍 {tr('tab_search')}</a>
        <a class={tab === 'path' ? 'on' : ''} href="#/path">✓ {tr('my_path')}{p.done.length ? ` (${p.done.length})` : ''}</a>
      </nav>
      <main>{page}</main>
      <footer>
        <p><a href={'#/suggest' + (route === 'n' && graph.has(arg) ? '/' + arg : '')}>{tr('suggest')}</a> · <a href={REPO_URL} target="_blank" rel="noopener noreferrer">{tr('contribute')}</a></p>
        <p>{tr('source_nco')} (<a href="https://www.ncs.gov.in" target="_blank" rel="noopener noreferrer">ncs.gov.in</a>)</p>
      </footer>
    </>
  );
}

const ICON: Record<Kind, string> = { stage: '🏫', exam: '📝', course: '🎓', field: '🧭', job: '💼', hobby: '🎨', skill: '🛠️', family: '🧩' };

function Card({ n, c }: { n: NodeData; c: Ctx }) {
  const x = textOf(n, c.lang);
  const done = c.p.done.includes(n.id);
  const kids = n.next.length;
  return (
    <a class={'card' + (done ? ' done' : '')} href={`#/n/${n.id}`}>
      <span class="ico" aria-hidden="true">{ICON[n.kind]}</span>
      <span class="body">
        <b>{x.title}</b>
        <small>{c.tr('kind_' + n.kind)}{n.duration ? ` · ${n.duration}` : ''}{kids ? ` · ${c.tr(kids === 1 ? 'n_option' : 'n_options', { n: kids })}` : ''}</small>
      </span>
      {done ? <span class="tick" aria-label={c.tr('done')}>✓</span> : <span class="arrow" aria-hidden="true">›</span>}
    </a>
  );
}

const PAGE = 40;
function Paged({ nodes, c, wrap }: { nodes: NodeData[]; c: Ctx; wrap: (n: NodeData) => preact.JSX.Element }) {
  const [shown, setShown] = useState(PAGE);
  useEffect(() => setShown(PAGE), [nodes.length, nodes[0]?.id]);
  return (
    <>
      {nodes.slice(0, shown).map(wrap)}
      {nodes.length > shown && <li class="more"><button class="btn" onClick={() => setShown(shown + PAGE * 3)}>{c.tr('show_more', { n: nodes.length - shown })}</button></li>}
    </>
  );
}

function List({ nodes, c }: { nodes: NodeData[]; c: Ctx }) {
  return <ul class="list"><Paged nodes={nodes} c={c} wrap={(n) => <li><Card n={n} c={c} /></li>} /></ul>;
}

function SearchBox({ c, q, setQ, autoFocus }: { c: Ctx; q: string; setQ: (s: string) => void; autoFocus?: boolean }) {
  return <input class="search" type="search" aria-label={c.tr('search')} placeholder={'🔍 ' + c.tr('search')} value={q} autoFocus={autoFocus} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />;
}

function Home(c: Ctx) {
  const [q, setQ] = useState('');
  const hits = search(graph, q, c.lang);
  const quick = ['class-9-10', 'science-11-12', 'commerce-11-12', 'arts-11-12', 'iti', 'diploma-polytechnic'].map((i) => graph.get(i)).filter((n): n is NodeData => !!n);
  return (
    <>
      <p class="tagline">{c.tr('app_tagline')}</p>
      <SearchBox c={c} q={q} setQ={setQ} />
      {q.trim() ? (hits.length ? <List nodes={hits} c={c} /> : <p class="muted">{c.tr('no_results')}</p>) : (
        <>
          <a class="btn big" href={`#/n/${START_ID}`} onClick={() => writeTrail([])}>▶ {c.tr('start')}</a>
          <h2>{c.tr('quick_jump')}</h2>
          <List nodes={quick} c={c} />
          <p><a class="btn" href="#/explore/field">🧭 {c.tr('all_fields')}</a></p>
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
      <SearchBox c={c} q={q} setQ={setQ} autoFocus />
      <div class="chips" role="group" aria-label={c.tr('filter')}>
        <button class={'chip' + (!k ? ' on' : '')} aria-pressed={!k} onClick={() => setK('')}>{c.tr('all_kinds')}</button>
        {KINDS.filter((x) => allNodes.some((n) => n.kind === x)).map((x) => <button class={'chip' + (k === x ? ' on' : '')} aria-pressed={k === x} onClick={() => setK(x)}>{ICON[x]} {c.tr('kind_' + x)}</button>)}
      </div>
      <p class="muted count">{c.tr('n_results', { n: nodes.length })}</p>
      {nodes.length ? <List nodes={nodes} c={c} /> : <p class="muted">{c.tr('no_results')}</p>}
    </>
  );
}

/** The tree: path so far (trunk) → current step → next choices (branches). */
function StepPage({ id, ...c }: { id: string } & Ctx) {
  const n = graph.get(id);
  if (!n) return <><h1>{c.tr('not_found')}</h1><a class="btn" href="#/">{c.tr('home')}</a></>;

  const trail = nextTrail(graph, readTrail(), id, START_ID);
  writeTrail(trail);
  const above = trail.slice(0, -1).map((i) => graph.get(i)!).filter(Boolean);

  const x = textOf(n, c.lang);
  const next = childrenOf(graph, id), from = parentsOf(graph, id), rel = relatedOf(graph, id);
  const done = c.p.done.includes(id);

  return (
    <article class="step">
      {above.length > 0 && (
        <ol class="trunk" aria-label={c.tr('your_path')}>
          {above.map((a) => (
            <li class={c.p.done.includes(a.id) ? 'done' : ''}>
              <a href={`#/n/${a.id}`}>{textOf(a, c.lang).title}</a>
            </li>
          ))}
        </ol>
      )}

      <section class="here" aria-current="step">
        <p class="kind">{ICON[n.kind]} {c.tr('kind_' + n.kind)}{n.duration ? ` · ${n.duration}` : ''}</p>
        <h1>{x.title}</h1>
        {x.summary && <p>{x.summary}</p>}
        <button class={'btn small' + (done ? ' on' : '')} aria-pressed={done} onClick={() => c.upd((p) => toggleDone(p, id))}>
          {done ? `✓ ${c.tr('done')}` : c.tr('mark_done')}
        </button>
        <details class="more-info">
          <summary>{c.tr('more_info')}</summary>
          {x.tips && <p>{x.tips}</p>}
          {!!x.subjects?.length && <><h3>{c.tr('subjects')}</h3><div class="chips">{x.subjects.map((s) => <span class="chip static">{s}</span>)}</div></>}
          {!!n.links?.length && <><h3>{c.tr('links')}</h3><ul class="links">{n.links.map((l) => <li><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a></li>)}</ul></>}
          {from.length > 1 && <><h3>{c.tr('other_ways')}</h3><List nodes={from} c={c} /></>}
          <p><a href={'#/suggest/' + id}>✏️ {c.tr('suggest')}</a></p>
        </details>
      </section>

      <h2 class="branch-title">{next.length ? c.tr('choose_next') : c.tr('no_next')}</h2>
      {!!next.length && (
        <ul class="branches">
          <Paged nodes={next} c={c} wrap={(k) => <li><Card n={k} c={c} /></li>} />
        </ul>
      )}

      {!!rel.length && (
        <>
          <h2 class="branch-title">🎨 {c.tr('related')}</h2>
          <ul class="branches side"><Paged nodes={rel} c={c} wrap={(k) => <li><Card n={k} c={c} /></li>} /></ul>
        </>
      )}

      {above.length > 0 && <p class="center"><a href={`#/n/${START_ID}`} onClick={() => writeTrail([])}>↺ {c.tr('start_over')}</a></p>}
    </article>
  );
}

function PathPage(c: Ctx) {
  const doneNodes = c.p.done.map((i) => graph.get(i)).filter((n): n is NodeData => !!n);
  const reach = [...reachableFrom(graph, c.p.done)].map((i) => graph.get(i)!).filter((n) => n && !c.p.done.includes(n.id));
  const jobs = reach.filter((n) => n.kind === 'job' || n.kind === 'field');
  const visited = c.p.visited.map((i) => graph.get(i)).filter((n): n is NodeData => !!n && !c.p.done.includes(n.id)).reverse();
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
