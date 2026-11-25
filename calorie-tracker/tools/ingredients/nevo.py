# Extracts Dutch mixed dishes, soups and savoury snacks from the NEVO-online dataset
# (RIVM) and writes them into calorie-tracker.html as NEVO_DATA.
#
#   python3 nevo.py <path to NEVO2025_v9.0.csv> [../../calorie-tracker.html]
#
# Only the code, English name, Dutch name, synonym and kcal per 100 g are taken, unchanged.
# Portion sizes are NOT part of NEVO: they are estimates added by this app (PORTIONS below).
# The NEVO file itself is not stored in this repository; download it from RIVM:
# https://www.rivm.nl/nederlands-voedingsstoffenbestand/gebruik-nevo-online/download-bestand
import csv, json, re, sys

GROUPS = {'Samengestelde gerechten': 'meal', 'Soepen': 'meal', 'Hartige snacks en zoutjes': 'snack'}
SKIP = {372, 1278, 1279, 1770, 2054}  # baby and toddler meals
CATS = ['meat', 'fish', 'dairy', 'veg', 'fruit', 'grain', 'bread', 'nuts', 'fat', 'snack', 'drink', 'meal', 'plant']

def P(*items): return '|'.join(f'{l}:{g}' for l, g in items)
PLATE = P(('1 plate (≈350 g)', 350), ('1 small plate (≈250 g)', 250))
BOWL = P(('1 bowl (≈250 g)', 250), ('1 cup (≈150 g)', 150))
BAG = P(('1 bag (≈25 g)', 25), ('1 handful (≈15 g)', 15))
PORTIONS = {
  577: P(('1 portion (≈150 g)', 150)), 865: P(('1 portion (≈250 g)', 250)), 893: P(('1 portion (≈250 g)', 250)),
  1493: P(('1 slice (≈150 g)', 150)), 1533: P(('1 slice (≈150 g)', 150)), 5398: P(('1 slice (≈150 g)', 150)),
  2942: P(('1 pizza (≈350 g)', 350), ('½ pizza (≈175 g)', 175)), 2943: P(('1 pizza (≈350 g)', 350), ('½ pizza (≈175 g)', 175)),
  2944: P(('1 pizza (≈350 g)', 350), ('½ pizza (≈175 g)', 175)), 2945: P(('1 pizza (≈350 g)', 350), ('½ pizza (≈175 g)', 175)),
  2946: P(('1 pizza (≈350 g)', 350), ('½ pizza (≈175 g)', 175)), 5432: P(('1 pizza (≈400 g)', 400), ('1 slice (≈65 g)', 65)),
  5437: P(('1 pizza (≈400 g)', 400), ('1 slice (≈65 g)', 65)), 3042: P(('1 Turkish pizza (≈150 g)', 150)),
  2948: P(('1 tub (≈250 g)', 250)), 2949: P(('1 tub (≈250 g)', 250)), 2950: P(('1 tub (≈250 g)', 250)), 5533: P(('1 portion (≈150 g)', 150)),
  3349: P(('1 portion (≈150 g)', 150)), 5530: P(('1 portion (≈150 g)', 150)), 2319: P(('1 portion (≈150 g)', 150)),
  2318: P(('1 roti (≈250 g)', 250)), 2859: P(('1 pancake (≈150 g)', 150)), 2862: P(('1 pancake (≈150 g)', 150)), 5382: P(('1 pancake (≈150 g)', 150)),
  5244: P(('1 portion (≈200 g)', 200)), 5321: P(('1 omelette, 2 eggs (≈120 g)', 120)), 5322: P(('1 omelette (≈150 g)', 150)),
  5323: P(('1 slice (≈150 g)', 150)), 5324: P(('1 slice (≈150 g)', 150)), 5337: P(('1 pepper (≈250 g)', 250)),
  5341: P(('1 skewer (≈150 g)', 150)), 5352: P(('1 roll (≈200 g)', 200)), 5354: P(('1 tosti (≈110 g)', 110)), 5534: P(('1 tosti (≈110 g)', 110)),
  5355: P(('1 burger (≈220 g)', 220)), 5460: P(('1 burger (≈120 g)', 120)), 5358: P(('1 bowl (≈250 g)', 250)),
  5360: P(('1 piece (≈30 g)', 30), ('8 pieces (≈240 g)', 240)), 5363: P(('1 wrap (≈200 g)', 200)), 5378: P(('1 slice (≈70 g)', 70)),
  5386: P(('1 bowl (≈300 g)', 300)), 5394: P(('1 portion (≈250 g)', 250)), 5395: P(('1 portion (≈250 g)', 250)),
  5396: P(('1 tray (≈450 g)', 450)), 5456: P(('1 taco (≈100 g)', 100)), 5457: P(('1 burrito (≈250 g)', 250)),
  5532: P(('1 bowl (≈300 g)', 300)), 3202: P(('1 plate (≈300 g)', 300)),
  # soups
  1528: P(('1 cup (≈200 g)', 200)), 3192: P(('1 cup (≈200 g)', 200)), 2932: P(('1 cup (≈175 g)', 175)), 5499: P(('1 tbsp (≈15 g)', 15)),
  # savoury snacks
  266: P(('1 roll (≈80 g)', 80)), 843: P(('1 roll (≈100 g)', 100)), 901: P(('1 roll (≈100 g)', 100)), 3373: P(('1 roll (≈100 g)', 100)),
  322: P(('1 frikandel (≈70 g)', 70)), 2362: P(('1 frikandel (≈70 g)', 70)), 5356: P(('1 portion (≈120 g)', 120)),
  326: P(('1 kroket (≈70 g)', 70)), 944: P(('1 kroket (≈70 g)', 70)), 2548: P(('1 kroket (≈70 g)', 70)), 3367: P(('1 kroket (≈70 g)', 70)),
  5557: P(('1 kroket (≈70 g)', 70)), 943: P(('1 bitterbal (≈20 g)', 20)), 3371: P(('1 bitterbal (≈20 g)', 20)), 5560: P(('1 bitterbal (≈20 g)', 20)),
  369: P(('1 spring roll (≈150 g)', 150)), 2549: P(('1 spring roll (≈150 g)', 150)), 609: P(('1 piece (≈90 g)', 90)), 3363: P(('1 piece (≈90 g)', 90)),
  610: P(('1 piece (≈90 g)', 90)), 2547: P(('1 piece (≈90 g)', 90)), 1488: P(('1 piece (≈75 g)', 75)), 3075: P(('1 piece (≈75 g)', 75)),
  1506: P(('1 piece (≈15 g)', 15)), 1643: P(('1 nugget (≈20 g)', 20)), 1644: P(('1 nugget (≈20 g)', 20)), 5555: P(('1 nugget (≈20 g)', 20)),
  2552: P(('1 piece (≈80 g)', 80)), 5183: P(('1 piece (≈80 g)', 80)), 2553: P(('1 piece (≈80 g)', 80)), 2555: P(('1 viandel (≈75 g)', 75)),
  2617: P(('1 bapao (≈100 g)', 100)), 2619: P(('1 piece (≈100 g)', 100)), 5182: P(('1 piece (≈100 g)', 100)), 3072: P(('1 piece (≈40 g)', 40)),
  5257: P(('1 piece (≈20 g)', 20)), 1369: P(('1 handful (≈25 g)', 25)), 5498: P(('1 tbsp (≈10 g)', 10)), 5559: P(('1 piece (≈15 g)', 15)),
  264: P(('1 biscuit (≈5 g)', 5), ('1 bag (≈25 g)', 25)), 2527: P(('1 biscuit (≈5 g)', 5), ('1 bag (≈25 g)', 25)),
  1699: P(('1 biscuit (≈5 g)', 5), ('1 bag (≈25 g)', 25)),
}

src = sys.argv[1]
html = sys.argv[2] if len(sys.argv) > 2 else '../../calorie-tracker.html'
rows = list(csv.DictReader(open(src, encoding='utf-8'), delimiter='|'))
version = rows[0]['NEVO-versie/NEVO-version'].strip()
out = []
for r in rows:
    g, code = r['Voedingsmiddelgroep'].strip(), int(r['NEVO-code'])
    if g not in GROUPS or code in SKIP: continue
    assert r['Hoeveelheid/Quantity'].strip() == 'per 100g', (code, r['Hoeveelheid/Quantity'])
    kcal = int(r['ENERCC (kcal)'])
    group = r['Voedingsmiddelgroep'].strip()
    por = PORTIONS.get(code) or (BOWL if group == 'Soepen' else PLATE if GROUPS[g] == 'meal' else BAG)
    out.append([code, r['Engelse naam/Food name'].strip(), r['Voedingsmiddelnaam/Dutch food name'].strip(), r['Synoniem'].strip(),
                CATS.index(GROUPS[g]), kcal, por])
out.sort(key=lambda x: x[1].lower())
lines = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out)
s = open(html, encoding='utf-8').read()
block = f'const NEVO_DATA = [\n{lines}\n];'
s, n = re.subn(r'const NEVO_DATA = \[\n.*?\n\];', lambda m: block, s, flags=re.S)
assert n == 1, 'NEVO_DATA block not found'
open(html, 'w', encoding='utf-8').write(s)
print(len(out), 'NEVO foods written from', version)
