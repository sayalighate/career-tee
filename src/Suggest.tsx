import { useState } from 'preact/hooks';
import type { Ctx } from './App';
import { graph, allNodes } from './data';
import { textOf } from './graph';
import { LANGS } from './i18n';
import { ISSUE_TYPES, buildIssue, validate, type IssueType, type Suggestion } from './issue';

const NEW = '__new__';

export function Suggest({ id, ...c }: { id?: string } & Ctx) {
  const [target, setTarget] = useState(id && graph.has(id) ? id : NEW);
  const [type, setType] = useState<IssueType>('correction');
  const [language, setLanguage] = useState(c.lang === 'en' ? 'hi' : c.lang);
  const [newStepName, setName] = useState('');
  const [details, setDetails] = useState('');
  const [suggested, setSuggested] = useState('');
  const [source, setSource] = useState('');
  const [tried, setTried] = useState(false);

  const node = graph.get(target);
  const s: Suggestion = {
    targetId: node ? node.id : '',
    targetTitle: node ? node.text.en.title : '',
    newStepName, type, language, details, suggested, source,
    pageUrl: node ? `${location.origin}${location.pathname}#/n/${node.id}` : '',
  };
  const errors = validate(s);
  const issue = buildIssue(s);
  const show = (k: keyof typeof errors) => tried && errors[k] && <p class="err" role="alert">{c.tr(errors[k]!)}</p>;

  const submit = (e: Event) => {
    e.preventDefault();
    setTried(true);
    if (Object.keys(errors).length) return;
    window.open(issue.url, '_blank', 'noopener,noreferrer');
  };

  const sorted = [...allNodes].sort((a, b) => textOf(a, c.lang).title.localeCompare(textOf(b, c.lang).title, c.lang));

  return (
    <form onSubmit={submit} noValidate>
      <h1>{c.tr('suggest_title')}</h1>
      <p class="muted">{c.tr('suggest_intro')} {c.tr('suggest_note')}</p>

      <label>{c.tr('f_target')}
        <select value={target} onChange={(e) => setTarget((e.target as HTMLSelectElement).value)}>
          <option value={NEW}>{c.tr('f_new_step')}</option>
          {sorted.map((n) => <option value={n.id}>{textOf(n, c.lang).title}</option>)}
        </select>
      </label>
      {!node && <label>{c.tr('f_new_name')}
        <input value={newStepName} onInput={(e) => setName((e.target as HTMLInputElement).value)} maxLength={100} />
        {show('newStepName')}
      </label>}

      <label>{c.tr('f_type')}
        <select value={type} onChange={(e) => setType((e.target as HTMLSelectElement).value as IssueType)}>
          {ISSUE_TYPES.map((t) => <option value={t}>{c.tr('type_' + t)}</option>)}
        </select>
      </label>
      {type === 'translation' && <label>{c.tr('f_lang')}
        <select value={language} onChange={(e) => setLanguage((e.target as HTMLSelectElement).value)}>
          {LANGS.filter((l) => l.code !== 'en').map((l) => <option value={l.code}>{l.name}</option>)}
        </select>
      </label>}

      <label>{c.tr('f_details')}
        <textarea rows={4} value={details} maxLength={2000} onInput={(e) => setDetails((e.target as HTMLTextAreaElement).value)} />
        {show('details')}
      </label>
      <label>{c.tr('f_suggested')}
        <textarea rows={3} value={suggested} maxLength={2000} onInput={(e) => setSuggested((e.target as HTMLTextAreaElement).value)} />
      </label>
      <label>{c.tr('f_source')}
        <input type="url" inputMode="url" placeholder="https://" value={source} onInput={(e) => setSource((e.target as HTMLInputElement).value)} />
        {show('source')}
      </label>

      <details>
        <summary>{c.tr('f_preview')}</summary>
        <pre>{issue.title + '\n\n' + issue.body}</pre>
      </details>
      <button class="btn big" type="submit">{c.tr('f_submit')} ↗</button>
    </form>
  );
}
