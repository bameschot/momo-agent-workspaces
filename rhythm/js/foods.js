// Food database: everyday foods with a usual portion and approximate calories per portion.
// Values are rounded averages (in the style of the Dutch NEVO table) and meant as a guide, not exact numbers.
// [name, Dutch name / search words, category, portion, kcal per portion]
const FOOD_CATS = [['bread', '🍞 Bread & spreads'], ['breakfast', '🥣 Breakfast'], ['dairy', '🥛 Dairy & eggs'], ['cheese', '🧀 Cheese'], ['fruit', '🍎 Fruit'], ['veg', '🥦 Vegetables'], ['carbs', '🍚 Potatoes, rice & pasta'], ['meat', '🍗 Meat'], ['fish', '🐟 Fish'], ['veggie', '🌱 Vegetarian'], ['meals', '🍲 Meals'], ['soup', '🥣 Soup'], ['snack', '🥨 Savoury snacks'], ['sweet', '🍫 Sweets & cake'], ['drink', '☕ Drinks'], ['fast', '🍟 Takeaway'], ['sauce', '🥫 Sauces & extras']];
const FOOD_DB = [
  // Bread & spreads
  ['Slice of wholemeal bread', 'volkorenbrood boterham brood', 'bread', '1 slice (35 g)', 85],
  ['Slice of white bread', 'wit brood boterham', 'bread', '1 slice (35 g)', 90],
  ['Slice of brown bread', 'bruinbrood boterham', 'bread', '1 slice (35 g)', 85],
  ['Rye bread', 'roggebrood', 'bread', '1 slice (45 g)', 95],
  ['Crispbread', 'knäckebröd cracker', 'bread', '1 piece (10 g)', 35],
  ['Rusk', 'beschuit', 'bread', '1 piece (10 g)', 40],
  ['Cracker', 'cracker', 'bread', '1 piece (8 g)', 35],
  ['Rice cake', 'rijstwafel', 'bread', '1 piece (8 g)', 30],
  ['Bread roll, white', 'wit bolletje broodje', 'bread', '1 roll (55 g)', 145],
  ['Bread roll, wholemeal', 'volkoren bolletje broodje', 'bread', '1 roll (55 g)', 135],
  ['Croissant', 'croissant', 'bread', '1 piece (45 g)', 190],
  ['Krentenbol', 'krentenbol currant bun', 'bread', '1 bun (60 g)', 165],
  ['Pita bread', 'pitabroodje', 'bread', '1 piece (70 g)', 185],
  ['Wrap / tortilla', 'wrap tortilla', 'bread', '1 wrap (60 g)', 180],
  ['Bagel', 'bagel', 'bread', '1 bagel (90 g)', 245],
  ['Ontbijtkoek', 'ontbijtkoek peperkoek', 'bread', '1 slice (25 g)', 85],
  ['Butter', 'boter roomboter', 'bread', 'for 1 slice (5 g)', 37],
  ['Margarine / spread', 'halvarine margarine smeren', 'bread', 'for 1 slice (5 g)', 18],
  ['Peanut butter', 'pindakaas', 'bread', 'for 1 slice (15 g)', 95],
  ['Chocolate sprinkles', 'hagelslag', 'bread', 'for 1 slice (15 g)', 70],
  ['Chocolate spread', 'chocopasta nutella', 'bread', 'for 1 slice (15 g)', 80],
  ['Jam', 'jam', 'bread', 'for 1 slice (15 g)', 35],
  ['Honey', 'honing', 'bread', '1 tsp (8 g)', 25],
  ['Apple syrup', 'appelstroop', 'bread', 'for 1 slice (15 g)', 40],
  ['Sandwich spread', 'sandwichspread', 'bread', 'for 1 slice (15 g)', 35],
  ['Hummus', 'hummus', 'bread', '2 tbsp (30 g)', 85],
  ['Vruchtenhagel / fruit sprinkles', 'vruchtenhagel muisjes', 'bread', 'for 1 slice (15 g)', 60],
  ['Ham', 'ham vleeswaren beleg', 'bread', '1 slice (15 g)', 18],
  ['Chicken fillet (sliced)', 'kipfilet beleg', 'bread', '1 slice (15 g)', 16],
  ['Smoked beef', 'rookvlees', 'bread', '1 slice (10 g)', 12],
  ['Salami', 'salami', 'bread', '1 slice (10 g)', 40],
  ['Liver sausage', 'leverworst', 'bread', 'for 1 slice (15 g)', 45],
  ['Egg salad', 'eiersalade', 'bread', 'for 1 slice (25 g)', 65],
  ['Tuna salad', 'tonijnsalade', 'bread', 'for 1 slice (25 g)', 60],
  ['Avocado', 'avocado', 'bread', 'half (70 g)', 115],
  // Breakfast
  ['Oatmeal porridge with milk', 'havermout pap', 'breakfast', '1 bowl (250 g)', 230],
  ['Oats (dry)', 'havermout', 'breakfast', '40 g', 150],
  ['Muesli', 'muesli', 'breakfast', '1 bowl (50 g)', 185],
  ['Granola / crunchy muesli', 'granola cruesli krokante muesli', 'breakfast', '1 bowl (50 g)', 225],
  ['Cornflakes', 'cornflakes', 'breakfast', '1 bowl (30 g)', 115],
  ['Yoghurt with muesli', 'yoghurt muesli', 'breakfast', '1 bowl (200 g)', 230],
  ['Overnight oats', 'overnight oats', 'breakfast', '1 jar (250 g)', 300],
  ['Pancake', 'pannenkoek', 'breakfast', '1 pancake (90 g)', 190],
  ['American pancakes', 'pancakes', 'breakfast', '3 small (120 g)', 270],
  ['Poffertjes', 'poffertjes', 'breakfast', '10 pieces with butter and sugar', 330],
  ['Smoothie', 'smoothie', 'breakfast', '1 glass (250 ml)', 150],
  // Dairy & eggs
  ['Egg, boiled', 'ei gekookt eitje', 'dairy', '1 egg', 80],
  ['Egg, fried', 'ei gebakken spiegelei', 'dairy', '1 egg', 105],
  ['Scrambled eggs', 'roerei', 'dairy', '2 eggs', 200],
  ['Omelette', 'omelet', 'dairy', '2 eggs', 210],
  ['Milk, semi-skimmed', 'halfvolle melk', 'dairy', '1 glass (200 ml)', 92],
  ['Milk, whole', 'volle melk', 'dairy', '1 glass (200 ml)', 126],
  ['Milk, skimmed', 'magere melk', 'dairy', '1 glass (200 ml)', 70],
  ['Buttermilk', 'karnemelk', 'dairy', '1 glass (200 ml)', 74],
  ['Chocolate milk', 'chocomel chocolademelk', 'dairy', '1 glass (200 ml)', 160],
  ['Yoghurt, semi-skimmed', 'halfvolle yoghurt', 'dairy', '1 bowl (150 g)', 70],
  ['Greek yoghurt', 'griekse yoghurt', 'dairy', '1 bowl (150 g)', 180],
  ['Quark (kwark), low fat', 'magere kwark', 'dairy', '1 bowl (150 g)', 85],
  ['Skyr', 'skyr', 'dairy', '1 pot (150 g)', 95],
  ['Vla (custard)', 'vla', 'dairy', '1 bowl (150 g)', 160],
  ['Fruit yoghurt', 'vruchtenyoghurt', 'dairy', '1 pot (125 g)', 120],
  ['Soy drink', 'sojadrink sojamelk', 'dairy', '1 glass (200 ml)', 75],
  ['Oat drink', 'haverdrink havermelk', 'dairy', '1 glass (200 ml)', 90],
  ['Soy yoghurt', 'soja yoghurt', 'dairy', '1 bowl (150 g)', 75],
  // Cheese
  ['Gouda cheese 48+', 'kaas jong belegen gouda', 'cheese', '1 slice (20 g)', 75],
  ['Gouda cheese 30+', 'kaas 30+ halfvol', 'cheese', '1 slice (20 g)', 55],
  ['Old cheese', 'oude kaas', 'cheese', '1 slice (20 g)', 80],
  ['Cream cheese', 'roomkaas philadelphia', 'cheese', 'for 1 slice (15 g)', 40],
  ['Cottage cheese', 'hüttenkäse cottage cheese', 'cheese', '2 tbsp (50 g)', 50],
  ['Mozzarella', 'mozzarella', 'cheese', 'half ball (60 g)', 150],
  ['Feta', 'feta', 'cheese', '30 g', 80],
  ['Brie', 'brie', 'cheese', '30 g', 100],
  ['Cheese cubes', 'kaasblokjes', 'cheese', '5 cubes (30 g)', 115],
  ['Grated cheese', 'geraspte kaas', 'cheese', '1 handful (20 g)', 80],
  // Fruit
  ['Apple', 'appel', 'fruit', '1 apple', 70],
  ['Banana', 'banaan', 'fruit', '1 banana', 105],
  ['Pear', 'peer', 'fruit', '1 pear', 85],
  ['Orange', 'sinaasappel', 'fruit', '1 orange', 60],
  ['Mandarin', 'mandarijn clementine', 'fruit', '1 piece', 35],
  ['Kiwi', 'kiwi', 'fruit', '1 kiwi', 45],
  ['Grapes', 'druiven', 'fruit', '1 handful (100 g)', 70],
  ['Strawberries', 'aardbeien', 'fruit', '1 bowl (150 g)', 50],
  ['Blueberries', 'blauwe bessen', 'fruit', '1 handful (75 g)', 45],
  ['Raspberries', 'frambozen', 'fruit', '1 handful (75 g)', 35],
  ['Mango', 'mango', 'fruit', 'half (150 g)', 90],
  ['Pineapple', 'ananas', 'fruit', '1 slice (100 g)', 50],
  ['Melon', 'meloen', 'fruit', '1 slice (150 g)', 45],
  ['Watermelon', 'watermeloen', 'fruit', '1 slice (200 g)', 60],
  ['Peach / nectarine', 'perzik nectarine', 'fruit', '1 piece', 50],
  ['Plum', 'pruim', 'fruit', '1 piece', 30],
  ['Cherries', 'kersen', 'fruit', '1 handful (100 g)', 60],
  ['Dried apricots', 'gedroogde abrikozen', 'fruit', '5 pieces (40 g)', 100],
  ['Raisins', 'rozijnen', 'fruit', '1 small box (15 g)', 45],
  ['Dates', 'dadels', 'fruit', '3 pieces (25 g)', 70],
  ['Fruit salad', 'fruitsalade', 'fruit', '1 bowl (150 g)', 80],
  ['Apple sauce', 'appelmoes', 'fruit', '1 portion (100 g)', 75],
  // Vegetables
  ['Mixed vegetables, cooked', 'groente gekookt', 'veg', '1 portion (200 g)', 60],
  ['Broccoli', 'broccoli', 'veg', '1 portion (200 g)', 60],
  ['Green beans', 'sperziebonen boontjes', 'veg', '1 portion (200 g)', 55],
  ['Carrots', 'wortels worteltjes', 'veg', '1 portion (200 g)', 60],
  ['Spinach', 'spinazie', 'veg', '1 portion (200 g)', 45],
  ['Cauliflower', 'bloemkool', 'veg', '1 portion (200 g)', 50],
  ['Brussels sprouts', 'spruitjes', 'veg', '1 portion (200 g)', 80],
  ['Red cabbage', 'rode kool', 'veg', '1 portion (200 g)', 60],
  ['Endive', 'andijvie', 'veg', '1 portion (200 g)', 30],
  ['Peas', 'erwten doperwten', 'veg', '1 portion (150 g)', 100],
  ['Leek', 'prei', 'veg', '1 portion (200 g)', 55],
  ['Courgette', 'courgette', 'veg', '1 portion (200 g)', 35],
  ['Bell pepper', 'paprika', 'veg', '1 pepper', 30],
  ['Mushrooms', 'champignons', 'veg', '1 portion (150 g)', 35],
  ['Stir-fry vegetables', 'wokgroente roerbak', 'veg', '1 portion (200 g)', 70],
  ['Salad, green', 'sla salade', 'veg', '1 bowl', 20],
  ['Cucumber', 'komkommer', 'veg', 'quarter (100 g)', 12],
  ['Tomato', 'tomaat', 'veg', '1 tomato', 20],
  ['Cherry tomatoes', 'snoeptomaatjes cherrytomaten', 'veg', '1 handful (100 g)', 20],
  ['Snack carrots / raw veg', 'snackgroente rauwkost', 'veg', '1 handful (100 g)', 35],
  ['Sweetcorn', 'maïs mais', 'veg', '1 portion (100 g)', 90],
  // Potatoes, rice, pasta
  ['Potatoes, boiled', 'aardappelen gekookt', 'carbs', '4 potatoes (200 g)', 155],
  ['Mashed potato', 'aardappelpuree', 'carbs', '1 portion (200 g)', 190],
  ['Baked potatoes', 'gebakken aardappelen', 'carbs', '1 portion (200 g)', 280],
  ['Potato wedges, oven', 'aardappelpartjes', 'carbs', '1 portion (200 g)', 270],
  ['Sweet potato', 'zoete aardappel', 'carbs', '1 portion (200 g)', 180],
  ['Rice, cooked', 'rijst gekookt', 'carbs', '1 portion (180 g)', 230],
  ['Brown rice, cooked', 'zilvervliesrijst', 'carbs', '1 portion (180 g)', 215],
  ['Pasta, cooked', 'pasta macaroni spaghetti gekookt', 'carbs', '1 portion (200 g)', 290],
  ['Wholewheat pasta, cooked', 'volkoren pasta', 'carbs', '1 portion (200 g)', 270],
  ['Couscous, cooked', 'couscous', 'carbs', '1 portion (180 g)', 200],
  ['Noodles, cooked', 'mie noedels', 'carbs', '1 portion (200 g)', 280],
  ['Quinoa, cooked', 'quinoa', 'carbs', '1 portion (180 g)', 215],
  ['Fries (oven)', 'ovenfriet patat', 'carbs', '1 portion (150 g)', 260],
  // Meat
  ['Chicken breast', 'kipfilet kip', 'meat', '1 piece (120 g)', 165],
  ['Chicken thigh', 'kippendij', 'meat', '1 piece (120 g)', 230],
  ['Minced beef, fried', 'gehakt rundergehakt', 'meat', '1 portion (100 g)', 240],
  ['Mixed mince, fried', 'half-om-half gehakt', 'meat', '1 portion (100 g)', 260],
  ['Meatball', 'gehaktbal', 'meat', '1 meatball (100 g)', 250],
  ['Hamburger', 'hamburger', 'meat', '1 burger (100 g)', 240],
  ['Steak', 'biefstuk', 'meat', '1 steak (120 g)', 190],
  ['Pork chop', 'karbonade', 'meat', '1 piece (120 g)', 250],
  ['Pork tenderloin', 'varkenshaas', 'meat', '1 portion (120 g)', 160],
  ['Sausage (rookworst)', 'rookworst worst', 'meat', 'quarter (70 g)', 210],
  ['Bratwurst', 'braadworst', 'meat', '1 sausage (100 g)', 300],
  ['Bacon', 'spek bacon', 'meat', '2 slices (30 g)', 130],
  ['Shoarma meat', 'shoarma', 'meat', '1 portion (120 g)', 280],
  ['Chicken nuggets', 'kipnuggets', 'meat', '6 pieces', 290],
  ['Schnitzel', 'schnitzel', 'meat', '1 piece (130 g)', 330],
  // Fish
  ['Salmon', 'zalm', 'fish', '1 fillet (125 g)', 250],
  ['Cod / white fish', 'kabeljauw witvis', 'fish', '1 fillet (125 g)', 105],
  ['Tuna, canned', 'tonijn blik', 'fish', '1 small tin (100 g)', 115],
  ['Shrimp', 'garnalen', 'fish', '1 portion (100 g)', 90],
  ['Fish fingers', 'vissticks', 'fish', '4 pieces', 220],
  ['Kibbeling', 'kibbeling', 'fish', '1 portion (150 g)', 400],
  ['Herring', 'haring', 'fish', '1 herring', 165],
  ['Mackerel', 'makreel', 'fish', '1 fillet (100 g)', 270],
  ['Smoked salmon', 'gerookte zalm', 'fish', '2 slices (30 g)', 55],
  // Vegetarian
  ['Veggie burger', 'vegaburger', 'veggie', '1 burger (100 g)', 200],
  ['Veggie mince', 'vegetarisch gehakt', 'veggie', '1 portion (100 g)', 190],
  ['Veggie chicken pieces', 'vegetarische kipstukjes', 'veggie', '1 portion (100 g)', 170],
  ['Tofu', 'tofu', 'veggie', '1 portion (100 g)', 125],
  ['Tempeh', 'tempeh', 'veggie', '1 portion (100 g)', 190],
  ['Falafel', 'falafel', 'veggie', '4 balls (80 g)', 260],
  ['Beans (kidney, brown)', 'bonen bruine bonen kidneybonen', 'veggie', '1 portion (150 g)', 150],
  ['Chickpeas', 'kikkererwten', 'veggie', '1 portion (150 g)', 180],
  ['Lentils, cooked', 'linzen', 'veggie', '1 portion (150 g)', 160],
  ['Nuts, mixed', 'noten notenmix', 'veggie', '1 handful (25 g)', 155],
  ['Peanuts', 'pinda\'s pindas', 'veggie', '1 handful (25 g)', 150],
  ['Almonds', 'amandelen', 'veggie', '1 handful (25 g)', 150],
  // Meals
  ['Spaghetti bolognese', 'spaghetti bolognese', 'meals', '1 plate', 600],
  ['Lasagne', 'lasagne', 'meals', '1 portion (350 g)', 520],
  ['Macaroni with ham and cheese', 'macaroni ham kaas', 'meals', '1 plate', 600],
  ['Pasta pesto', 'pasta pesto', 'meals', '1 plate', 620],
  ['Stamppot (mash with vegetables)', 'stamppot boerenkool zuurkool hutspot', 'meals', '1 plate', 420],
  ['Stamppot with rookworst', 'stamppot rookworst', 'meals', '1 plate', 630],
  ['Potatoes, vegetables and meat', 'aardappelen groente vlees avondeten', 'meals', '1 plate', 550],
  ['Nasi goreng', 'nasi', 'meals', '1 plate', 600],
  ['Bami goreng', 'bami', 'meals', '1 plate', 600],
  ['Chili con carne', 'chili', 'meals', '1 plate with rice', 650],
  ['Curry with rice', 'curry rijst', 'meals', '1 plate', 650],
  ['Stir-fry with rice', 'roerbak wok rijst', 'meals', '1 plate', 550],
  ['Wraps / burritos', 'wraps burrito', 'meals', '2 filled wraps', 650],
  ['Tacos', 'taco', 'meals', '3 tacos', 550],
  ['Pizza, home or frozen', 'pizza', 'meals', 'half pizza', 500],
  ['Quiche', 'quiche', 'meals', '1 slice', 400],
  ['Salad with chicken', 'salade kip maaltijdsalade', 'meals', '1 bowl', 400],
  ['Pasta salad', 'pastasalade', 'meals', '1 bowl', 450],
  ['Sushi', 'sushi', 'meals', '8 pieces', 350],
  ['Poke bowl', 'poke bowl', 'meals', '1 bowl', 550],
  ['Risotto', 'risotto', 'meals', '1 plate', 550],
  ['Oven dish with potatoes', 'ovenschotel', 'meals', '1 portion', 500],
  ['Pancakes for dinner', 'pannenkoeken avondeten', 'meals', '3 pancakes with topping', 650],
  ['Toasted sandwich (tosti)', 'tosti ham kaas', 'meals', '1 tosti', 330],
  ['Sandwich, filled', 'belegd broodje', 'meals', '1 roll', 350],
  ['Leftovers', 'restjes', 'meals', '1 plate', 500],
  // Soup
  ['Tomato soup', 'tomatensoep', 'soup', '1 bowl (250 ml)', 110],
  ['Vegetable soup', 'groentesoep', 'soup', '1 bowl (250 ml)', 70],
  ['Pea soup', 'erwtensoep snert', 'soup', '1 bowl (250 ml)', 250],
  ['Chicken soup', 'kippensoep', 'soup', '1 bowl (250 ml)', 90],
  ['Cream soup', 'romige soep', 'soup', '1 bowl (250 ml)', 180],
  ['Cup-a-soup', 'cup-a-soup', 'soup', '1 cup', 50],
  // Savoury snacks
  ['Crisps', 'chips', 'snack', '1 small bowl (30 g)', 160],
  ['Crisps, big bag', 'zak chips', 'snack', 'whole bag (200 g)', 1070],
  ['Tortilla chips', 'tortillachips nacho', 'snack', '1 handful (30 g)', 145],
  ['Pretzels', 'zoutjes pretzels', 'snack', '1 handful (30 g)', 115],
  ['Popcorn, salted', 'popcorn', 'snack', '1 bowl (30 g)', 150],
  ['Cheese crackers / biscuits', 'kaasstengels kaaskoekjes', 'snack', '5 pieces (25 g)', 125],
  ['Bitterballen', 'bitterballen', 'snack', '6 pieces', 360],
  ['Kroket', 'kroket', 'snack', '1 kroket', 250],
  ['Frikandel', 'frikandel', 'snack', '1 frikandel', 200],
  ['Sausage roll', 'saucijzenbroodje', 'snack', '1 roll', 330],
  ['Cheese soufflé', 'kaassoufflé', 'snack', '1 piece', 250],
  ['Spring roll', 'loempia', 'snack', '1 large', 350],
  ['Olives', 'olijven', 'snack', '10 olives', 60],
  // Sweets & cake
  ['Biscuit', 'koekje biscuitje', 'sweet', '1 biscuit', 45],
  ['Stroopwafel', 'stroopwafel', 'sweet', '1 stroopwafel', 130],
  ['Speculaas', 'speculaas', 'sweet', '1 biscuit', 50],
  ['Chocolate', 'chocola chocolade reep', 'sweet', '2 squares (20 g)', 110],
  ['Chocolate bar', 'chocoladereep snickers mars', 'sweet', '1 bar (50 g)', 250],
  ['Candy / sweets', 'snoep winegums drop', 'sweet', '1 handful (25 g)', 85],
  ['Liquorice', 'drop', 'sweet', '5 pieces (20 g)', 70],
  ['Cake (pound cake)', 'cake plak', 'sweet', '1 slice', 160],
  ['Apple pie', 'appeltaart', 'sweet', '1 slice', 300],
  ['Pastry / tompouce', 'gebakje tompouce', 'sweet', '1 pastry', 280],
  ['Muffin', 'muffin', 'sweet', '1 muffin', 350],
  ['Brownie', 'brownie', 'sweet', '1 piece', 230],
  ['Donut', 'donut', 'sweet', '1 donut', 270],
  ['Ice cream', 'ijs schepijs', 'sweet', '2 scoops', 200],
  ['Ice lolly / Magnum', 'ijsje magnum', 'sweet', '1 ice cream', 250],
  ['Pudding / dessert', 'toetje pudding', 'sweet', '1 pot', 150],
  ['Kruidnoten / pepernoten', 'kruidnoten pepernoten sinterklaas', 'sweet', '1 handful (25 g)', 120],
  ['Oliebol', 'oliebol', 'sweet', '1 oliebol', 230],
  ['Cereal bar', 'mueslireep', 'sweet', '1 bar', 100],
  ['Protein bar', 'eiwitreep', 'sweet', '1 bar', 200],
  // Drinks
  ['Coffee, black', 'koffie zwart', 'drink', '1 cup', 2],
  ['Coffee with milk', 'koffie melk', 'drink', '1 cup', 20],
  ['Cappuccino', 'cappuccino', 'drink', '1 cup', 90],
  ['Latte', 'latte koffie verkeerd', 'drink', '1 glass', 130],
  ['Tea', 'thee', 'drink', '1 cup', 0],
  ['Tea with sugar', 'thee suiker', 'drink', '1 cup', 20],
  ['Water', 'water', 'drink', '1 glass', 0],
  ['Orange juice', 'jus d\'orange sinaasappelsap', 'drink', '1 glass (200 ml)', 90],
  ['Apple juice', 'appelsap', 'drink', '1 glass (200 ml)', 90],
  ['Soft drink (cola etc.)', 'frisdrank cola sinas', 'drink', '1 glass (250 ml)', 105],
  ['Soft drink, zero', 'cola zero light', 'drink', '1 glass (250 ml)', 2],
  ['Lemonade syrup drink', 'ranja limonade', 'drink', '1 glass (250 ml)', 60],
  ['Hot chocolate', 'warme chocolademelk', 'drink', '1 mug', 190],
  ['Beer', 'bier pils', 'drink', '1 glass (250 ml)', 105],
  ['Beer, alcohol-free', 'alcoholvrij bier 0.0', 'drink', '1 bottle (300 ml)', 60],
  ['Wine', 'wijn', 'drink', '1 glass (125 ml)', 90],
  ['Energy drink', 'energiedrank red bull', 'drink', '1 can', 115],
  // Takeaway
  ['Fries with mayo', 'patat friet mayonaise', 'fast', '1 medium portion', 520],
  ['Burger meal (fast food)', 'burger mcdonalds menu', 'fast', 'burger + fries + drink', 1000],
  ['Cheeseburger', 'cheeseburger', 'fast', '1 burger', 300],
  ['Kapsalon', 'kapsalon', 'fast', '1 small', 900],
  ['Döner kebab / shoarma roll', 'döner kebab broodje shoarma', 'fast', '1 roll', 650],
  ['Pizza (takeaway)', 'pizza bezorgd', 'fast', 'whole pizza', 1100],
  ['Chinese takeaway', 'chinees afhaal', 'fast', '1 portion with rice', 800],
  ['Indian takeaway', 'indiaas afhaal', 'fast', '1 curry with rice', 850],
  ['Thai takeaway', 'thais afhaal', 'fast', '1 dish with rice', 700],
  // Sauces & extras
  ['Mayonnaise', 'mayonaise', 'sauce', '1 tbsp (15 g)', 105],
  ['Ketchup', 'ketchup', 'sauce', '1 tbsp (15 g)', 18],
  ['Pasta sauce', 'pastasaus tomatensaus', 'sauce', '1 portion (125 g)', 70],
  ['Gravy', 'jus saus', 'sauce', '2 tbsp', 40],
  ['Peanut sauce (satay)', 'satésaus pindasaus', 'sauce', '2 tbsp (40 g)', 100],
  ['Pesto', 'pesto', 'sauce', '1 tbsp (15 g)', 75],
  ['Salad dressing', 'dressing', 'sauce', '1 tbsp', 60],
  ['Olive oil', 'olijfolie olie', 'sauce', '1 tbsp', 90],
  ['Sugar', 'suiker', 'sauce', '1 tsp', 16],
];
function foodSearch(q, limit) {
  q = String(q || '').toLowerCase().trim(); if (q.length < 2) return [];
  const words = q.split(/\s+/), toks = f => (f[0] + ' ' + f[1]).toLowerCase().split(/[^a-z0-9à-ÿ']+/).filter(Boolean);
  const pre = FOOD_DB.map((f, i) => { const t = toks(f); return words.every(w => t.some(x => x.startsWith(w))) ? [f[0].toLowerCase().startsWith(q) ? 0 : 1, i] : null; }).filter(Boolean);
  const hits = pre.length ? pre : FOOD_DB.map((f, i) => (f[0] + ' ' + f[1]).toLowerCase().includes(q) ? [2, i] : null).filter(Boolean);
  return hits.sort((a, b) => a[0] - b[0]).slice(0, limit || 12).map(x => FOOD_DB[x[1]]);
}

// ---- The full food database (NEVO and USDA, shared with the calorie tracker, see js/fooddb.js) ----
// Values there are kcal per 100 g, or per 100 ml for liquids (NEVO's per-100-g value times a typical density).
let xdbList = null;
function xdb() {
  if (xdbList) return xdbList;
  const por = s => (s ? s.split('|').map(x => { const i = x.lastIndexOf(':'); return [x.slice(0, i), Number(x.slice(i + 1))]; }).filter(q => q[0] && q[1] > 0) : []);
  xdbList = [
    ...XDB_NEVO.map(([code, name, nl, syn, c, kcal, p, dens]) => ({ id: 'n' + code, nl: nl || '', syn: syn || '', name, c, k: dens ? kcal * dens : kcal, ml: !!dens, por: por(p) })),
    ...XDB_USDA.map(([fdc, name, c, kcal, ml, p]) => ({ id: 'u' + fdc, nl: '', syn: '', name, c, k: kcal, ml: ml === 1, por: por(p), us: true })),
  ];
  xdbList.forEach((x, i) => { x.i = i; x.lo = x.name.toLowerCase(); x.tn = x.lo.split(/[^a-z0-9à-ÿ']+/).filter(Boolean); x.to = (x.nl + ' ' + x.syn).toLowerCase().split(/[^a-z0-9à-ÿ']+/).filter(Boolean); });
  return xdbList;
}
const xUnit = x => (x.ml ? 'ml' : 'g');
const xKcal = (x, g) => Math.round((x.k * g) / 100);
const xPor = x => x.por[0] || [`100 ${xUnit(x)}`, 100];
// "1 slice (≈35 g)" already says the amount; "1 medium bagel" gets it added.
const xPorLabel = (x, l, g) => (/\d\s*(g|ml)\b/.test(l) ? l : `${l} (${g} ${xUnit(x)})`);
function xdbSearch(q, limit) {
  q = String(q || '').toLowerCase().trim(); if (q.length < 2) return [];
  const words = q.split(/\s+/), pre = (t, w) => t.some(x => x.startsWith(w)), out = [];
  for (const x of xdb()) {
    const sc = x.lo.startsWith(q) || x.nl.toLowerCase().startsWith(q) ? 0 : words.every(w => pre(x.tn, w)) ? 1 : words.every(w => pre(x.tn, w) || pre(x.to, w)) ? 2 : (x.lo + ' ' + x.nl + ' ' + x.syn).toLowerCase().includes(q) ? 3 : -1;
    if (sc >= 0) out.push([sc, x]);
  }
  return out.sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length).slice(0, limit || 10).map(y => y[1]);
}
const xSub = x => `${x.us ? '' : 'NL · '}${x.nl && x.nl.toLowerCase() !== x.lo ? x.nl + ' · ' : ''}${XDB_CATS[x.c][2]}`;
// Choosing how much: the food's usual portions, or your own grams / ml.
function xdbPicker(x) {
  const showK = state.settings.showCalories, u = xUnit(x);
  return `<div class="xpick"><div class="xp-h"><span><b>${esc(x.name)}</b><small>${esc(xSub(x))}${showK ? ` · ${fmt(Math.round(x.k))} kcal per 100 ${u}` : ''}</small></span><button type="button" class="linkbtn" data-act="xdb-back">‹ Back</button></div>
    <div class="xp-por">${[...x.por, ...(x.por.some(p => p[1] === 100) ? [] : [[`100 ${u}`, 100]])].map(([l, g]) => `<button type="button" class="chip" data-act="xdb-add" data-i="${x.i}" data-g="${g}" data-l="${esc(xPorLabel(x, l, g))}">${esc(xPorLabel(x, l, g))}${showK ? ` <small>${fmt(xKcal(x, g))} kcal</small>` : ''}</button>`).join('')}</div>
    <div class="xp-g"><input class="input" id="xdb-g" inputmode="decimal" placeholder="Or type the amount" aria-label="Amount in ${u}"><span>${u}</span><button type="button" class="btn sm primary" data-act="xdb-grams" data-i="${x.i}">Add</button></div></div>`;
}
function xdbAdd(i, g, label) {
  const x = xdb()[i]; g = Number(String(g).replace(',', '.')); if (!x || !(g > 0) || g > 5000) return false;
  addItem(x.name, xKcal(x, g), 1, label || `${Math.round(g)} ${xUnit(x)}`); ui.xPick = null; return true;
}

// ---- Food module: the day's meals, your foods and the database ----
function renderFood() {
  const k = keyOf(ui.date), d = state.days[k] || {}, S = state.settings, isT = k === keyOf(today()), tab = ['day', 'mine', 'find'].includes(ui.fdTab) ? ui.fdTab : 'day';
  let h = `<div class="fd-tabs" role="tablist">${[['day', '🍽️', 'Day'], ['mine', '⭐', 'My foods'], ['find', '🔍', 'Find']].map(([id, e, l]) => `<button class="fd-tab ${tab === id ? 'on' : ''}" role="tab" aria-selected="${tab === id}" data-act="fd-tab" data-v="${id}"><span aria-hidden="true">${e}</span> ${l}</button>`).join('')}</div>`;
  if (tab === 'day') return h + foodTimeline(k, d, isT);
  if (tab === 'mine') return h + foodMine();
  return h + foodFind();
}
// The day as a timeline: meals and in-between moments in time order, with a "now" line today.
function foodTimeline(k, d, isT) {
  const S = state.settings, meals = activeMeals(d).filter(m => m.on), all = eatsOf(d), kc = kcalOf(d), nItems = all.reduce((a, e) => a + e.items.reduce((x, i) => x + (i.n || 1), 0), 0);
  let h = `<div class="periodbar"><button class="navbtn" data-act="day-prev" aria-label="Previous day">‹</button><div class="period-label"><strong>🍽️ Food</strong><small>${esc(isT ? 'today' : dfmt(ui.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</small></div><button class="navbtn" data-act="day-next" aria-label="Next day" ${isT ? 'disabled' : ''}>›</button></div>`;
  const rows = [];
  meals.forEach((m, i) => { const e = d.meals && d.meals[m.id], plan = isT ? usualTime(m.id) : m.time; rows.push({ e, ico: m.ico, name: m.name, t: toMin(e && e.at) ?? toMin(plan) ?? 0, at: e && e.at, plan, act: `data-act="log" data-slot="${m.id}"`, ord: i }); });
  (d.extra || []).forEach((e, i) => rows.push({ e, ico: '🍪', name: 'In between', t: toMin(e.at) ?? 24 * 60, at: e.at, act: `data-act="extra-edit" data-id="${esc(e.id)}"`, ord: 100 + i }));
  rows.sort((a, b) => a.t - b.t || a.ord - b.ord);
  const foods = e => e.items.length ? `<ul class="tl-foods">${e.items.map(i => `<li><span>${esc(itemLabel(i))}${i.p ? ` <small>${esc(i.p)}</small>` : ''}</span>${S.showCalories && i.kcal ? `<em>${fmt(itemKcal(i))}</em>` : ''}</li>`).join('')}</ul>` : '<p class="tl-none">ticked off, no foods added</p>';
  const now = isT ? toMin(nowHM()) : null; let nowDone = now == null;
  const nowLine = () => `<li class="tl-now" aria-label="Now"><span class="tl-dot"></span><b>now ${nowHM()}</b><i></i></li>`;
  h += '<section class="card fd-day"><ol class="tl">';
  for (const r of rows) {
    if (!nowDone && r.t > now) { h += nowLine(); nowDone = true; }
    h += `<li class="tl-it ${r.e ? 'on' : 'todo'}"><span class="tl-dot"></span><div class="tl-b"><div class="tl-h"><span>${r.ico} <b>${esc(r.name)}</b>${r.at ? ` · <b>${esc(r.at)}</b>` : ''}</span><button class="btn sm ${r.e ? '' : 'primary'}" ${r.act}>${r.e ? 'Edit' : '＋ Add'}</button></div>${r.e ? foods(r.e) : `<p class="tl-none">around ${esc(r.plan)}</p>`}</div></li>`;
  }
  if (!nowDone) h += nowLine();
  h += '</ol>';
  h += `<div class="fd-tot"><span><b>${all.length}</b> ${all.length === 1 ? 'moment' : 'moments'} · <b>${nItems}</b> foods${S.showCalories && kc ? ` · <b>≈ ${fmt(kc)}</b> kcal` : ''}</span><button class="linkbtn" data-act="fd-kcal-toggle">${S.showCalories ? 'Hide calories' : 'Show calories'}</button></div>`;
  h += `<div class="act-row"><button class="btn" data-act="extra">＋ Something in between</button><button class="btn soft" data-act="reset">I ate more than I wanted</button></div></section>`;
  return h;
}
// Your foods and meals, and what you ate most.
function foodMine() {
  const S = state.settings; let h = '';
  // Most eaten this month
  const cnt = {}; const t0 = today(); for (let i = 0; i < 30; i++) for (const e of eatsOf(state.days[keyOf(addDays(t0, -i))] || {})) for (const it of e.items) cnt[it.name] = (cnt[it.name] || 0) + (it.n || 1);
  const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (top.length) h += `<section class="card"><h2>📊 Most eaten, last 30 days</h2><div class="fd-top">${top.map(([n, c]) => `<span><b>${esc(n)}</b><small>${c}×</small></span>`).join('')}</div></section>`;
  // My foods
  h += `<section class="card"><h2>⭐ My foods & meals <small>${state.dishes.length || ''}</small></h2><div class="act-row" style="margin:0 0 8px"><button class="btn sm" data-act="rec-new">🍳 Create a meal from ingredients</button></div>${state.dishes.length ? '' : '<p class="hint">Foods you log are saved here automatically. Meals you build from ingredients show up here and in meal search.</p>'}${!state.dishes.length ? '' : `<input class="input" id="fd-q" placeholder="Filter your foods" value="${esc(ui.fdQ || '')}" autocomplete="off"><div id="fd-list">${myFoodsList()}</div>`}</section>`;
  return h;
}
// Search and browse the food database.
function foodFind() {
  const S = state.settings; let h = '';
  const xc = String(ui.fdCat || '').startsWith('x:') ? XDB_CATS.findIndex(c => c[0] === ui.fdCat.slice(2)) : -1;
  h += `<section class="card"><h2>🔍 Food database <small>${fmt(FOOD_DB.length + xdb().length)} foods</small></h2><p class="hint" style="margin:0 0 8px">The same foods you can search from any meal. Tap ☆ to add one to My foods. Shop products can be found online from the meal search.</p>
    <input class="input" id="fd-dbq" placeholder="Search all ${fmt(FOOD_DB.length + xdb().length)} foods (English or Dutch)" value="${esc(ui.fdDbQ || '')}" autocomplete="off"><div id="fd-dbres" class="fd-db">${fdDbResults()}</div>
    <h3 class="fd-sub">Everyday foods <small>${FOOD_DB.length}</small></h3><div class="chips">${FOOD_CATS.map(([id, l]) => `<button class="chip ${ui.fdCat === id ? 'on' : ''}" data-act="fd-cat" data-v="${id}">${l}</button>`).join('')}</div>${ui.fdCat && xc < 0 ? `<div class="fd-db">${FOOD_DB.map((f, i) => [f, i]).filter(([f]) => f[2] === ui.fdCat).map(([f, i]) => fdRow(f)).join('')}</div>` : ''}
    <h3 class="fd-sub">Full database <small>${fmt(xdb().length)}</small></h3><div class="chips">${XDB_CATS.map(([id, l]) => `<button class="chip ${ui.fdCat === 'x:' + id ? 'on' : ''}" data-act="fd-cat" data-v="x:${id}">${esc(l)}</button>`).join('')}</div>${xc >= 0 ? (() => { const all = xdb().filter(x => x.c === xc).sort((a, b) => a.name.localeCompare(b.name)); return `<div class="fd-db">${all.slice(0, 250).map(xRow).join('')}</div>${all.length > 250 ? `<p class="hint">Showing 250 of ${fmt(all.length)}. Search above to find the rest.</p>` : ''}`; })() : ''}
    <p class="hint">Everyday foods: rounded averages for a usual portion, a guide rather than exact numbers. Full database: calories per 100 g or 100 ml from <b>NEVO-online 2025/9.0</b> (Dutch foods, marked NL; "Gebaseerd op gegevens van NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere gegevens") and <b>USDA FoodData Central</b> SR Legacy (public domain). Portion sizes are estimates, not part of either source. Liquids are converted to ml with a typical density.</p></section>`;
  return h;
}
const haveFood = n => state.dishes.some(x => x.name.toLowerCase() === n.toLowerCase());
function fdRow(f) { const i = FOOD_DB.indexOf(f); return `<div class="fd-row"><span><b>${esc(f[0])}</b><small>${esc(f[3])}${state.settings.showCalories ? ` · ${f[4]} kcal` : ''}</small></span>${haveFood(f[0]) ? '<span class="muted">⭐</span>' : `<button class="btn sm" data-act="fd-keep" data-i="${i}" aria-label="Add ${esc(f[0])} to my foods">☆</button>`}</div>`; }
function xRow(x) { const [l, g] = xPor(x); return `<div class="fd-row"><span><b>${esc(x.name)}</b><small>${esc(xSub(x))} · ${esc(xPorLabel(x, l, g))}${state.settings.showCalories ? ` · ${fmt(xKcal(x, g))} kcal` : ''}</small></span>${haveFood(x.name) ? '<span class="muted">⭐</span>' : `<button class="btn sm" data-act="fd-keep-x" data-i="${x.i}" aria-label="Add ${esc(x.name)} to my foods">☆</button>`}</div>`; }
function fdDbResults() {
  const q = String(ui.fdDbQ || '').trim(); if (q.length < 2) return '';
  const a = foodSearch(q, 15), b = xdbSearch(q, 40).filter(x => !a.some(f => f[0].toLowerCase() === x.lo));
  return a.length + b.length ? a.map(fdRow).join('') + b.map(xRow).join('') : '<p class="muted">Nothing found. Try fewer letters, or the Dutch name.</p>';
}
function myFoodsList() {
  const q = (ui.fdQ || '').toLowerCase().trim(), S = state.settings;
  const list = state.dishes.filter(x => !q || x.name.toLowerCase().includes(q)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name)).slice(0, 60);
  if (!list.length) return `<p class="muted">${q ? 'No match.' : 'Foods you log are saved here automatically.'}</p>`;
  return list.map(x => `<div class="fd-row"><button class="fav ${x.fav ? 'on' : ''}" data-act="fd-fav" data-id="${esc(x.id)}" aria-label="Favourite">${x.fav ? '⭐' : '☆'}</button><span><b>${esc(x.name)}</b>${x.rec ? `<small>🍳 ${plural(x.rec.serv, 'serving')} · ${plural(x.rec.ing.length, 'ingredient')}${S.showCalories && x.kcal != null ? ` · ${fmt(x.kcal)} kcal per serving` : ''}</small>` : x.p ? `<small>${esc(x.p)}</small>` : ''}</span>${x.rec ? `<button class="btn sm" data-act="rec-edit" data-id="${esc(x.id)}">Edit</button>` : S.showCalories ? `<input class="input kcal-in" inputmode="numeric" data-fdkcal="${esc(x.id)}" value="${x.kcal ?? ''}" placeholder="kcal" aria-label="Calories for ${esc(x.name)}">` : ''}<button class="linkbtn" data-act="fd-del" data-id="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">×</button></div>`).join('');
}
