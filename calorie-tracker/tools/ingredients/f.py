import sys, re, json
F = json.load(open('foods.json'))
# usage: f.py "regex1" "regex2" ... [-c cats] [-n max]
args = sys.argv[1:]; cats=None; mx=12
if '-c' in args: i=args.index('-c'); cats=set(map(int,args[i+1].split(','))); del args[i:i+2]
if '-n' in args: i=args.index('-n'); mx=int(args[i+1]); del args[i:i+2]
for pat in args:
    r = re.compile(pat, re.I); hits=[f for f in F if r.search(f['d']) and (not cats or f['cat'] in cats)]
    print(f'## {pat} ({len(hits)})')
    for f in hits[:mx]: print(f"{f['id']} {f['k']:g} {f['d'][:95]}")
