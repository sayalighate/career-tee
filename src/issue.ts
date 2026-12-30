export const REPO_URL = 'https://github.com/sayalighate/career-tee';

export const ISSUE_TYPES = ['correction', 'missing', 'new', 'translation', 'link', 'other'] as const;
export type IssueType = (typeof ISSUE_TYPES)[number];

export interface Suggestion {
  /** existing node id, or '' when proposing a new step */
  targetId: string;
  targetTitle: string;
  /** used when targetId is '' */
  newStepName: string;
  type: IssueType;
  language: string;
  details: string;
  suggested: string;
  source: string;
  pageUrl: string;
}

export const TYPE_LABEL: Record<IssueType, string> = {
  correction: 'Correction',
  missing: 'Missing information',
  new: 'New step',
  translation: 'Translation',
  link: 'Broken or better link',
  other: 'Other',
};

export type Errors = Partial<Record<'details' | 'source' | 'newStepName', string>>;

export function validate(s: Suggestion): Errors {
  const e: Errors = {};
  if (s.details.trim().length < 10) e.details = 'err_details';
  if (s.source.trim() && !/^https:\/\/\S+$/.test(s.source.trim())) e.source = 'err_source';
  if (!s.targetId && !s.newStepName.trim()) e.newStepName = 'err_name';
  return e;
}

const clean = (x: string) => x.trim().replace(/\r\n/g, '\n');
const MAX_URL = 7000;

/** Standard issue format. Keep headings stable: reviewers and scripts rely on them. */
export function buildIssue(s: Suggestion): { title: string; body: string; url: string } {
  const target = s.targetId ? s.targetTitle || s.targetId : clean(s.newStepName);
  const title = `[${TYPE_LABEL[s.type]}] ${target}`.slice(0, 120);
  const lines = [
    '### Target step',
    s.targetId ? `- ID: \`${s.targetId}\`` : '- ID: (new step)',
    `- Title: ${target}`,
    s.pageUrl ? `- Page: ${s.pageUrl}` : '',
    '',
    '### Type',
    TYPE_LABEL[s.type],
    '',
    '### Language',
    s.type === 'translation' ? s.language : 'n/a',
    '',
    '### What is wrong or missing',
    clean(s.details),
    '',
    '### Suggested text or change',
    clean(s.suggested) || '_not provided_',
    '',
    '### Source (https link)',
    clean(s.source) || '_not provided_',
    '',
    '### Submitted via',
    'Career Tree app',
  ];
  let body = lines.filter((l, i) => !(l === '' && lines[i - 1] === '')).join('\n');
  const mk = (b: string) =>
    `${REPO_URL}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(b)}&labels=${encodeURIComponent('content,' + s.type)}`;
  let url = mk(body);
  while (url.length > MAX_URL && body.length > 200) {
    body = body.slice(0, Math.floor(body.length * 0.9)) + '\n\n_(truncated)_';
    url = mk(body);
  }
  return { title, body, url };
}
