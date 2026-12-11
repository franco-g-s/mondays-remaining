// Builds data/tour-2026.json from the 21 stage GPX files of the 2026 Tour de France
// (cyclingstage.com, `stage-N-parcours.gpx`; stages 3-5 from `stage-N-route.gpx`), thinned to
// about 300 points each: a cell on the screen is ~185 px wide. Distances are the official ones.
//   node scripts/data/tour.ts <dir with s1.gpx .. s21.gpx>
import { readFileSync, writeFileSync } from 'node:fs';
import { readGpx } from '../../src/core/race.ts';

const STAGES: [number, string][] = [[19, 'Barcelona'], [182, 'Tarragona – Barcelona'], [196, 'Granollers – Les Angles'], [182, 'Carcassonne – Foix'], [158, 'Lannemezan – Pau'], [186, 'Pau – Gavarnie-Cèdre'], [175, 'Hagetmau – Bordeaux'], [182, 'Périgueux – Bergerac'], [185, 'Malemort – Ussel'], [167, 'Aurillac – Le Lioran'], [161, 'Vichy – Nevers'], [181, 'Magny-Cours – Chalon-sur-Saône'], [205, 'Dole – Belfort'], [155, 'Mulhouse – Le Markstein'], [184, 'Champagnole – Plateau de Solaison'], [26, 'Évian – Thonon-les-Bains'], [175, 'Chambéry – Voiron'], [185, 'Voiron – Orcières-Merlette'], [128, 'Gap – Alpe d’Huez'], [171, 'Bourg-d’Oisans – Alpe d’Huez'], [130, 'Thoiry – Paris']];
const stages = STAGES.map(([km, name], i) => {
  const pts = readGpx(readFileSync(`${process.argv[2]}/s${i + 1}.gpx`, 'utf8'));
  const step = Math.max(1, Math.floor(pts.length / 300));
  const coords = pts.filter((_, k) => k % step === 0 || k === pts.length - 1).map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]);
  return { n: i + 1, name, km, coords };
});
writeFileSync('data/tour-2026.json', JSON.stringify({ name: 'Tour de France 2026', source: 'cyclingstage.com (route files), letour.fr (distances)', stages }) + '\n');
console.log(stages.map((s) => s.coords.length).join(' '));
