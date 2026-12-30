"""Regenerate data/nco.json from tmp/nco.json (parsed from the official NCO-2015 Vol I PDF).
Run: python scripts/build_nco.py   (see scripts/README-nco.md)
"""
import json, re, sys

src = json.load(open('tmp/nco.json', encoding='utf8'))
fam_to_fields = json.load(open('data/nco-map.json', encoding='utf8'))['groups']

DIV = {
    '1': 'Managers', '2': 'Professionals', '3': 'Technicians and Associate Professionals',
    '4': 'Clerical Support Workers', '5': 'Service and Sales Workers',
    '6': 'Skilled Agricultural, Forestry and Fishery Workers', '7': 'Craft and Related Trades Workers',
    '8': 'Plant and Machine Operators and Assemblers', '9': 'Elementary Occupations',
}
# ISCO-08 skill level by NCO division (broad guide only)
SKILL = {'1': '3-4', '2': '4', '3': '3', '4': '2', '5': '2', '6': '2', '7': '2', '8': '2', '9': '1'}


def clean(t):
    t = re.sub(r'\s+', ' ', t).strip().strip('/').strip()
    return t


occs = [o for o in src['occupations'] if not o['code'].endswith('9900')]
used = {o['family'] for o in occs}
families = {}
for fid, f in src['families'].items():
    if fid not in used:
        continue
    g = f['grp']
    if g not in fam_to_fields:
        sys.exit(f'group {g} missing in data/nco-map.json')
    families[fid] = {'t': clean(f['title']), 'g': g, 'gt': clean(src['groups'][g]['title']), 'd': f['div'], 'f': fam_to_fields[g]}

out = {
    'source': 'National Classification of Occupations 2015 (NCO-2015), Directorate General of Employment, Ministry of Labour & Employment, Govt of India. https://www.ncs.gov.in',
    'divisions': DIV,
    'skill': SKILL,
    'families': families,
    'occupations': [[o['code'], clean(o['title']), o['family']] for o in occs if o['title'].strip()],
}
json.dump(out, open('data/nco.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('families', len(families), 'occupations', len(out['occupations']))
