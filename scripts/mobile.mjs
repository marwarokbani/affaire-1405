// Crée les versions allégées pour téléphone dans public/mobile.
// Usage : node scripts/mobile.mjs
import fs from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import sharp from 'sharp';
const run = promisify(execFile), cli = 'node_modules/@gltf-transform/cli/bin/cli.js';
for (const d of ['textures', 'models']) fs.mkdirSync(`public/mobile/${d}`, { recursive: true });
await Promise.all(fs.readdirSync('public/textures').map((f) => sharp(`public/textures/${f}`).resize(512).jpeg({ quality: 80 }).toFile(`public/mobile/textures/${f}`)));
const todo = fs.readdirSync('public/models').filter((f) => !fs.existsSync(`public/mobile/models/${f}`));
await Promise.all(Array.from({ length: 6 }, async () => { for (let f; (f = todo.pop());) await run(process.execPath, [cli, 'resize', `public/models/${f}`, `public/mobile/models/${f}`, '--width', '384', '--height', '384']); }));
