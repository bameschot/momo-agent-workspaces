import csv, json, sys
R = sys.argv[1]
foods = {r['fdc_id']: r for r in csv.DictReader(open(R + '/food.csv'))}
kcal = {}
for r in csv.DictReader(open(R + '/food_nutrient.csv')):
    if r['nutrient_id'] == '1008': kcal[r['fdc_id']] = float(r['amount'])
units = {r['id']: r['name'] for r in csv.DictReader(open(R + '/measure_unit.csv'))}
por = {}
for r in csv.DictReader(open(R + '/food_portion.csv')):
    u = units.get(r['measure_unit_id'], '')
    lab = ' '.join(x for x in [r['amount'], '' if u == 'undetermined' else u, r['modifier']] if x).strip()
    por.setdefault(r['fdc_id'], []).append([lab, float(r['gram_weight'])])
out = []
for i, f in foods.items():
    if i not in kcal: continue
    out.append({'id': int(i), 'cat': int(f['food_category_id']), 'd': f['description'], 'k': kcal[i], 'p': por.get(i, [])})
json.dump(out, open(sys.argv[2], 'w'))
with open(sys.argv[3], 'w') as t:
    for o in sorted(out, key=lambda o: (o['cat'], o['d'])): t.write(f"{o['id']}\t{o['cat']}\t{o['k']:g}\t{o['d']}\n")
print(len(out))
