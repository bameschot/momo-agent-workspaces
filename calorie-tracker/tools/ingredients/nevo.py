# Extracts foods from the NEVO-online dataset (RIVM) and writes them into
# calorie-tracker.html as NEVO_DATA: mixed dishes, soups and savoury snacks, plus meat,
# cold cuts, fish, milk products, cheese, eggs, butter, bread, cakes and biscuits, sugar,
# sweets and sweet spreads, savoury sauces and spreads, meat and dairy substitutes, fats,
# drinks, potatoes, and grains and cereals (the first groups replace the USDA foods in the meat, fish, dairy and bakery categories).
#
#   python3 nevo.py <path to NEVO2025_v9.0.csv> [../../calorie-tracker.html]
#
# Only the code, English name, Dutch name, synonym and kcal per 100 g are taken, unchanged.
# Portion sizes are NOT part of NEVO: they are estimates added by this app (PORTIONS below).
# The NEVO file itself is not stored in this repository; download it from RIVM:
# https://www.rivm.nl/nederlands-voedingsstoffenbestand/gebruik-nevo-online/download-bestand
import csv, json, re, sys

GROUPS = {'Samengestelde gerechten': 'meal', 'Soepen': 'meal', 'Hartige snacks en zoutjes': 'snack',
          'Vlees en gevogelte': 'meat', 'Vleeswaren': 'meat', 'Vis, schaal- en schelpdieren': 'fish',
          'Melk en melkproducten': 'dairy', 'Kaas': 'dairy', 'Eieren': 'dairy', 'Brood': 'bread', 'Gebak en koek': 'bread',
          'Suiker, snoep, zoet beleg en zoete sauzen': 'sweet', 'Hartige sauzen': 'sauce', 'Hartig broodbeleg': 'spread',
          'Vleesvervangers en zuivelvervangers': 'plant', 'Vetten en oliën': 'fats', 'Niet-alcoholische dranken': 'drink',
          'Alcoholische dranken': 'alcohol', 'Aardappelen en knolgewassen': 'potato', 'Graanproducten en meelsoorten': 'grain'}
APP_CAT = {'sauce': 'fat', 'spread': 'fat', 'fats': 'fat', 'alcohol': 'drink', 'potato': 'veg'}  # rule group -> app category  # 'sweet' splits into spreads ('fat') and sweets ('snack')
SWEET_SPREAD = re.compile(r'^Sugar|Syrup|Honey|^Jam|Spread|[Ss]pread|sprinkles|flakes|Marmalade|^Sauce|Icing|Cane sugar|Fructose|glucose|Sweetener|Aniseed comfits|Ginger stem|Chocolate butter')
SKIP = {372, 1278, 1279, 1770, 2054}  # baby and toddler meals
SKIP_NAMES = re.compile(r'^Milk human|Liga Baby|Liga 12-36|baby/toddler|Pyjamapapje|Olvarit|Groeidrink')
EXTRA = {467: 'bread', 2581: 'bread', 2359: 'bread', 2312: 'bread', 5589: 'bread', 5597: 'bread'}  # pancakes, wrap, roti, poffertjes
def wanted(group, name):
    return group in GROUPS and not SKIP_NAMES.search(name)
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

# Estimated portions for the groups that replace USDA foods, from the English name.
RULES = {
  'bread': [
    (r'Pancake homemade|Pancake wholemeal', ('1 pancake (≈75 g)', 75)), (r'Wrap', ('1 wrap (≈60 g)', 60)), (r'Roti', ('1 roti (≈100 g)', 100)),
    (r'Poffertjes', ('1 portion, 12 pieces (≈100 g)', 100)),
    (r'Rice cake|Corn cakes', ('1 cake (≈8 g)', 8)), (r'Crispbread|Cracottes', ('1 slice (≈10 g)', 10)),
    (r'Crispbakes|Cripsbakes', ('1 rusk (≈10 g)', 10)), (r'Cracker|Matzes|Toast Melba', ('1 cracker (≈8 g)', 8)),
    (r'Breadsticks', ('1 stick (≈5 g)', 5)), (r'Croutons', ('1 handful (≈10 g)', 10)), (r'Croissant', ('1 croissant (≈60 g)', 60)),
    (r'roll|bun\b', ('1 roll (≈60 g)', 60)), (r'baguette', ('1 piece (≈60 g)', 60), ('1 baguette (≈250 g)', 250)),
    (r'pita', ('1 pita (≈70 g)', 70)), (r'Stollen', ('1 slice (≈50 g)', 50)), (r'Brioche|ciabatta|Focaccia', ('1 slice (≈40 g)', 40)),
    (r'Ontbijtkoek|Spekkoek|cake bars', ('1 slice (≈25 g)', 25)), (r'Stroopwafel|Waffle syrup', ('1 stroopwafel (≈30 g)', 30)),
    (r'Waffle', ('1 waffle (≈60 g)', 60)), (r'Kruidnoten', ('1 handful (≈15 g)', 15)),
    (r'Biscuit|biscuit|cookie|Shortbread|macaroons|Wafer|sprits|Krakeling|Kletskop|Jodekoek|Taai-taai|Bitterkoekjes|Frou frou|Teacakes', ('1 biscuit (≈10 g)', 10)),
    (r'bar\b|Fruitbar', ('1 bar (≈25 g)', 25)), (r'Tompouce|Eclair|eclair|Berliner|Doughnut|Fritter|Bokkenpootje|Almond paste filled|Puff pastry|turnover|Bun w', ('1 piece (≈70 g)', 70)),
    (r'pie|Pie|Flan|Tart|tart|Gateau|Cheesecake|Baklava|Strudel|strudel|Danish', ('1 slice (≈100 g)', 100)),
    (r'Cup cake|Brownie|Muffin', ('1 piece (≈60 g)', 60)), (r'[Cc]ake|Fatless sponge|Banana bread', ('1 slice (≈40 g)', 40)),
    (r'Wheat|Rye|Multigrain|Gluten free bread|bread', ('1 slice (≈35 g)', 35)),
  ],
  'meat': [
    (r'Bacon rasher|Bacon lean|^Bacon$|Katenspek', ('1 rasher (≈15 g)', 15)), (r'Bacon fat', ('1 tbsp (≈10 g)', 10)),
    (r'Salami|saveloy|metworst|sucuk|salam Turkish|Chorizo|smoke-dried|Pastirma|Horse meat smoked', ('1 slice (≈8 g)', 8)),
    (r'Pate|pate|Liver sausage|filet americain|Brawn', ('1 portion on bread (≈20 g)', 20)),
    (r'Ham |Ham$|Gammon boiled|luncheon|Luncheon|Corned beef|Meatloaf|Sausage cooked|Sausage tongue|processed meat|Processed meat|Roastbeef|Beef salted cooked$|tartare spiced|Sausage w smoked|Sausage spiced|Sausage incl|Sausage excl|Liver ox boiled|Liver pork boiled|Pork side', ('1 slice (≈15 g)', 15)),
    (r'Sausage smoked|frankfurter|Frankfurter', ('1 portion (≈100 g)', 100)), (r'Braadworst|Sausage grill|Sausage raw', ('1 sausage (≈100 g)', 100)),
    (r'ball', ('1 meatball (≈100 g)', 100)), (r'Hamburger|burger', ('1 burger (≈100 g)', 100)),
    (r'Chicken drumstick', ('1 drumstick (≈90 g)', 90)), (r'Forcemeat balls', ('1 portion (≈50 g)', 50)),
    (r'raw', ('1 portion (≈125 g)', 125)), (r'', ('1 portion (≈100 g)', 100)),
  ],
  'fish': [
    (r'Shrimps|Prawns|Crab|Caviar|Spawn|Surimi|Anchovy', ('1 portion (≈50 g)', 50)), (r'Fish fingers', ('1 fish finger (≈30 g)', 30)),
    (r'Herring raw|Herring salted|Herring pickled', ('1 herring (≈80 g)', 80)), (r'Oysters', ('1 oyster (≈15 g)', 15)),
    (r'tinned|canned|glass', ('1 tin, drained (≈100 g)', 100)), (r'Mussels', ('1 portion (≈150 g)', 150)),
    (r'smoked|Smoked|Kipper|Bloater', ('1 portion (≈75 g)', 75)), (r'raw', ('1 fillet (≈125 g)', 125)), (r'', ('1 portion (≈100 g)', 100)),
  ],
  'sweet': [
    (r'^Sugar|Cane sugar|Fructose|glucose powder|Sweetener|Icing', ('1 tsp (≈4 g)', 4)), (r'Syrup|^Sauce', ('1 tbsp (≈20 g)', 20)),
    (r'sprinkles|flakes|Aniseed comfits', ('1 slice of bread\'s worth (≈15 g)', 15)),
    (r'Honey|^Jam|[Ss]pread|Marmalade|Chocolate butter|Ginger stem', ('1 portion on bread (≈15 g)', 15), ('1 tbsp (≈20 g)', 20)),
    (r'Candybar|Lion|KitKat|Chocolate bar filled Kinder', ('1 bar (≈50 g)', 50)), (r"M&M's|Maltesers", ('1 bag (≈45 g)', 45)),
    (r'Ice lolly', ('1 ice lolly (≈60 g)', 60)), (r'Sorbet', ('1 scoop (≈50 g)', 50)), (r'Chewing gum|Peppermint|Mentos|Dextrose', ('1 piece (≈3 g)', 3)),
    (r'After eight', ('1 mint (≈8 g)', 8)), (r'Coconut bread', ('1 slice (≈15 g)', 15)), (r'Marzipan|Turkish Delight', ('1 piece (≈20 g)', 20)),
    (r'^Chocolate|Chocolates|Nougat|Toffee', ('1 piece (≈10 g)', 10), ('1 bar (≈100 g)', 100)),
    (r'', ('1 piece (≈5 g)', 5), ('1 handful (≈25 g)', 25)),
  ],
  'sauce': [
    (r'^Gravy', ('1 ladle (≈50 g)', 50), ('1 tbsp (≈15 g)', 15)), (r'Peanut ?sauce (homemade|packet)|Sauce (based on roux|cheese|butter|w semi|mix|tomato ready|oriental|carbonara)|^Saus|Aardappel Anders', ('1 portion (≈75 g)', 75)),
    (r'Mayonnaise|Sauce for chips|Joppie|Ketchup|Sauce cocktail|Sauce garlic|Aioli|Peanut sauce ready|Sauce barbecue|Sauce hot|Sauce chilli|Salad cream', ('1 tbsp (≈15 g)', 15), ('1 portion with fries (≈30 g)', 30)),
    (r'', ('1 tbsp (≈15 g)', 15)),
  ],
  'spread': [(r'^Salad', ('1 portion on bread (≈30 g)', 30)), (r'', ('1 portion on bread (≈15 g)', 15), ('1 tbsp (≈15 g)', 15))],
  'plant': [
    (r'^Drink|Rice drink', ('1 glass (≈250 g)', 250), ('1 splash (≈30 g)', 30)), (r'yoghurt|Dessert', ('1 bowl (≈150 g)', 150)),
    (r'cream|Coffee creamer|Santen', ('1 tbsp (≈15 g)', 15)), (r'icecream', ('1 scoop (≈50 g)', 50)), (r'Gouda', ('1 slice (≈20 g)', 20)),
    (r'Pate|luncheon|Filet americain', ('1 portion on bread (≈15 g)', 15)), (r'Falafel', ('1 ball (≈20 g)', 20)), (r'Fish fingers', ('1 fish finger (≈30 g)', 30)),
    (r'Coconut milk', ('1 portion (≈100 g)', 100)), (r'Schnitzel|burger|Burger|balls|Sausage', ('1 piece (≈100 g)', 100)), (r'', ('1 portion (≈100 g)', 100)),
  ],
  'fats': [(r'^Oil|Frying|Cooking fat|^Lard|^Fat|Beef fat|Smeltjus', ('1 tbsp (≈14 g)', 14)), (r'', ('1 portion on bread (≈5 g)', 5), ('1 tbsp (≈15 g)', 15))],
  'drink': [
    (r'concentrate undiluted|conc w|conc Albert|concentrate light|concentrate w|concentrate fruit|concentrate Roosvicee|concentrate Karvan|Fruit juice concentrated$', ('1 portion for a glass (≈30 g)', 30)),
    (r'powder', ('1 tsp (≈3 g)', 3)), (r'Coffee|Tea', ('1 cup (≈125 g)', 125), ('1 mug (≈250 g)', 250)),
    (r'Sports drink|Water', ('1 glass (≈250 g)', 250), ('1 bottle (≈500 g)', 500)), (r'Energy drink', ('1 can (≈250 g)', 250)),
    (r'Juice|juice|Smoothie|Breakfast drink', ('1 glass (≈200 g)', 200), ('1 large glass (≈300 g)', 300)),
    (r'', ('1 glass (≈200 g)', 200), ('1 can (≈330 g)', 330)),
  ],
  'alcohol': [
    (r'^Beer|Radler|Shandy', ('1 glass (≈250 g)', 250), ('1 bottle (≈300 g)', 300)), (r'Cider|Breezer', ('1 bottle (≈275 g)', 275)),
    (r'^Wine', ('1 glass (≈150 g)', 150)), (r'Port|Sherry|Vermouth|Madeira|Muscatel|Campari', ('1 glass (≈75 g)', 75)),
    (r'Advocaat', ('1 glass (≈50 g)', 50)), (r'Irish coffee', ('1 glass (≈200 g)', 200)), (r'Fruit dried', ('1 portion (≈50 g)', 50)),
    (r'', ('1 shot (≈35 g)', 35)),
  ],
  'potato': [
    (r'Chips|fried|Potatoes sliced', ('1 portion (≈150 g)', 150)), (r'croquettes', ('1 croquette (≈25 g)', 25)), (r'Rosti|waffles', ('1 piece (≈50 g)', 50)),
    (r'powder|starch', ('1 tbsp (≈15 g)', 15)), (r'', ('1 portion (≈200 g)', 200)),
  ],
  'grain': [
    (r'Breakfast cereal|Muesli|flakes|Flakes', ('1 bowl (≈40 g)', 40)), (r'Flour|flour|starch|Starch|bran|germ|Binding|gum|powder|Semolina|Bread crumbs', ('1 tbsp (≈10 g)', 10)),
    (r'boiled|cooked|prepared', ('1 portion (≈200 g)', 200)), (r'Vol -au-vent', ('1 shell (≈15 g)', 15)), (r'Puff pastry|Filo', ('1 sheet (≈45 g)', 45)),
    (r'Dough', ('1 portion (≈125 g)', 125)), (r'', ('1 portion (≈75 g)', 75)),
  ],
  'dairy': [
    (r'^Egg whole', ('1 egg (≈55 g)', 55)), (r'^Egg yolk', ('1 yolk (≈18 g)', 18)), (r'^Egg white', ('1 egg white (≈33 g)', 33)), (r'^Egg powder', ('1 tbsp (≈7 g)', 7)),
    (r'^Butter', ('1 tsp, on bread (≈5 g)', 5), ('1 tbsp (≈15 g)', 15)), (r'Coffee creamer', ('1 cup portion (≈7 g)', 7)),
    (r'Cheese spread|Cheesespread|Dairy spread|Cheese cream|cheese Boursin|Mon Chou|Paturain', ('1 portion on bread (≈15 g)', 15)),
    (r'Mascarpone|Ricotta|cottage|Cheese .*fresh', ('1 tbsp (≈30 g)', 30)), (r'^Cheese|Cheeseprod', ('1 slice (≈20 g)', 20)),
    (r'Cream whipped|Topping|Cream whipping', ('1 tbsp (≈15 g)', 15)), (r'^Cream (sour|cooking|type)|Creme fraiche', ('1 tbsp (≈15 g)', 15)),
    (r'Ice cream.*cornet', ('1 cone (≈100 g)', 100)), (r'Ice cream', ('1 scoop (≈50 g)', 50)),
    (r'dried|powder|condensed', ('1 tbsp (≈15 g)', 15)),
    (r'Yakult|Actimel|Vifit|Becel pro-activ|Danoontje|Breaker', ('1 bottle/pot (≈100 g)', 100)),
    (r'drink|Milk|milk|Buttermilk|Kefir|Ayran|Milkshake|Fruitmelk|Hot chocolate', ('1 glass (≈250 g)', 250), ('1 splash (≈30 g)', 30)),
    (r'', ('1 bowl (≈150 g)', 150)),
  ],
}
def rule_portions(cat, name):
    for pat, *por in RULES.get(cat, []):
        if re.search(pat, name): return P(*por)
    return ''

# Liquids are measured in ml in the app. NEVO gives kcal per 100 g; the app converts with these
# typical densities (g/ml) and keeps NEVO's own value unchanged in the data.
def density(group, rule_cat, en):
    if group == 'Soepen': return None if 'concentrated' in en else 1.00 if en.startswith('Stock') else 1.02
    if rule_cat == 'drink':
        if en.endswith('powder'): return None
        if 'diluted 1 to' in en: return 1.02
        if re.search(r'\bconc|concentrate', en): return 1.20
        if re.search(r'^Water|Mineral water|^Coffee|^Tea|light|sugar-?free|w sweetener|wo sugar', en): return 1.00
        return 1.04
    if rule_cat == 'alcohol':
        if 'Fruit dried' in en: return None
        if re.search(r'^Beer|Radler|Shandy|Cider|Breezer', en): return 1.01
        if re.search(r'^Wine', en): return 0.99
        if re.search(r'Port|Sherry|Madeira|Muscatel|Vermouth|Campari', en): return 1.03
        if re.search(r'Liqueur|Advocaat|Jagermeister', en): return 1.08
        if 'Irish coffee' in en: return 1.00
        return 0.95  # spirits: gin, jenever, vodka, rum, whisky, brandy, Berenburg
    if rule_cat == 'dairy':
        if re.search(r'dried|condensed|powder$', en): return None
        if re.search(r'^Cream (whipping|cooking)|^Cream type product|^Coffee creamer', en): return 1.00
        if re.search(r'^(Milk|Buttermilk|Kefir|Milkshake)|[Dd]rink|Yakult|Ayran|Hot chocolate|Milkbased|Milk based', en): return 1.03
        return None
    if rule_cat == 'plant':
        if re.search(r'^Drink|Rice drink|Coconut milk', en): return 1.03
        if re.search(r'alternative to cream', en): return 1.00
        return None
    if rule_cat == 'fats' and re.search(r'^Oil|Frying oil|[Ll]iquid|\bliq\b', en): return 0.92
    if rule_cat == 'sauce' and en.startswith('Soy sauce'): return 1.25 if 'sweet' in en else 1.15
    if rule_cat == 'sweet' and re.search(r'^Syrup|^Golden syrup', en): return 1.33
    return None
def to_ml(por, rule_cat):
    if rule_cat in ('fats', 'sauce', 'sweet'): return P(('1 tbsp (≈15 ml)', 15))  # oils, soy sauce, syrups
    return re.sub(r'≈([\d.]+) g\)', r'≈\1 ml)', por)

src = sys.argv[1]
html = sys.argv[2] if len(sys.argv) > 2 else '../../calorie-tracker.html'
rows = list(csv.DictReader(open(src, encoding='utf-8'), delimiter='|'))
version = rows[0]['NEVO-versie/NEVO-version'].strip()
out = []
for r in rows:
    g, code, en = r['Voedingsmiddelgroep'].strip(), int(r['NEVO-code']), r['Engelse naam/Food name'].strip()
    if (not wanted(g, en) and code not in EXTRA) or code in SKIP: continue
    cat = EXTRA.get(code) or GROUPS[g]
    if cat == 'fats' and en.startswith('Butter'): cat = 'dairy'  # the app keeps butter with dairy
    rule_cat = cat
    cat = APP_CAT.get(cat, cat)
    if cat == 'sweet': cat = 'fat' if SWEET_SPREAD.search(en) else 'snack'
    assert r['Hoeveelheid/Quantity'].strip() == 'per 100g', (code, r['Hoeveelheid/Quantity'])
    kcal = int(r['ENERCC (kcal)'])
    group = r['Voedingsmiddelgroep'].strip()
    por = PORTIONS.get(code) or rule_portions(rule_cat, en) or (BOWL if group == 'Soepen' else PLATE if cat == 'meal' else BAG)
    dens = density(group, rule_cat, en)
    if dens: por = to_ml(por, rule_cat)
    out.append([code, en, r['Voedingsmiddelnaam/Dutch food name'].strip(), r['Synoniem'].strip(), CATS.index(cat), kcal, por, dens or 0])
out.sort(key=lambda x: x[1].lower())
lines = ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out)
s = open(html, encoding='utf-8').read()
block = f'const NEVO_DATA = [\n{lines}\n];'
s, n = re.subn(r'const NEVO_DATA = \[\n.*?\n\];', lambda m: block, s, flags=re.S)
assert n == 1, 'NEVO_DATA block not found'
open(html, 'w', encoding='utf-8').write(s)
print(len(out), 'NEVO foods written from', version)
