// Fetches both wallpapers the way the phone does and checks they are real PNGs of the asked size.
// Usage: WEEKS_BASE_URL=https://… WEEKS_TOKEN=… node bin/canary.ts   (exit 0 = healthy, 1 = not)
import { fileURLToPath } from 'node:url';
import { pngSize } from '../src/render/png.ts';

const WIDTH = 1179;
const HEIGHT = 2556;

export async function runCanary(o: { baseUrl: string; token: string; fetchImpl?: typeof fetch }): Promise<{ ok: boolean; lines: string[] }> {
  const f = o.fetchImpl ?? fetch;
  const base = o.baseUrl.replace(/\/+$/, '');
  const lines: string[] = [];
  let ok = true;
  for (const name of ['lock.png', 'home.png']) {
    const url = `${base}/${o.token}/${name}?width=${WIDTH}&height=${HEIGHT}&tz=Europe/Zurich`;
    try {
      const r = await f(url, { signal: AbortSignal.timeout(30_000) });
      const type = r.headers.get('content-type');
      const body = Buffer.from(await r.arrayBuffer());
      let size = '';
      let good = r.status === 200 && type === 'image/png';
      if (good) {
        try {
          const s = pngSize(body);
          size = `${s.width}x${s.height}`;
          good = s.width === WIDTH && s.height === HEIGHT;
        } catch {
          size = 'not-a-png';
          good = false;
        }
      }
      lines.push(`${name} ${r.status} ${type ?? '-'} ${size || '-'} ${body.length}B ${good ? 'ok' : 'FAIL'}`);
      ok &&= good;
    } catch (e) {
      const msg = (e instanceof Error ? (e.cause instanceof Error ? e.cause.message : e.message) : String(e)).split(o.token).join('<token>');
      lines.push(`${name} error ${msg} FAIL`);
      ok = false;
    }
  }
  return { ok, lines };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const baseUrl = process.env.WEEKS_BASE_URL;
  const token = process.env.WEEKS_TOKEN;
  if (!baseUrl || !token) {
    console.error('canary: WEEKS_BASE_URL and WEEKS_TOKEN must be set');
    process.exit(1);
  }
  const r = await runCanary({ baseUrl, token });
  for (const l of r.lines) console.log(l);
  process.exit(r.ok ? 0 : 1);
}
