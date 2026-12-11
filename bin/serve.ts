// Entry point: MONDAYS_CONFIG=/path/config.json WEEKS_TOKEN=... node bin/serve.ts
import { loadConfig } from '../src/config.ts';
import { createServer } from '../src/server.ts';

const cfg = loadConfig(process.env.MONDAYS_CONFIG, process.env);
createServer(cfg).listen(cfg.port, '127.0.0.1', () => console.log(`mondays-remaining listening on 127.0.0.1:${cfg.port}`));
