import os as _os; ROOT = _os.path.abspath(_os.path.join(_os.path.dirname(__file__), '..', '..'))
import json, re
d=json.load(open(ROOT + '/research/hons1314/tables.json'))
res={}; flagged=[]
for k in sorted(d):
  for y in sorted(d[k]):
    t=d[k][y][0]
    courses=[]; total=None; issues=[]
    for r in t:
      line=' | '.join(r)
      if re.search(r'paper code|course code', line, re.I) and len(courses)==0: continue
      m=None
      if re.search(r'total', line, re.I):
        nums=[int(x) for x in re.findall(r'\b\d{2,4}\b', line)]
        total=nums[-2:] if len(nums)>=2 else nums; continue
      if len(r)==4 and re.fullmatch(r'\d{6}', r[0]) and re.fullmatch(r'\d{2,3}', r[2]) and re.fullmatch(r'\d', r[3]) and ' or ' not in (' '+r[1]+' ').lower():
        courses.append({'code':r[0],'name':r[1],'marks':int(r[2]),'credits':int(r[3])})
      elif re.sub(r'[\s|]','',line)=='' : continue
      else: issues.append(line)
    sm=sum(c['marks'] for c in courses); sc=sum(c['credits'] for c in courses)
    ok = not issues and total and len(total)==2 and total==[sm,sc]
    res[f'{k}|{y}']={'courses':courses,'total':total,'issues':issues,'ok':bool(ok)}
    if not ok: flagged.append(k+' '+y)
json.dump(res,open(ROOT + '/research/hons1314/parsed.json','w'),ensure_ascii=False,indent=1)
print(len(res),'ok',sum(v['ok'] for v in res.values())); print('\n'.join(flagged))
