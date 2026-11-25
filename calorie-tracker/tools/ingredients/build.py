import pickle, re, json, sys
out = pickle.load(open('res.pkl', 'rb'))
CATS = ['meat','fish','dairy','veg','fruit','grain','bread','nuts','fat','snack','drink','meal','plant']
ML_NAMES = re.compile(r'^(Milk|Buttermilk|Kefir|Chocolate milk|Hot chocolate, made|Milkshake|Soup|Stock / broth|Coconut milk|Eggnog|Soy sauce|Vinegar|Fish sauce)', re.I)
DROP_UNIT = re.compile(r'\b(oz|cup|cups|fl oz|lb|pound|ounce|quart|pint|cubic inch|inch|NLEA|package \(.*oz\)|serving packet)\b', re.I)
COUNT_OK = re.compile(r'\b(slice|medium|large|small|extra large|piece|pieces|tbsp|tsp|egg|fruit|cookie|bar|patty|link|fillet|breast|leg|wing|drumstick|thigh|sandwich|burger|taco|roll|bun|bagel|muffin|leaves|leaf|stalk|spear|clove|head|ear|nut|kernel|strip|container|pie|cake|doughnut|biscuit|cracker|wafer|candy|piece|item|whole|serving|chop|steak|sausage|frank|cone|tortilla|pita|croissant|pancake|waffle|bowl|pouch|stick|shell|crust|wedge|floweret|sprout|berry|olive|date|fig|prune|apricot|plum|cherry|grape|carrot|potato|tomato|onion|pepper|banana|apple|orange|pear|peach|kiwi|mango|avocado|lemon|lime|clementine|tangerine|nectarine|square|bite|truffle|scoop|sundae|order|nugget|tender|enchilada|burrito|quesadilla|empanada|tamale|dumpling|roll|packet|envelope)\b', re.I)
def clean_portions(name, cat, p, ml):
    res = []; seen = set()
    for lab, g in p:
        if g <= 0: continue
        l = re.sub(r'\([^)]*\)', '', lab)            # parenthetical sizes
        l = re.sub(r'\s+', ' ', l).strip(' ,')
        l = l.replace('tablespoon', 'tbsp').replace('teaspoon', 'tsp')
        if DROP_UNIT.search(l): continue
        m = re.match(r'^([\d.]+)\s+(.*)$', l)
        if not m: continue
        amt, rest = float(m.group(1)), m.group(2).strip(' ,')
        if amt <= 0: continue
        if not rest or not COUNT_OK.search(rest): continue
        if re.search(r'tbsp|tsp', rest):
            if amt != 1: g = g / amt; amt = 1
            rest = 'tbsp' if 'tbsp' in rest else 'tsp'
        elif amt != 1:
            g = g / amt; amt = 1
        rest = re.sub(r'^(serving)\b.*', 'serving', rest)
        rest = re.sub(r', (yields|without|with|excluding|including|refuse|edible|meat only|bone).*$', '', rest)
        rest = re.sub(r'\b(without refuse|with refuse)\b', '', rest); rest = re.sub(r'^each ', '', rest)
        rest = re.sub(r'\s+', ' ', rest)[:28].strip(' ,')
        lab2 = f'1 {rest}'
        k = lab2.lower()
        if k in seen or g < 1 or g > 1500: continue
        seen.add(k); res.append((lab2, round(g)))
    # prefer the clearest labels first
    pri = lambda x: (0 if re.search(r'\b(medium|slice|piece|serving|egg|fillet|breast|patty|link)\b', x[0]) else 1 if re.search(r'large|small', x[0]) else 2 if re.search('tbsp|tsp', x[0]) else 1)
    res.sort(key=pri)
    return res[:3]
DRINK = {
  'beer': [('1 glass (250 ml)',250),('1 can (330 ml)',330),('1 pint (500 ml)',500)],
  'wine': [('1 glass (150 ml)',150),('1 bottle (750 ml)',750)],
  'spirit': [('1 shot (35 ml)',35)],
  'liqueur': [('1 shot (35 ml)',35)],
  'cocktail': [('1 glass (200 ml)',200)],
  'coffee': [('1 cup (200 ml)',200),('1 mug (300 ml)',300)],
  'espresso': [('1 shot (30 ml)',30)],
  'tea': [('1 cup (250 ml)',250)],
  'soft': [('1 glass (250 ml)',250),('1 can (330 ml)',330),('1 bottle (500 ml)',500)],
  'juice': [('1 glass (200 ml)',200),('1 small glass (150 ml)',150)],
  'milk': [('1 glass (250 ml)',250),('1 splash (30 ml)',30)],
  'soup': [('1 bowl (300 ml)',300),('1 cup (250 ml)',250)],
}
def drink_kind(n):
    n = n.lower()
    if n.startswith('beer') or 'malt liquor' in n or 'alcopop' in n: return 'beer'
    if n.startswith(('wine', 'sparkling wine', 'sake')): return 'wine'
    if n.startswith('spirits'): return 'spirit'
    if n.startswith('liqueur'): return 'liqueur'
    if n.startswith(('daiquiri', 'piña', 'whiskey sour', 'tequila', 'eggnog')): return 'cocktail'
    if n.startswith('espresso'): return 'espresso'
    if n.startswith(('coffee', 'iced coffee', 'iced mocha', 'hot chocolate, made')): return 'coffee'
    if n.startswith(('tea,', 'iced tea')): return 'tea'
    if 'juice' in n or n.startswith(('smoothie', 'coconut water')): return 'juice'
    if re.match(r'(milk|buttermilk|kefir|chocolate milk|soy milk|almond milk|rice milk|milkshake)', n): return 'milk'
    if n.startswith(('soup', 'stock')): return 'soup'
    return 'soft'
def default_portions(cat, name):
    n = name.lower()
    if cat in ('meat', 'fish', 'plant') and not re.search('bacon|salami|ham, sliced|deli|pepperoni|bits|jerky|pâté|caviar|roe', n): return [('1 portion (125 g)', 125)]
    if cat == 'grain':
        if re.search('cooked|fried rice', n): return [('1 portion (180 g)', 180)]
        if re.search('flour|bran|germ|breadcrumbs|tapioca', n): return [('1 tbsp', 8)]
        if re.search('flakes|cereal|granola|muesli|shredded|oats|porridge', n): return [('1 bowl (40 g)', 40)]
        return [('1 portion (75 g)', 75)]
    if cat == 'veg': return [('1 portion (100 g)', 100)]
    if cat == 'fruit': return [('1 portion (100 g)', 100)]
    if cat == 'nuts': return [('1 handful (25 g)', 25), ('1 tbsp', 15)]
    if cat == 'snack': return [('1 bag (25 g)', 25)] if re.search('crisps|chips|popcorn|pretzel|crackers|mix|sticks|peas|scratchings', n) else [('1 piece (10 g)', 10)]
    if cat == 'fat': return [('1 tbsp', 15)]
    if cat == 'meal': return [('1 portion (300 g)', 300)]
    if cat == 'dairy': return [('1 portion (125 g)', 125)]
    return []
# Meat, fish, dairy and bakery come from NEVO (nevo.py); these USDA foods stay because NEVO has no equivalent.
NEVO_CATS = {'meat', 'fish', 'dairy', 'bread'}
KEEP = {'Pepperoni', 'Beef jerky', 'Ghee / clarified butter', 'Evaporated milk', 'Frozen yoghurt', 'Bagel, plain', 'Bagel, multigrain',
        'Bagel, cinnamon raisin', 'English muffin', 'Naan', 'Chapati / roti', 'Tortilla, corn', 'Taco shells', 'Scone / biscuit',
        'Muffin, blueberry', 'Muffin, plain', 'Cinnamon roll'}
# USDA foods that NEVO also has: the NEVO version is kept, so each food appears once.
NEVO_DUPLICATES = {
  # drinks
  'Water', 'Sparkling water / club soda', 'Coffee, black', 'Iced coffee with milk, sweetened', 'Tea, black', 'Iced tea, sweetened', 'Iced tea, diet',
  'Cola', 'Cola, caffeine-free', 'Cola, diet / zero', 'Soft drink, diet (non-cola)', 'Energy drink', 'Energy drink, sugar-free',
  'Sports drink / electrolyte drink', 'Fruit squash / cordial (prepared)', 'Orange juice', 'Orange juice, light', 'Apple juice', 'Grape juice', 'Pineapple juice',
  'Grapefruit juice', 'Tomato juice', 'Vegetable juice', 'Fruit juice drink', 'Smoothie, fruit', 'Coconut water', 'Soy milk',
  'Soy milk, unsweetened / light', 'Almond milk, unsweetened', 'Almond milk, sweetened', 'Rice milk', 'Beer, regular', 'Beer, strong / higher alcohol',
  'Beer, alcohol-free', 'Hard lemonade / alcopop', 'Wine, red', 'Wine, white', 'Wine, rosé', 'Wine, alcohol-free', 'Spirits (vodka, gin, rum, whisky), 40%',
  'Liqueur, cream',
  # oils, fats, sauces, spreads, sugar
  'Olive oil', 'Sunflower oil', 'Rapeseed / canola oil', 'Vegetable oil', 'Coconut oil', 'Sesame oil', 'Peanut oil', 'Flaxseed oil',
  'Margarine, 80% fat', 'Margarine / spread, 40% fat', 'Margarine / spread, 35% fat (light)', 'Butter, light', 'Lard', 'Beef fat / dripping',
  'Mayonnaise', 'Mayonnaise, light', 'Mayonnaise, low calorie', 'Salad cream / coleslaw dressing', 'Honey mustard dressing', 'Vinaigrette (oil and vinegar)',
  'Ketchup', 'Barbecue sauce', 'Soy sauce', 'Teriyaki sauce', 'Sweet and sour sauce', 'Pesto', 'Pasta sauce, tomato / marinara', 'Cheese sauce',
  'White sauce / béchamel', 'Peanut / satay sauce', 'Salsa', 'Stock / broth, chicken', 'Stock / broth, beef', 'Stock / broth, vegetable',
  'Coconut milk, canned', 'Honey', 'Jam', 'Jam, reduced sugar', 'Marmalade', 'Sugar', 'Sugar, brown', 'Icing / powdered sugar', 'Maple syrup',
  'Golden syrup / corn syrup', 'Caramel sauce', 'Marzipan / almond paste', 'Peanut butter, smooth', 'Peanut butter, crunchy', 'Peanut butter, reduced fat',
  'Hummus', 'Chocolate hazelnut spread', 'Tahini',
  # grains and potatoes
  'Rice, white, dry', 'Rice, white, cooked', 'Rice, brown, dry', 'Rice, brown, cooked', 'Pasta, dry', 'Pasta, cooked', 'Pasta, wholewheat, dry',
  'Pasta, wholewheat, cooked', 'Pasta, fresh, cooked', 'Egg noodles, cooked', 'Instant noodles, dry', 'Couscous, dry', 'Couscous, cooked', 'Bulgur, dry',
  'Bulgur, cooked', 'Quinoa, dry', 'Quinoa, cooked', 'Pearl barley, dry', 'Buckwheat, dry', 'Millet, cooked', 'Semolina', 'Oats / rolled oats, dry',
  'Oat bran', 'Wheat bran', 'Wheat germ', 'Corn flakes', 'Bran flakes', 'Granola', 'Muesli with fruit and nuts', 'Flour, wheat, plain',
  'Flour, wheat, self-raising', 'Flour, wholewheat', 'Flour, rye', 'Flour, spelt', 'Flour, rice', 'Flour, corn / cornflour (starch)', 'Flour, buckwheat',
  'Flour, oat', 'Breadcrumbs', 'Tapioca, dry', 'Potatoes, raw', 'Potatoes, boiled (peeled)', 'Potatoes, boiled in skin', 'Potatoes, mashed with milk and butter',
  'Potatoes, mashed with milk', 'Mashed potato, instant (prepared)', 'Chips / French fries, oven-baked', 'Chips / French fries, frozen (unprepared)',
  'Sweet potato, raw', 'French fries, fast food', 'French fries, restaurant',
  # plant-based
  'Tofu, firm', 'Tempeh', 'Veggie burger', 'Vegetarian sausage', 'Vegetarian meatballs', 'Vegetarian nuggets, breaded', 'Vegetarian bacon',
  # snacks and sweets
  'Crisps / potato chips', 'Crisps, lightly salted', 'Crisps, salt and vinegar / flavoured', 'Crisps, reduced fat', 'Crisps, baked', 'Potato sticks',
  'Tortilla chips', 'Tortilla chips, nacho cheese', 'Popcorn, air-popped', 'Popcorn, oil-popped / salted', 'Pretzels', 'Prawn crackers',
  'Chocolate, milk', 'Chocolate, dark (45-59%)', 'Chocolate, white', 'Chocolate, milk with nuts', 'Chocolate, milk with rice crisps',
  'Chocolate bar, caramel and nougat', 'Chocolate bar, peanut caramel nougat', 'Chocolate bar, caramel biscuit', 'Chocolate bar, wafer',
  'Chocolate bar, coconut', 'Chocolate candies, sugar-coated', 'Chocolate candies, peanut', 'Chocolate mousse', 'Fudge', 'Toffee', 'Nougat',
  'Marshmallows', 'Gummy sweets / wine gums', 'Fruit chews (Skittles type)', 'Chewing gum', 'Chewing gum, sugar-free', 'Sorbet / sherbet',
  'Ice lolly / water ice', 'Jelly / gelatin dessert',
  # meals
  'Pizza, cheese (margherita)', 'Pizza, frozen, pepperoni', 'Cheeseburger', 'Chicken nuggets / tenders, fast food', 'Coleslaw', 'Potato salad',
  'Taco, beef, soft', 'Burrito, beef and bean', 'Lasagne with meat', 'Lasagne with meat, frozen', 'Lasagne, vegetable', 'Spaghetti bolognese',
  'Chili con carne with beans', 'Chili con carne, restaurant', 'Spring roll / egg roll', 'Soup, pea with ham', 'Soup, vegetable', 'Soup, chicken noodle',
  # same USDA food listed twice under another name
  'Cherry tomatoes', 'Chinese, fried rice',
}
# Liquids are measured in ml: USDA gives kcal per 100 g, converted with a typical density (g/ml).
def usda_density(cat, name):
    n = name.lower()
    if cat == 'fat' and ' oil' in f' {n}' and not n.startswith(('mayonnaise', 'salad')): return 0.92
    if n.startswith('soy sauce'): return 1.15
    if n.startswith('fish sauce'): return 1.20
    if n.startswith('vinegar'): return 1.01
    if n.startswith(('soup', 'eggnog')): return 1.02 if n.startswith('soup') else 1.03
    if n.startswith('stock /'): return 1.00
    k = drink_kind(name)
    return {'beer': 1.01, 'wine': 0.99, 'spirit': 0.95, 'liqueur': 1.08, 'cocktail': 1.03, 'coffee': 1.00, 'espresso': 1.00, 'tea': 1.00,
            'juice': 1.04, 'milk': 1.03, 'soup': 1.02}.get(k, 1.00 if re.search(r'water|diet|sugar-free|zero', n) else 1.04)
rows = []
for cat, name, h in out:
    if (cat in NEVO_CATS and name not in KEEP) or name in NEVO_DUPLICATES: continue
    if any(r[0] == h['id'] for r in rows): continue  # one entry per USDA food
    ml = cat == 'drink' or bool(ML_NAMES.match(name))
    if ml and not name.lower().startswith(('soy sauce', 'vinegar', 'fish sauce', 'coconut milk', 'hot chocolate powder', 'milk powder')):
        por = DRINK[drink_kind(name)]
    else:
        por = clean_portions(name, cat, h['p'], ml)
    if not por: por = default_portions(cat, name)
    if name.lower().startswith(('soy sauce', 'vinegar', 'fish sauce')): por = [('1 tbsp', 16 if 'soy' in name.lower() else 15)]
    if 'milk powder' in name.lower() or 'hot chocolate powder' in name.lower(): ml = False
    if cat == 'fat' and usda_density(cat, name) == 0.92: ml, por = True, [('1 tbsp (15 ml)', 15)]  # oils
    kcal = round(h['k'] * usda_density(cat, name)) if ml else round(h['k'])
    rows.append([h['id'], name, CATS.index(cat), kcal, 1 if ml else 0, '|'.join(f'{l}:{g}' for l, g in por)])
json.dump(rows, open('rows.json', 'w'), ensure_ascii=False)
s = json.dumps(rows, ensure_ascii=False, separators=(',', ':'))
print(len(rows), 'rows', len(s), 'bytes', sum(1 for r in rows if not r[5]), 'without portions')
if '-s' in sys.argv:
    import random; random.seed(3)
    for r in random.sample(rows, 60): print(r[1][:34].ljust(34), r[3], r[5][:90])
