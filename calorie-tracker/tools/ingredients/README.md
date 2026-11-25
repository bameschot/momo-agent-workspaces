# Built-in ingredients

The ingredient list in `calorie-tracker.html` (`ING_DATA`) is generated from
USDA FoodData Central, SR Legacy (April 2018), which is public domain.

Each `cur_<category>.txt` file maps a simple English name to a USDA food:
`Name|@<fdc_id>` or `Name|<regex on the USDA description>` (alternatives separated by `|`,
the shortest matching description wins; branded and baby foods are skipped).

To rebuild:

```sh
curl -LO https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
unzip FoodData_Central_sr_legacy_food_csv_2018-04.zip -d raw
python3 prep.py raw/FoodData_Central_sr_legacy_food_csv_2018-04 foods.json foods.tsv
python3 res.py cur_*.txt -q      # resolves names to USDA foods (res.pkl), reports misses
python3 build.py                 # portions and categories -> rows.json
python3 inject.py                # writes rows.json into ../../calorie-tracker.html
```

`f.py "<regex>" [-c <category ids>]` searches the USDA descriptions while editing the lists.
Portions come from the USDA portion table (cups and ounces are left out); drinks use
standard glass, can and bottle sizes, and foods without a usable portion get a labelled
default such as "1 portion (125 g)".

## Dutch foods (NEVO)

`NEVO_DATA` holds these NEVO groups: meat and poultry, cold cuts, fish, milk products, cheese,
eggs, fats and oils, bread, cakes and biscuits, sugar and sweets, savoury sauces and spreads,
meat and dairy substitutes, drinks, potatoes, grains and cereals, mixed dishes, soups and
savoury snacks (baby and toddler foods left out). Not included: vegetables, fruit, nuts,
legumes, herbs, miscellaneous and infant formula (USDA covers the first four). For each food it keeps the code, English name,
Dutch name, synonym and kcal per 100 g, unchanged. Source: "Gebaseerd op gegevens van
NEVO-online versie 2025/9.0, RIVM, Bilthoven en andere gegevens". The portion sizes in
`nevo.py` are estimates added by this app.

For meat, fish, dairy and bakery the app uses NEVO instead of USDA: `build.py` leaves those
USDA foods out, except the few NEVO has no equivalent for (`KEEP`), such as bagels and naan.
In the other categories, USDA foods that NEVO also has are left out too (`NEVO_DUPLICATES`).

The NEVO file is not kept in this repository. Download it from RIVM (accept their conditions
of use), unzip it, and run:

```sh
python3 nevo.py path/to/NEVO2025_v9.0.csv
```

## Liquids in ml

Drinks, milk and dairy drinks, plant drinks, soups and stock, oils and liquid fats, cream,
coffee creamer, syrups and soy sauce are measured in ml. Both sources give kcal per 100 g:
for NEVO the density (g/ml) is stored with the food and the app converts on the fly, so NEVO's
own value stays unchanged in the data; for USDA `build.py` writes the converted value.
The densities are typical values per type (`density()` in `nevo.py`, `usda_density()` in `build.py`).
