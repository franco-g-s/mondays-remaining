"""Builds data/seasons/tables.json: per-year chances behind the season views.

Two steps. `--raw DIR` reduces the downloaded source files to data/seasons/inputs.json
(small, committed). Without it, the tables are rebuilt from inputs.json alone.

    python3 scripts/data/seasons.py --raw ~/cache/seasons   # reduce, then build
    python3 scripts/data/seasons.py                         # build from inputs.json

Raw files expected in DIR (all free to download):
  ogd-smn_sma_d_historical.csv, ogd-smn_sma_d_recent.csv
      MeteoSwiss SwissMetNet Zürich/Fluntern (SMA), daily, via the STAC API at data.geo.admin.ch
      (collection ch.meteoschweiz.ogd-smn); column tre200dx = daily maximum temperature.
  zh_<model>.json   Open-Meteo climate API, the grid cell nearest Zürich Fluntern, daily temperature_2m_max, 1991-2050
  ky_<model>.json   Open-Meteo climate API, the grid cell nearest Kyoto, daily temperature_2m_mean, 1991-2050
  ky_era5.json      Open-Meteo archive API (ERA5), Kyoto, daily temperature_2m_mean, 1950-2026
  owid.csv          Our World in Data, "Date of the cherry blossom peak in Kyoto" (Aono)
  <model> is EC_Earth3P_HR and MPI_ESM1_2_XR (CMIP6 HighResMIP).

Method (see the README, "How the season numbers are made"):
  summer  P(annual max at Fluntern < 35 °C) = Phi((35 - (m + d(y))) / s), m and s the station's
          1991-2020 mean and detrended sd of the annual maximum, d(y) the two models' mean warming of
          the annual maximum relative to 1991-2020: linear between the 2026-35 and 2041-50 windows
          (centred 2030.5 and 2045), carried on at that pace to 2050, at half that pace after.
  spring  Kyoto full bloom day = a + b * (March mean temperature), fitted on ERA5 1950-2026.
          Each model's March warming is a linear trend 2000-2050, at half that pace after 2050.
          P(bloom in April) = mean over the models of Phi((mu(y) - 90.5) / s), s the fit's residual sd.
"""
import csv, json, math, os, statistics as st, sys

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'data', 'seasons')
MODELS = ['EC_Earth3P_HR', 'MPI_ESM1_2_XR']
YEARS = range(2020, 2201)
Phi = lambda q: 0.5 * (1 + math.erf(q / math.sqrt(2)))


def daily(path, key):
    d = json.load(open(path))['daily']
    return [(t, v) for t, v in zip(d['time'], d[key]) if v is not None]


def reduce(raw):
    seen, mx = set(), {}
    for f in ['ogd-smn_sma_d_historical.csv', 'ogd-smn_sma_d_recent.csv']:
        for r in csv.DictReader(open(os.path.join(raw, f), encoding='latin-1'), delimiter=';'):
            t = r['reference_timestamp'][:10]
            if r['tre200dx'] and t not in seen:
                seen.add(t)
                mx.setdefault(int(t[6:]), []).append(float(r['tre200dx']))
    station = {y: max(v) for y, v in sorted(mx.items()) if len(v) > 300}

    def annual_max(path):
        out = {}
        for t, v in daily(path, 'temperature_2m_max'):
            out[int(t[:4])] = max(out.get(int(t[:4]), -99), v)
        return out

    def march_mean(path):
        acc = {}
        for t, v in daily(path, 'temperature_2m_mean'):
            if t[5:7] == '03':
                acc.setdefault(int(t[:4]), []).append(v)
        return {y: round(st.mean(v), 4) for y, v in sorted(acc.items())}

    bloom = {}
    for r in csv.DictReader(open(os.path.join(raw, 'owid.csv'))):
        if r['full_flowering_date']:
            bloom[int(r['year'])] = int(float(r['full_flowering_date']))
    inputs = {
        'zurich_station_annual_max': station,
        'zurich_model_annual_max': {m: annual_max(os.path.join(raw, f'zh_{m}.json')) for m in MODELS},
        'kyoto_bloom_day': dict(sorted(bloom.items())),
        'kyoto_march_era5': march_mean(os.path.join(raw, 'ky_era5.json')),
        'kyoto_march_model': {m: march_mean(os.path.join(raw, f'ky_{m}.json')) for m in MODELS},
    }
    json.dump(inputs, open(os.path.join(OUT, 'inputs.json'), 'w'), separators=(',', ':'))


def build():
    I = json.load(open(os.path.join(OUT, 'inputs.json')))
    ints = lambda d: {int(k): v for k, v in d.items()}

    # summer
    sta = ints(I['zurich_station_annual_max'])
    ys = list(range(1991, 2021)); v = [sta[y] for y in ys]
    xm, vm = st.mean(ys), st.mean(v)
    b = sum((x - xm) * (y - vm) for x, y in zip(ys, v)) / sum((x - xm) ** 2 for x in ys)
    sd = st.stdev([y - (vm + b * (x - xm)) for x, y in zip(ys, v)])
    d1, d2 = [], []
    for m in MODELS:
        am = ints(I['zurich_model_annual_max'][m]); base = st.mean(am[y] for y in range(1991, 2021))
        d1.append(st.mean(am[y] for y in range(2026, 2036)) - base)
        d2.append(st.mean(am[y] for y in range(2041, max(am) + 1)) - base)
    d1, d2 = round(st.mean(d1), 3), round(st.mean(d2), 3)
    pace = (d2 - d1) / 14.5
    delta = lambda y: d1 + (min(y, 2045) - 2030.5) * (d2 - d1) / 14.5 + pace * min(max(y - 2045, 0), 5) + 0.5 * pace * max(y - 2050, 0)
    summer = {y: round(Phi((35 - (vm + delta(y))) / sd), 5) for y in YEARS}

    # spring
    K = ints(I['kyoto_bloom_day']); E = ints(I['kyoto_march_era5'])
    ys = [y for y in range(1950, 2027) if y in K and y in E]
    x = [E[y] for y in ys]; z = [K[y] for y in ys]; xm, zm = st.mean(x), st.mean(z)
    b = sum((p - xm) * (q - zm) for p, q in zip(x, z)) / sum((p - xm) ** 2 for p in x); a0 = zm - b * xm
    rsd = st.stdev([q - (a0 + b * p) for p, q in zip(x, z)])
    base_obs = st.mean(E[y] for y in range(1991, 2021))
    mus = {}
    for m in MODELS:
        M = ints(I['kyoto_march_model'][m]); L = max(M); bm = st.mean(M[y] for y in range(1991, 2021))
        yy = list(range(2000, L + 1)); tt = [M[y] for y in yy]; ym, tm = st.mean(yy), st.mean(tt)
        s = sum((p - ym) * (q - tm) for p, q in zip(yy, tt)) / sum((p - ym) ** 2 for p in yy)
        mus[m] = {h: (lambda y, h=h, s=s, tm=tm, ym=ym, L=L, bm=bm: a0 + b * (base_obs + (tm + s * (min(y, L) - ym) + h * s * max(0, y - L)) - bm)) for h in (0, 0.5, 1)}
    spring = {y: round(st.mean(Phi((mus[m][0.5](y) - 90.5) / rsd) for m in MODELS), 5) for y in YEARS}
    proj = {}
    for y in YEARS:
        vals = [mus[m][h](y) for m in MODELS for h in (0, 1)]
        proj[y] = {'mid': round(st.mean(mus[m][0.5](y) for m in MODELS), 2), 'lo': round(min(vals), 2), 'hi': round(max(vals), 2)}

    tables = {
        'summer': {'threshold': 35, 'p': summer, 'station': {'mean': round(vm, 2), 'sd': round(sd, 2)}, 'warming': {'2030.5': d1, '2045': d2, 'perYear': round(pace, 4)}},
        'spring': {'p': spring, 'projection': proj, 'history': sorted(K.items()), 'fit': {'daysPerDegree': round(b, 2), 'residualSd': round(rsd, 2)}},
        # Van Tricht et al. 2025, Nature Climate Change, data doi:10.5281/zenodo.17371642: RGI60-11.01238,
        # median extinction year at +2.7 °C global warming (2092 in the file; read as the last year with ice, so gone 2091).
        'glacier': {'name': 'Rhône Glacier', 'goneYear': 2091},
    }
    json.dump(tables, open(os.path.join(OUT, 'tables.json'), 'w'), separators=(',', ':'))
    return tables


if __name__ == '__main__':
    if '--raw' in sys.argv:
        reduce(os.path.expanduser(sys.argv[sys.argv.index('--raw') + 1]))
    t = build()
    # A quick look at the tables: what is left from 2027 to the example person's horizon (2099).
    print('summers 2027-2099', round(sum(t['summer']['p'][y] for y in range(2027, 2100)), 2),
          'springs 2027-2099', round(sum(t['spring']['p'][y] for y in range(2027, 2100)), 2))
