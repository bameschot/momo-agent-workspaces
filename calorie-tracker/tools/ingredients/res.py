import sys, re, json
F = json.load(open('foods.json'))
out=[]; cat=None; miss=0
for fn in [a for a in sys.argv[1:] if not a.startswith('-')]:
  for line in open(fn):
    line=line.rstrip('\n')
    if not line.strip(): continue
    if line.startswith('#'): cat=line[1:].strip(); continue
    parts=line.split('|'); name=parts[0]; pats=[p for p in parts[1:] if p and '=' not in p[:0]]
    hit=None
    for p in pats:
        if p.startswith('@'): hs=[f for f in F if f['id']==int(p[1:])]
        else: r=re.compile(p, re.I); hs=[f for f in F if r.search(f['d']) and f['cat'] not in (3,24,26,27) and not re.search(r"[A-Z]{3,}", f["d"].replace("USDA",""))]
        if hs: hit=min(hs, key=lambda f: len(f['d'])); break
    if not hit: print('MISS', name); miss+=1; continue
    out.append((cat,name,hit))
print('ok', len(out), 'miss', miss)
if '-q' not in sys.argv:
    for c,n,h in out: print(f"{n[:38]:38} {h['k']:5g} {h['d'][:80]}")

import pickle; pickle.dump(out, open('res.pkl','wb'))
