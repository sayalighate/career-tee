import re, json, sys
lines = open('nco1.pdf.txt', encoding='utf8').read().split('\n')
code_re = re.compile(r'^\s*(\d{4}\.\d{4})\s+(.*)$')
end04 = re.compile(r'^(.*?)\s*(\d{4}\.\d{2})\s*$')
div_re = re.compile(r'^Division\s+(\d)\s+(.+?)\s*$')
sub_re = re.compile(r'^(\d{2})\s+([A-Z].+?)\s*$')
grp_re = re.compile(r'^Group\s+(\d{3})\s+(.+?)\s*$')
fam_re = re.compile(r'^Family\s+(\d{4})\s+(.+?)\s*$')

divs, subs, grps, fams, occs = {}, {}, {}, {}, []
cur = {'div': None, 'sub': None, 'grp': None, 'fam': None}
pending = None  # [code, title_parts]
in_table = False

def flush(parts_end=None):
    global pending
    if pending:
        title = ' '.join(pending[1]).strip()
        title = re.sub(r'\s+', ' ', title)
        occs.append({'code': pending[0], 'title': title, 'family': cur['fam']})
        pending = None

for raw in lines:
    s = raw.strip()
    if not s or s.startswith('National Classification of Occupations') or s.startswith('VOLUME I') or s in ('NCO 2015 NCO 2004', 'Sub-', 'Division'):
        continue
    if '\f' in raw:
        s = s.replace('\f', '').strip()
    m = div_re.match(s)
    if m:
        flush(); in_table = True
        cur['div'] = m.group(1); divs[m.group(1)] = m.group(2); continue
    if not in_table:
        continue
    m = grp_re.match(s)
    if m:
        flush(); cur['grp'] = m.group(1); grps[m.group(1)] = {'title': m.group(2), 'sub': cur['sub'], 'div': cur['div']}; continue
    m = fam_re.match(s)
    if m:
        flush(); cur['fam'] = m.group(1); fams[m.group(1)] = {'title': m.group(2), 'grp': cur['grp'], 'sub': cur['sub'], 'div': cur['div']}; continue
    m = code_re.match(raw)
    if m:
        flush()
        rest = m.group(2).strip()
        e = end04.match(rest)
        if e:
            occs.append({'code': m.group(1), 'title': re.sub(r'\s+', ' ', e.group(1)).strip(), 'family': cur['fam']})
        else:
            pending = [m.group(1), [rest]]
        continue
    m = sub_re.match(s)
    if m and len(s) < 120 and cur['div'] and m.group(1)[0] == cur['div']:
        flush(); cur['sub'] = m.group(1); subs[m.group(1)] = m.group(2); continue
    if pending:
        e = end04.match(s)
        if e:
            if e.group(1): pending[1].append(e.group(1))
            flush()
        else:
            pending[1].append(s)
flush()

# de-dup by code, drop empties
seen = {}
for o in occs:
    if o['family'] and o['title'] and o['code'] not in seen:
        seen[o['code']] = o
occs = list(seen.values())
print('divs', len(divs), 'subs', len(subs), 'grps', len(grps), 'fams', len(fams), 'occs', len(occs))
other = [o for o in occs if o['title'].lower().endswith(', other') or o['code'].endswith('9900')]
print('catch-all', len(other))
json.dump({'divisions': divs, 'subdivisions': subs, 'groups': grps, 'families': fams, 'occupations': occs}, open('nco.json', 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for o in occs[:5] + occs[1500:1505] + occs[-5:]: print(o)

