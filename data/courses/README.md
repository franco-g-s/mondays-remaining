# Course lines

One JSON file per course, as `[lon, lat]` points, built by `scripts/data/courses.ts` from raw lines:

| Course | Source | Licence |
|---|---|---|
| Alpe d'Huez | OSRM route over OpenStreetMap roads, Le Bourg-d'Oisans to the Alpe; sliced from 300 m before the first bend to 250 m after the last. Bends detected on the route (20 of the official 21). | ODbL 1.0 |
| Suzuka | [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits) | MIT |
| Nordschleife | OpenStreetMap relation 38566 | ODbL 1.0 |
| Le Mans (Circuit de la Sarthe) | OpenStreetMap relation 2126739 | ODbL 1.0 |
| Streif | OpenStreetMap piste ways "Streif-Rennstrecke" (relation 12870777), two gaps filled from the Streif Familienabfahrt ways 229220049 and 956695997, which share the slope | ODbL 1.0 |
| Lauberhorn | OpenStreetMap piste ways "Lauberhorn Weltcup-Abfahrt" 52331677, 670568315, 670568314 (4.09 km of the official 4.455: the top section is missing) | ODbL 1.0 |
| NYC Marathon | a Strava route export of the course, thinned | see the README |

Map data © OpenStreetMap contributors, available under the Open Database Licence.
Distances shown on the views are the official ones (Suzuka 5.807 km, Nordschleife 20.832 km, Streif 3,312 m,
Lauberhorn 4,455 m); the drawn line only gives the shape, and the position along it is proportional.
