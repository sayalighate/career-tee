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

type Tr = Record<string, { hi?: string; mr?: string }>;
const trFiles = import.meta.glob('../data/nco-i18n/*.json', { eager: true, import: 'default' }) as Record<string, Tr>;
/** Hindi/Marathi titles keyed by NCO code ("1111.0100") or "F" + family id ("F1111"). */
export const ncoTr: Tr = Object.assign({}, ...Object.values(trFiles));
const loc = (key: string) => ({ hi: ncoTr[key]?.hi ? { title: ncoTr[key].hi } : {}, mr: ncoTr[key]?.mr ? { title: ncoTr[key].mr } : {} });
export const ncoFamilyId = (fid: string) => `nco-f-${fid}`;
export const ncoOccId = (code: string) => `nco-${code.replace('.', '-')}`;

const DIV: Record<'hi' | 'mr', Record<string, string>> = {
  hi: { '1': 'प्रबंधक', '2': 'पेशेवर', '3': 'तकनीशियन और सहयोगी पेशेवर', '4': 'लिपिकीय सहायता कर्मी', '5': 'सेवा और बिक्री कर्मी', '6': 'कुशल कृषि, वानिकी और मत्स्य कर्मी', '7': 'शिल्प और संबंधित व्यवसाय कर्मी', '8': 'प्लांट और मशीन ऑपरेटर व असेंबलर', '9': 'प्राथमिक व्यवसाय' },
  mr: { '1': 'व्यवस्थापक', '2': 'व्यावसायिक तज्ज्ञ', '3': 'तंत्रज्ञ व सहयोगी व्यावसायिक', '4': 'लिपिकीय सहायक कर्मचारी', '5': 'सेवा व विक्री कर्मचारी', '6': 'कुशल कृषी, वनीकरण व मत्स्य कामगार', '7': 'हस्तकला व संबंधित व्यवसाय कामगार', '8': 'प्लांट व यंत्र चालक आणि जुळारी', '9': 'प्राथमिक व्यवसाय' },
};

const LEVEL: Record<'en' | 'hi' | 'mr', Record<string, string>> = {
  en: {
    '1': 'Usually primary or middle school plus on-the-job learning.',
    '2': 'Usually Class 10-12, ITI or short vocational training.',
    '3': 'Usually a diploma or bachelor\'s degree.',
    '3-4': 'Usually a bachelor\'s degree or higher, plus experience.',
    '4': 'Usually a bachelor\'s or master\'s degree.',
  },
  hi: {
    '1': 'आमतौर पर प्राथमिक या माध्यमिक स्कूल और काम पर सीखना।',
    '2': 'आमतौर पर कक्षा 10-12, आईटीआई या छोटा व्यावसायिक प्रशिक्षण।',
    '3': 'आमतौर पर डिप्लोमा या स्नातक डिग्री।',
    '3-4': 'आमतौर पर स्नातक या उससे ऊपर की डिग्री और अनुभव।',
    '4': 'आमतौर पर स्नातक या स्नातकोत्तर डिग्री।',
  },
  mr: {
    '1': 'साधारणपणे प्राथमिक किंवा उच्च प्राथमिक शिक्षण व कामावर शिकणे.',
    '2': 'साधारणपणे इयत्ता 10-12, आयटीआय किंवा लघु व्यावसायिक प्रशिक्षण.',
    '3': 'साधारणपणे पदविका किंवा पदवी.',
    '3-4': 'साधारणपणे पदवी किंवा त्याहून अधिक, आणि अनुभव.',
    '4': 'साधारणपणे पदवी किंवा पदव्युत्तर पदवी.',
  },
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
      text: {
        en: { title, summary: `NCO-2015 code ${code}.` },
        hi: { ...loc(code).hi, summary: `NCO-2015 कोड ${code}।` },
        mr: { ...loc(code).mr, summary: `NCO-2015 कोड ${code}.` },
      },
    });
  }
  for (const [fid, f] of Object.entries(data.families)) {
    const id = ncoFamilyId(fid);
    const lv = data.skill[f.d];
    nodes.push({
      id, kind: 'family', next: kids.get(fid) ?? [],
      text: {
        en: {
          title: f.t,
          summary: `Job family ${fid} in "${f.gt}". ${data.divisions[f.d] ?? ''}.`,
          tips: `Typical education: ${LEVEL.en[lv] ?? ''} (broad guide based on ISCO-08 skill levels)`,
        },
        hi: {
          ...loc('F' + fid).hi,
          summary: `पेशा समूह ${fid} ("${f.gt}")। श्रेणी: ${DIV.hi[f.d] ?? ''}।`,
          tips: `सामान्य शिक्षा: ${LEVEL.hi[lv] ?? ''} (ISCO-08 कौशल स्तर पर आधारित मोटा अनुमान)`,
        },
        mr: {
          ...loc('F' + fid).mr,
          summary: `व्यवसाय गट ${fid} ("${f.gt}"). विभाग: ${DIV.mr[f.d] ?? ''}.`,
          tips: `सामान्य शिक्षण: ${LEVEL.mr[lv] ?? ''} (ISCO-08 कौशल्य स्तरावर आधारित ढोबळ अंदाज)`,
        },
      },
    });
    for (const field of f.f) (fieldEdges.get(field) ?? fieldEdges.set(field, []).get(field)!).push(id);
  }
  return { nodes, fieldEdges };
}

