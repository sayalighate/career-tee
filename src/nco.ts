import nco from '../data/nco.json';
import type { NodeData } from './types';

interface Family { t: string; g: string; gt: string; d: string; f: string[] }
const data = nco as unknown as {
  source: string;
  divisions: Record<string, string>;
  skill: Record<string, string>;
  families: Record<string, Family>;
  occupations: [string, string, string][];
};

export const NCO_SOURCE = data.source;
export const ncoFamilyId = (fid: string) => `nco-f-${fid}`;
export const ncoOccId = (code: string) => `nco-${code.replace('.', '-')}`;

const LEVEL: Record<string, string> = {
  '1': 'Usually primary or middle school plus on-the-job learning.',
  '2': 'Usually Class 10-12, ITI or short vocational training.',
  '3': 'Usually a diploma or bachelor\'s degree.',
  '3-4': 'Usually a bachelor\'s degree or higher, plus experience.',
  '4': 'Usually a bachelor\'s or master\'s degree.',
};

/** Generated nodes from the official NCO-2015 list. Returns families, occupations, and field->family edges. */
export function ncoNodes(): { nodes: NodeData[]; fieldEdges: Map<string, string[]> } {
  const nodes: NodeData[] = [];
  const fieldEdges = new Map<string, string[]>();
  const kids = new Map<string, string[]>();
  for (const [code, title, fid] of data.occupations) {
    (kids.get(fid) ?? kids.set(fid, []).get(fid)!).push(ncoOccId(code));
    nodes.push({
      id: ncoOccId(code), kind: 'job', next: [],
      text: { en: { title, summary: `NCO-2015 code ${code}.` } },
    });
  }
  for (const [fid, f] of Object.entries(data.families)) {
    const id = ncoFamilyId(fid);
    nodes.push({
      id, kind: 'family', next: kids.get(fid) ?? [],
      text: {
        en: {
          title: f.t,
          summary: `Job family ${fid} in "${f.gt}". ${data.divisions[f.d] ?? ''}.`,
          tips: `Typical education: ${LEVEL[data.skill[f.d]] ?? ''} (broad guide based on ISCO-08 skill levels)`,
        },
      },
    });
    for (const field of f.f) (fieldEdges.get(field) ?? fieldEdges.set(field, []).get(field)!).push(id);
  }
  return { nodes, fieldEdges };
}
