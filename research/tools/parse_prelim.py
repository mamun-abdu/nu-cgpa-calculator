"""Reads the course table at the top of each Preliminary to Masters syllabus PDF (pdftotext -layout)
and writes research/prelim/parsed.json: code, title on the code line, credits cell, and the
official 'Total' row. build_data.py then fixes split titles, adds the 'or'/'any two' groups,
and refuses any department whose rows don't add up to that Total."""
import os, re, json, glob
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CODE = re.compile(r'^\s*(4\d{5})\b\s*(.*?)\s*$')
CRED = re.compile(r'^(.*?)\s+(\d(?:\.\d)?(?:\s*\+\s*\d)?(?:\s*=\s*\d)?)\s*$')
TOTAL = re.compile(r'(?:Total\s*=?|†gvU)\s*(\d{2})\s*$')
res = {}
for f in sorted(glob.glob(ROOT + '/research/prelim/txt/*.txt')):
    name = os.path.basename(f)[:-4]
    L = open(f, errors='ignore').read().split('\n')
    s = next(i for i, l in enumerate(L) if CODE.match(l))
    rows, total = [], None
    for l in L[s:s + 80]:
        if re.search(r'Detailed Syllab|Paper Code\s*:|Course Code\s*:|welq †KvW', l): break
        m = TOTAL.search(l)
        if m: total = int(m.group(1)); break
        cm = CODE.match(l)
        if not cm: continue
        rest = cm.group(2); cr = None
        em = CRED.match(' ' + rest)
        if em: rest, cr = em.group(1).strip(), em.group(2)
        elif re.fullmatch(r'\d', rest): rest, cr = '', rest
        val = eval(cr.split('=')[-1]) if cr else None   # "2+2" or "2+2 = 4" -> 4
        rows.append({'code': cm.group(1), 'title': rest, 'credits': val, 'cell': cr})
    if total is None:  # English prints the total without the word "Total"
        for l in L[s:s + 40]:
            m = re.fullmatch(r'\s+(\d{2})\s*', l)
            if m and int(m.group(1)) >= 30: total = int(m.group(1)); break
    res[name] = {'rows': rows, 'total': total}
json.dump(res, open(ROOT + '/research/prelim/parsed.json', 'w'), indent=1, ensure_ascii=False)
for k, v in res.items():
    print(k, v['total'], sum(r['credits'] or 0 for r in v['rows']), len(v['rows']))
    for r in v['rows']: print('   ', r['code'], r['credits'], r['title'][:70])
