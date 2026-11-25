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
