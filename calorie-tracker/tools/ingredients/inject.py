# Replaces the ING_DATA block in calorie-tracker.html with the rows from rows.json.
import json, re, sys
html = sys.argv[1] if len(sys.argv) > 1 else '../../calorie-tracker.html'
rows = json.load(open('rows.json'))
lines = ',\n'.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows)
s = open(html).read()
s, n = re.subn(r'const ING_DATA = \[\n.*?\n\];', lambda m: f'const ING_DATA = [\n{lines}\n];', s, flags=re.S)
assert n == 1, 'ING_DATA block not found'
open(html, 'w').write(s)
print(len(rows), 'ingredients written')
