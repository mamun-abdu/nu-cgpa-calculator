import os as _os; ROOT = _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', '..'))
import docx, glob, json, os, re, sys
out = {}
for path in sorted(glob.glob(ROOT + '/research/hons1314/docx/y*/*.docx')):
    y = path.split('/')[-2]; name = os.path.basename(path)[:-5]
    d = docx.Document(path)
    tabs = []
    for t in d.tables:
        rows = []
        for r in t.rows:
            cells = []
            prev = None
            for c in r.cells:
                if prev is not None and c._tc is prev: continue
                prev = c._tc
                cells.append(re.sub(r'\s+', ' ', c.text).strip())
            rows.append(cells)
        head = ' '.join(' '.join(r) for r in rows[:2]).lower()
        if 'credit' in head:
            tabs.append(rows)
    out.setdefault(name, {})[y] = tabs
json.dump(out, open(ROOT + '/research/hons1314/tables.json','w'), ensure_ascii=False, indent=1)
for k, v in out.items():
    print(k, {y: [len(t) for t in v[y]] for y in v})

# Masters (Final) tables
mout = {}
for p in sorted(glob.glob(ROOT + '/research/masters/docx/*.docx')):
    d = docx.Document(p); tabs = []
    for t in d.tables:
        rows = []
        for r in t.rows:
            cells = []; prev = None
            for c in r.cells:
                if prev is not None and c._tc is prev: continue
                prev = c._tc; cells.append(re.sub(r'\s+', ' ', c.text).strip())
            rows.append(cells)
        if 'credit' in ' '.join(' '.join(r) for r in rows[:3]).lower(): tabs.append(rows)
    mout[os.path.basename(p)[:-5]] = tabs
json.dump(mout, open(ROOT + '/research/masters/tables.json', 'w'), ensure_ascii=False, indent=1)
