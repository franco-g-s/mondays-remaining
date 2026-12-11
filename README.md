# mondays-remaining

Self-hosted life-in-weeks wallpapers for iPhone. The lock screen shows a
100-year grid, one row per year of your life, with this week marked. The home
screen changes every Monday, so the passing of a week is something you
actually notice. Every home view is one way of picturing the same thing: the
share of your 100 years you have lived, or how much of something is left.

An iOS Shortcut downloads the images each morning; a small Scriptable widget
puts "weeks left" next to the lock screen date ([setup](#on-the-phone)). Weeks turn over on Monday
00:00 in your own time zone.

<p>
<img src="docs/gallery/phone/lock.png" width="160" title="Lock screen">
<img src="docs/gallery/phone/flight.png" width="160" title="flight">
<img src="docs/gallery/phone/rabbit-mondaysLeft.png" width="160" title="rabbit:mondaysLeft">
<img src="docs/gallery/phone/winter.png" width="160" title="winter">
<img src="docs/gallery/phone/suzuka.png" width="160" title="suzuka">
</p>

The wallpapers under real iOS 26 UI: the lock screen, with the
[Scriptable widget](#on-the-phone) adding "weeks left" to the date line, then four of
the home views. The UI was captured from the iOS Simulator (`node scripts/phone.ts`
lays it over the wallpapers; how is explained at the top of that file). The
home screen keeps the middle columns free, which is the space every home view
draws into.
## Gallery

Every view, for a made-up person born on 3 March 1999, as seen on 8 December
2026 (`node scripts/gallery.ts` makes these from `examples/config.json`).

| | | | |
|:-:|:-:|:-:|:-:|
| <img src="docs/gallery/lock.png" width="180"><br>**Lock screen** | <img src="docs/gallery/rabbit-mondaysLeft.png" width="180"><br>**Rabbit** `rabbit:<saying>` | <img src="docs/gallery/flight.png" width="180"><br>**Flight** `flight` | <img src="docs/gallery/race.png" width="180"><br>**Race** `race` |
| <img src="docs/gallery/tour.png" width="180"><br>**Tour de France** `tour` | <img src="docs/gallery/winter.png" width="180"><br>**Winter** `winter` | <img src="docs/gallery/spring.png" width="180"><br>**Spring** `spring` | <img src="docs/gallery/summer.png" width="180"><br>**Summer** `summer` |
| <img src="docs/gallery/autumn.png" width="180"><br>**Autumn** `autumn` | <img src="docs/gallery/alpe-dhuez.png" width="180"><br>**Alpe d'Huez** `alpe-dhuez` | <img src="docs/gallery/suzuka.png" width="180"><br>**Suzuka** `suzuka` | <img src="docs/gallery/nordschleife.png" width="180"><br>**Nordschleife** `nordschleife` |
| <img src="docs/gallery/le-mans.png" width="180"><br>**Le Mans** `le-mans` | <img src="docs/gallery/streif.png" width="180"><br>**Streif** `streif` | <img src="docs/gallery/lauberhorn.png" width="180"><br>**Lauberhorn** `lauberhorn` | <img src="docs/gallery/nyc-marathon.png" width="180"><br>**NYC Marathon** `nyc-marathon` |
| <img src="docs/gallery/track.png" width="180"><br>**400 m** `track` | | | |

The ten rabbit sayings, each its own view (`rabbit:mondaysLeft`, `percent`, `weekOver`, `lifeAsWeek`,
`lifeAsDay`, `toBirthday`, `daysLeftInYear`, `wakingWeeks`, `wakingYears`, `usableWeeks`):

<p><img src="docs/gallery/rabbit-mondaysLeft.png" width="84" title="rabbit:mondaysLeft"> <img src="docs/gallery/rabbit-percent.png" width="84" title="rabbit:percent"> <img src="docs/gallery/rabbit-weekOver.png" width="84" title="rabbit:weekOver"> <img src="docs/gallery/rabbit-lifeAsWeek.png" width="84" title="rabbit:lifeAsWeek"> <img src="docs/gallery/rabbit-lifeAsDay.png" width="84" title="rabbit:lifeAsDay"> <img src="docs/gallery/rabbit-toBirthday.png" width="84" title="rabbit:toBirthday"> <img src="docs/gallery/rabbit-daysLeftInYear.png" width="84" title="rabbit:daysLeftInYear"> <img src="docs/gallery/rabbit-wakingWeeks.png" width="84" title="rabbit:wakingWeeks"> <img src="docs/gallery/rabbit-wakingYears.png" width="84" title="rabbit:wakingYears"> <img src="docs/gallery/rabbit-usableWeeks.png" width="84" title="rabbit:usableWeeks"></p>

## Views

- **Rabbit** (`rabbit:<saying>`): your own image with a blank watch face that carries a
  saying: Mondays left, percent lived, your life as one week or one day, days to your
  birthday, waking weeks, and more (see `rabbit.sayings` below). Each saying is its own view.
- **Flight** (`flight`): your 100 years as one 11 h 50 Zürich to Shanghai flight, flown along
  the great circle on a globe; the plane sits at the share of your life you have lived.
- **Race** (`race`): your 100 years as one race of your own (swim, bike, run, or anything with
  GPX files), by race time, transitions included. Needs a `race` block.
- **Tour de France** (`tour`): the 21 stages of the 2026 Tour as one long ride, in a 3 × 7 grid:
  which stage you are on, and how far in.
- **Courses**, one line each, white up to where you are:
  Alpe d'Huez (`alpe-dhuez`, bends left to the top), Suzuka (`suzuka`, the figure-eight drawn
  as the bridge it is), the Nürburgring Nordschleife (`nordschleife`), Le Mans (`le-mans`, by race
  time: hour 6:40 of 24), the Streif and the Lauberhorn downhills (`streif`, `lauberhorn`, drawn
  top to bottom), the New York City Marathon (`nyc-marathon`, with the borough you are in) and
  400 m on a standard track (`track`).
- **Seasons**, each counting down what is left:
  - **Winter** (`winter`): weeks of skiing left (`skiWeeksPerWinter` a winter until
    `usableYears`), one falling flake each, in a snow globe.
  - **Spring** (`spring`): springs left in which Kyoto's cherry trees still reach full bloom in
    April, on the 1,200-year record of their bloom dates.
  - **Summer** (`summer`): summers left whose hottest day in Zürich stays under 35 °C, as an
    ice cream melting by the share of life lived.
  - **Autumn** (`autumn`): years left of the Rhône Glacier, on a map of its outlines in 1850 and
    today and where it is projected to be.

  The season numbers are tied to Zürich, Kyoto and the Rhône Glacier by design; see "How the
  season numbers are made" below.
- **Static** (`static`): `homeStaticImage` as it is.

## Running it

Node 26 or later.

```sh
git clone https://github.com/franco-g-s/mondays-remaining && cd mondays-remaining
npm ci
cp examples/config.json ~/mondays.json        # then edit: your birth date, your images
export WEEKS_TOKEN=$(openssl rand -hex 24)     # the secret part of the URL, 32+ characters
MONDAYS_CONFIG=~/mondays.json node bin/serve.ts
```

The server listens on `127.0.0.1:<port>` and serves
`/<token>/lock.png` and `/<token>/home.png`, sized by `width` and `height`
(pixels, or points from an iOS Shortcut, which are multiplied by 3) and dated in
the time zone `tz`:

```
http://127.0.0.1:8080/<token>/home.png?width=1179&height=2556&tz=Europe/Zurich
http://127.0.0.1:8080/<token>/home.png?view=suzuka      # preview one view from your rotation
```

Put it behind a tunnel or reverse proxy of your own to reach it from the phone.
File paths in the config are read relative to the directory you start the server in.

## On the phone

Two pieces, both free: a Shortcut that fetches and sets the wallpapers, and a
[Scriptable](https://scriptable.app) widget for the date line.

**The Shortcut.** In the Shortcuts app, make a new shortcut with these actions
(replace `https://weeks.example.com/<token>` with your own server and token):

1. **Get Device Details**: Screen Width. Then again for Screen Height.
2. **Format Date**: Current Date, custom format `VV` (the time zone, e.g. `Europe/Zurich`).
3. **Get Contents of URL**:
   `https://weeks.example.com/<token>/lock.png?width=<Screen Width>&height=<Screen Height>&tz=<Formatted Date>`
4. **Set Wallpaper**: the contents, Lock Screen. Turn off Smart Crop and blur.
5. **Get Contents of URL** again with `home.png`, then **Set Wallpaper**: Home Screen.

Then, in Automation, run it every day at a time you are asleep (00:05 makes the
Monday change land overnight), with "Run Immediately" on. The server only
counts a new week from Monday 00:00 in the time zone you send, so a daily run
picks it up on Monday's first run.

**The date-line widget.** It puts `Dec • 3,769 weeks left` after the date
above the clock; iOS writes the weekday and day in front of it. It works the
number out on the phone from your birth date, so it is right even on a day
the wallpaper download failed.

1. Install Scriptable, make a new script, and paste in
   [`scriptable/Mondays Remaining.js`](scriptable/Mondays%20Remaining.js).
2. Long-press the lock screen, Customize, Lock Screen, and tap the date above
   the clock. Choose Scriptable, then tap the widget and pick the script.
3. Set **Parameter** to your birth date, `YYYY-MM-DD`.

The script is built from `src/core/weeks.ts` and `scriptable/date-line.js`
(`node scripts/build-scriptable.ts`), so the phone and the server count weeks
the same way; a test fails if the committed script falls behind its sources.

## Configuration

The server reads a JSON file named by `MONDAYS_CONFIG`; the URL token comes from
`WEEKS_TOKEN` (at least 32 characters). Keep both outside the repo.
`examples/config.json` is a complete example.

```json
{
  "birthDate": "1999-03-03",
  "horizonYears": 100,
  "usableYears": 75,
  "defaultTimeZone": "Europe/Zurich",
  "homeStaticImage": "/path/to/home.png",
  "port": 8080,
  "skiWeeksPerWinter": 2,
  "rabbit": {
    "image": "/path/to/rabbit-with-blank-watch.png",
    "slot": { "cx": 780, "cy": 1087, "rx": 80.6, "ry": 96.9, "rotation": 30.2, "textOffsetY": -0.12, "up": 10 },
    "sayings": ["mondaysLeft", "percent", "weekOver", "lifeAsWeek", "lifeAsDay", "toBirthday", "daysLeftInYear", "wakingWeeks", "wakingYears"]
  },
  "race": {
    "segments": [
      { "name": "swim", "km": 1.9, "minutes": 40, "gpx": "/path/to/swim.gpx" },
      { "name": "T1", "minutes": 3 },
      { "name": "bike", "km": 90, "minutes": 165, "gpx": "/path/to/bike.gpx" },
      { "name": "T2", "minutes": 2 },
      { "name": "run", "km": 21.1, "minutes": 110, "gpx": "/path/to/run.gpx" }
    ]
  },
  "sleepFile": "/path/to/sleep.json"
}
```

- **`horizonYears`** (optional, 1-150, default 100) is the length of the life being counted.
- **`rabbit`** (optional) adds the rabbit views: an image with a watch whose blank face shows
  one saying per week.
  - `image` must be a PNG, sized for the phone (it is cover-fitted like a wallpaper).
  - `slot` is the watch face in that image's pixels: centre `cx`/`cy`, radii `rx`/`ry`,
    `rotation` of the ellipse (degrees clockwise), `up` = where 12 o'clock points
    (degrees clockwise from straight up; text stands along it) and `textOffsetY`
    (moves the text along `up`, as a fraction of the radius, -0.15 to 0.15; negative is up).
  - `sayings` (optional) picks and orders them; at least two, no repeats.
- **`sleepFile`** (optional) gives the waking-weeks saying a real average:
  `{"avgSleepHours": 7.6, "nights": 30, "asOf": "YYYY-MM-DD"}`. It is ignored when
  older than 21 days, under 14 nights, or outside 3-14 h; the saying then assumes
  8 h and says so (the waking-years saying too).
- **`usableYears`** (optional, 1-100) draws the lock screen's future dots from that
  age on in a dimmer grey, adds the `usableWeeks` saying (weeks left before that
  age), and is the age the winter view counts skiing up to. The last dot is always a
  small red skull.
- **`skiWeeksPerWinter`** (optional, 0-26, default 1) is how many weeks you ski a winter,
  for the winter view.
- **`race`** (optional) adds the race view: an ordered list of `segments`. A segment
  with `gpx` is a leg and needs `km` (its official distance) and `minutes` (your
  time for it); one without is a transition and needs only `minutes`. Each GPX is
  read at startup (its `<trkpt>` points, at least two), and a bad one stops the
  server with a `config:` error. Position along a drawn line is proportional to the
  leg's official distance, so a GPX of one lap can stand for a two-lap leg.
  `caption` (optional) defaults to `if your <horizonYears> years were this race`.
- **`rotation`** (optional) is the home screen's weekly order, one view id per week (the ids
  are in the gallery and under Views). By default it is every view your config can show:
  the rabbit sayings (or `static` without a rabbit) spread evenly among the pictures.
- **`overrides`** (optional) pins a view to one week, keyed by its Monday:
  `{"2026-12-07": "flight"}`. It wins over the rotation for that week only.

## How the season numbers are made

Each is an expected count over the seasons you have left (up to the year of your
`horizonYears` birthday), from per-year chances in `data/seasons/tables.json`.
`scripts/data/seasons.py` rebuilds them from the small inputs in
`data/seasons/inputs.json`, and says where to download the raw files.

- **Summer**: the hottest day of each year at MeteoSwiss's Zürich/Fluntern station,
  1991-2020 (mean 32.7 °C, year-to-year spread 1.4 °C), warmed by what two CMIP6
  high-resolution models (EC-Earth3P-HR, MPI-ESM1-2-XR) project for the hottest day there,
  and at half that pace after 2050. A summer counts with its chance of staying under 35 °C.
- **Spring**: Kyoto's full-bloom day falls 3.4 days earlier per °C of March warmth (ERA5
  1950-2026, r = -0.85). The same two models' March warming, at half pace after 2050,
  gives each year's chance of a bloom still in April.
- **Autumn**: the Rhône Glacier's projected extinction year at +2.7 °C of global warming,
  from Van Tricht et al. 2025. The 2050 and 2070 outlines are approximations: today's ice above
  the height that leaves the area OGGM projects for those years.
- **Winter**: no climate model, just arithmetic: `skiWeeksPerWinter` for every winter left
  before you turn `usableYears` (or the horizon).

Two models are a thin ensemble; the numbers are a picture of a trend, not a forecast.

## Make your own view

A view is one module that turns the share of life lived into a picture. See
[docs/making-a-view.md](docs/making-a-view.md): the interface, the shared page
layout, data files, tests and the gallery.

## Data and credits

The code is AGPL-3.0 (see [Licence](#licence)). Third-party data, fonts and images keep their own terms; which is which, and
what is included without a confirmed licence, is in [NOTICE.md](NOTICE.md).

- Land outlines on the globe: [Natural Earth](https://www.naturalearthdata.com/) (public domain),
  via [world-atlas](https://github.com/topojson/world-atlas) (ISC), projected with
  [d3-geo](https://github.com/d3/d3-geo) (ISC).
- Course lines: map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors,
  under the Open Database Licence (Nordschleife, Le Mans, Streif, Lauberhorn, and the Alpe d'Huez
  road via an [OSRM](https://project-osrm.org/) route); Suzuka from
  [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) (MIT); the NYC Marathon from a
  Strava route export of the course. Details in `data/courses/README.md`.
- Tour de France 2026 stage routes: [cyclingstage.com](https://www.cyclingstage.com/) route files;
  distances from [letour.fr](https://www.letour.fr/).
- The example race: the IRONMAN 70.3 Switzerland course files (swim, one lap of the bike and run).
- Zürich temperatures: [MeteoSwiss](https://www.meteoswiss.admin.ch/) open data (SwissMetNet,
  Zürich/Fluntern).
- Climate model series and ERA5: [Open-Meteo](https://open-meteo.com/) (CC BY 4.0), from CMIP6
  HighResMIP and ECMWF ERA5.
- Kyoto bloom dates: Yasuyuki Aono's record, via [Our World in Data](https://ourworldindata.org/)
  (CC BY 4.0).
- Rhône Glacier: outlines from [GLAMOS](https://www.glamos.ch/) (Swiss Glacier Inventory); terrain
  from the Copernicus DEM via Open-Meteo; extinction year from Van Tricht et al. 2025, *Nature
  Climate Change*, doi:10.1038/s41558-025-02513-9 (data doi:10.5281/zenodo.17371642); projected
  area from [OGGM](https://oggm.org/) v1.6.3.

## Fonts

The home screen captions use [IM FELL English](https://fonts.google.com/specimen/IM+Fell+English)
by Igino Marini (`fonts/OFL.txt`); the watch face and the views' numbers use
[EB Garamond](https://fonts.google.com/specimen/EB+Garamond) by Georg Duffner and Octavio Pardo
(`fonts/OFL-EBGaramond.txt`). Both are bundled in `fonts/` under the SIL Open Font License 1.1.

## Prior art

- [LifeGrid](https://github.com/aradhyacp/LifeGrid) (Apache-2.0): lock screen
  life, year and goal wallpapers rendered with SVG and resvg on a Cloudflare
  Worker. This project started fresh because its focus is the weekly home
  screen rotation and self-hosted data sources.
- Tim Urban, "Your Life in Weeks" (Wait But Why).

## Licence

[AGPL-3.0](LICENSE) © 2026 Franco Gómez Schumacher. You may use, study, change and share it.
If you distribute a modified version, or run one as a network service, you must publish your
changes under the same licence. Third-party data, fonts and images keep their own terms, listed
in [NOTICE.md](NOTICE.md).

Want to use it in a closed-source or commercial product without those obligations? A separate
commercial licence is available: get in touch through
[franco.international](https://franco.international).
