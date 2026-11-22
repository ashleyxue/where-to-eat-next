# Where To Eat Next

A no-sponsors restaurant finder for Chicago. Tap the plate, answer a few quick questions, and get about 10 hand-picked spots on a map with spoon pins.

## Run it

Requires Node.js 18 or newer.

```sh
npm install
npm run dev      # opens at http://localhost:5173
npm run build    # production build in dist/
```

## How it's organized

| Path | What it is |
| --- | --- |
| `src/screens/` | The three screens: `Landing`, `Quiz`, `Results` |
| `src/components/` | Plate button, chips, spoon pins, bottom sheet, detail card, location picker |
| `src/lib/rank.js` | How results are chosen: distance filter, then scoring, then top 10 with at least 3 hidden gems |
| `src/lib/location.js` | GPS, with a Loop fallback. This is the one file to swap for Capacitor later |
| `src/lib/options.js` | Quiz choices (occasions, budgets, cuisines, distances) |
| `src/data/photos.js` | Example photos by cuisine. Give a restaurant `photos: [...]` to use real ones |
| `data-src/restaurants.txt` | **The restaurant list. Edit this one**, not the JSON |

## Editing the restaurant list

Each line in `data-src/restaurants.txt` is one restaurant (the format is explained at the top of the file). After editing, rebuild the JSON:

```sh
python3 data-src/build.py --geocode
```

The script checks that every tag is valid and places each restaurant on the map from its address. Addresses it has already looked up are cached in `data-src/geocache.json`.

## Turning it into a phone app (later)

```sh
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android @capacitor/geolocation
npx cap init "Where To Eat Next" com.example.wheretoeatnext --web-dir dist
npm run build && npx cap add ios && npx cap open ios
```

Then replace `navigator.geolocation` in `src/lib/location.js` with `Geolocation.getCurrentPosition` from `@capacitor/geolocation`.
