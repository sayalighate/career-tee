export interface Lang { code: string; name: string }
/** Add a language here + optionally src/locales/<code>.json */
export const LANGS: Lang[] = [
  { code: 'en', name: 'English' },
  { code: 'hi', name: 'हिन्दी' },
  { code: 'mr', name: 'मराठी' },
  { code: 'gu', name: 'ગુજરાતી' },
  { code: 'bn', name: 'বাংলা' },
  { code: 'ta', name: 'தமிழ்' },
  { code: 'te', name: 'తెలుగు' },
  { code: 'kn', name: 'ಕನ್ನಡ' },
  { code: 'ml', name: 'മലയാളം' },
  { code: 'pa', name: 'ਪੰਜਾਬੀ' },
];

const files = import.meta.glob('./locales/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, string>>;
const ui: Record<string, Record<string, string>> = {};
for (const [p, v] of Object.entries(files)) ui[p.match(/\/(\w+)\.json$/)![1]] = v;

export function t(lang: string, key: string, vars: Record<string, string | number> = {}): string {
  let s = ui[lang]?.[key] ?? ui.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
export const uiKeys = () => Object.keys(ui.en);
export const uiLocales = () => ui;
