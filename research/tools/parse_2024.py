"""Pull the year's course table out of each 2024-25 syllabus (pdftotext -layout / docx text).
Accepts a year only when the parsed rows add up exactly to the official 'Total' row.
Rows printed as 'A or B' (one marks/credits cell for several codes) become a choose-one group."""
import os as _os; ROOT = _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', '..'))
import re, json, glob, os
TOT = re.compile(r'^\s*Total\s*[=:]?\s*(\d{3,4})\s+(\d{2})\s*$', re.I)
TOT2 = re.compile(r'Total\s*[=:]?\s*(\d{3,4})\s+(\d{2})\s*$', re.I)
CODE = re.compile(r'^\s*(?:\d{1,2}\.\s+)?(\d{6,7})\b\s*(.*)$')
END = re.compile(r'^(.*?)\s+(\d{2,3})\s+(\d(?:\.\d)?)(?:\s+[A-Za-z][\w ]*)?\s*$')
res = {}
for f in sorted(glob.glob(ROOT + '/research/new2024/txt/*.txt')):
    name = os.path.basename(f)[:-4]
    L = open(f, errors='ignore').read().replace('\t', '    ').split('\n')
    ti = next((i for i, l in enumerate(L) if TOT2.search(l)), None)
    if ti is None: res[name] = {'error': 'no total'}; continue
    hi = next((i for i in range(ti, max(ti - 70, 0), -1) if re.search(r'(Course|Paper)\s+Title', L[i], re.I)), None)
    if hi is None: res[name] = {'error': 'no header'}; continue
    m = TOT2.search(L[ti]); total = [int(m.group(1)), int(m.group(2))]
    items, flags = [], []
    pend = []   # codes waiting for a marks/credits cell (an 'or' block)
    lastrow = None
    for l in L[hi + 1:ti]:
        s = l.strip()
        if not s or re.fullmatch(r'Code|Page \d+ of \d+|\d+', s, re.I): continue
        cm = CODE.match(l)
        if cm:
            code, rest = cm.group(1), cm.group(2)
            em = END.match(' ' + rest) if rest else None
            title = (em.group(1) if em else rest).strip()
            had_or = bool(re.search(r'\(or\)|\bor\s*$', title, re.I))
            title = re.sub(r'\(or\)|\bor\b\s*$', '', title, flags=re.I).strip()
            row = {'code': code, 'name': title, 'marks': int(em.group(2)) if em else None, 'credits': float(em.group(3)) if em else None}
            if had_or: row['or_after'] = True
            if items and re.match(r'^\s*or\b', rest or '', re.I): items[-1]['or_after'] = True
            items.append(row); lastrow = row; continue
        em = END.match(' ' + s)
        if em and lastrow is not None and lastrow['marks'] is None:
            t = re.sub(r'^\s*or\s*', '', em.group(1), flags=re.I).strip()
            if t: lastrow['name'] = (lastrow['name'] + ' ' + t).strip()
            lastrow['marks'] = int(em.group(2)); lastrow['credits'] = float(em.group(3)); continue
        if re.fullmatch(r'\(?or\)?', s, re.I):
            if lastrow is not None: lastrow['or_after'] = True
            continue
        if re.search(r'any\s+(two|three|one)|group|set\b|optional|either', s, re.I): flags.append(s); continue
        if re.search(r'^(core|allied|compulsory)\b.*courses?$', s, re.I): continue
        if re.fullmatch(r'(?:(?:Subject|Core|Courses?|Code|Type|Marks|Credits?)\s*)+', s, re.I): continue
        if lastrow is not None and not re.search(r'\d{2,3}\s+\d\s*$', s):
            t = re.sub(r'^\s*or\s+', '', s, flags=re.I)
            if re.match(r'^\s*or\s+', s, re.I): lastrow['or_after'] = True; lastrow.setdefault('alt_names', []).append(t); continue
            lastrow['name'] = (lastrow['name'] + ' ' + t).strip(); continue
        flags.append(s)
    # build choice groups: a row with marks, followed by rows without marks linked by 'or'
    out, i = [], 0
    while i < len(items):
        r = items[i]
        block = [r]; j = i + 1
        while j < len(items) and items[j]['marks'] is None and block[-1].get('or_after') and r['marks'] is not None:
            block.append(items[j]); j += 1
        if len(block) > 1 or r.get('alt_names'):
            names = []
            for b in block:
                names.append(b['name'])
            out.append({'choice': [{'code': b['code'], 'name': b['name']} for b in block], 'marks': r['marks'], 'credits': r['credits']})
        else:
            out.append(r)
        i = j
    sm = sum((x['marks'] or 0) for x in out); sc = sum((x['credits'] or 0) for x in out)
    ok = not flags and all(x['marks'] and x['credits'] for x in out) and [sm, sc] == total
    res[name] = {'items': out, 'total': total, 'flags': flags, 'ok': ok, 'sum': [sm, sc]}
json.dump(res, open(ROOT + '/research/new2024/parsed.json', 'w'), indent=1, ensure_ascii=False)
n = 0
for k, v in res.items():
    n += bool(v.get('ok'))
    print(('OK  ' if v.get('ok') else 'XX  ') + k[:60], v.get('total'), v.get('sum'), v.get('error') or '', ('flags:' + ' | '.join(v.get('flags', []))[:120]) if v.get('flags') else '')
print('ok', n, 'of', len(res))
