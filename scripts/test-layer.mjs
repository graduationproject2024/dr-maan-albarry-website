// Runs one test layer (tests/layers.mjs): `node scripts/test-layer.mjs gpu|cpu [playwright args...]`.
// Cross-platform way to set TEST_LAYER without an extra dependency.
import { spawnSync } from 'node:child_process';

const [layer, ...args] = process.argv.slice(2);
if (!['gpu', 'cpu'].includes(layer)) { console.error('usage: node scripts/test-layer.mjs gpu|cpu [playwright args]'); process.exit(2); }
// The 3D suites share one GPU: with Playwright's default (half the cores) the long camera tests run out of time (seen with
// 6 workers on 2026-12-13 and 2026-12-19). Two workers is the release setting; an explicit --workers / -j still wins.
if (layer === 'gpu' && !args.some((a) => /^(--workers|-j)/.test(a))) args.push('--workers', '2');
const r = spawnSync('npx', ['playwright', 'test', ...args], { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, TEST_LAYER: layer } });
process.exit(r.status ?? 1);
