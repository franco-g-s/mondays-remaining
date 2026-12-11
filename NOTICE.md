# Notice: third-party material

The GNU Affero General Public License v3.0 in [LICENSE](LICENSE) covers the code in this repository
(a separate commercial licence for the code is available; see the README). It does **not** cover
the third-party data, fonts and images listed below. Each item stays under its owner's terms,
and the copyright stays with its owner.

This is a personal, non-commercial project. It is **not affiliated with, endorsed by or sponsored
by** any of the organisations named here, or by the owners of any race, event or trademark the
views show. Names such as IRONMAN, Tour de France, 24 Heures du Mans, Suzuka, Nürburgring,
Hahnenkamm, Lauberhorn, TCS New York City Marathon, iPhone and iOS belong to their owners and
are used only to say what a view depicts.

**Removal on request.** If you own any of this material and want it credited differently or
taken out, open an issue on this repository and it will be done promptly.

## Openly licensed

| Material | Files | Source | Terms |
|---|---|---|---|
| Course lines: Nordschleife, Le Mans, Streif, Lauberhorn, Alpe d'Huez | `data/courses/` | Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors; the Alpe d'Huez line routed with [OSRM](https://project-osrm.org/). Ways and relations in [data/courses/README.md](data/courses/README.md) | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). These files are derived databases and are themselves available under the ODbL 1.0 |
| Suzuka course line | `data/courses/suzuka.json` | [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), Copyright (c) 2019-2025 Tomislav Bacinger | MIT |
| Zürich temperatures | `data/seasons/inputs.json` | Source: [MeteoSwiss](https://opendatadocs.meteoswiss.ch/general/terms-of-use), SwissMetNet, Zürich/Fluntern | CC BY 4.0 |
| Climate model series and ERA5 | `data/seasons/` | Weather data by [Open-Meteo.com](https://open-meteo.com/), from CMIP6 HighResMIP and ECMWF ERA5 | CC BY 4.0 |
| Rhône Glacier terrain | `data/seasons/rhone-dem.json`, `data/seasons/rhone-map.json` | Copernicus DEM via the Open-Meteo elevation API. © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018, provided under COPERNICUS by the European Union and ESA; all rights reserved | Copernicus DEM licence, attribution as given |
| Rhône Glacier outlines, 1850 and 2023 | `data/seasons/rhone-outlines.geojson`, `data/seasons/rhone-map.json` | Data source: Glacier Monitoring Switzerland ([GLAMOS](https://www.glamos.ch/)), Swiss Glacier Inventory | CC BY 4.0 under the [GLAMOS data policy](https://doi.glamos.ch/GLAMOS_publication_and_data_policy.pdf). The GLAMOS imprint describes the data as free for scientific and non-commercial use; this project is both |
| Rhône Glacier 2050 and 2070 extents | `data/seasons/rhone-map.json` | Area projections from [OGGM](https://oggm.org/) v1.6.3, SSP2-4.5 median | OGGM is BSD-3-Clause; the outlines are this project's own drawing from those areas |
| Rhône Glacier extinction year | `data/seasons/` | Van Tricht et al. 2025, *Nature Climate Change*, doi:10.1038/s41558-025-02513-9; data doi:10.5281/zenodo.17371642 | One cited figure |
| Kyoto cherry blossom dates | `data/seasons/` | Yasuyuki Aono's record, via [Our World in Data](https://ourworldindata.org/) | CC BY 4.0 |
| Land outlines on the globe | npm dependency, not in the repo | [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas) | Public domain; world-atlas is ISC |
| Fonts: IM FELL English (Igino Marini), EB Garamond (Georg Duffner, Octavio Pardo) | `fonts/` | [Google Fonts](https://fonts.google.com/) | SIL Open Font License 1.1, texts in `fonts/OFL.txt` and `fonts/OFL-EBGaramond.txt` |

## Included without a confirmed licence

These are here in good faith, as example data for a personal project. Their licence terms have not
been confirmed. They are the first to go if an owner asks.

| Material | Files | Source |
|---|---|---|
| Tour de France 2026 stage routes | `data/tour-2026.json` | Route files from [cyclingstage.com](https://www.cyclingstage.com/); stage distances from [letour.fr](https://www.letour.fr/) |
| NYC Marathon course line | `data/courses/nyc-marathon.json` | A Strava route export of the course, thinned |
| Example race course: IRONMAN 70.3 Switzerland | `examples/race/` | The official 2025 course GPX files, obtained through MySchweizMobil: the swim, and one lap each of the bike and run |
| White Rabbit meme image | `examples/rabbit.png` | A widely shared internet meme; original artist unknown |
| iOS lock and home screen interface | `docs/gallery/phone/`, `scripts/phone/` | Screenshots of the iOS Simulator, used to show the wallpapers in place. iOS is Apple's |

Distances printed on the views are the official published figures, which are facts rather than
anyone's data. The drawn lines give only the shape of each course.
