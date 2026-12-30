/**
 * Teaches the careful automatic player what each stat, upgrade and reward is worth, and writes the result to
 * tests/simulation/careful-values.ts. Run with `npm run balance:fit` after changing rules or content.
 */
import { writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';

import { runnerImport } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { module: fit } = await runnerImport(`${root}tests/simulation/fit.ts`, {
  root,
  configFile: false,
  logLevel: 'error',
  resolve: { alias: { '@': `${root}src` } },
});

if (isMainThread) await main();
else parentPort.on('message', (job) => parentPort.postMessage(fit.playJob(job)));

async function main() {
  // Two processor cores stay free, so that the computer can still be used.
  const count = Math.max(availableParallelism() - 2, 1);
  const workers = Array.from({ length: count }, () => new Worker(new URL(import.meta.url)));
  const idle = [...workers];
  const waiting = [];

  const startNext = () => {
    while (idle.length > 0 && waiting.length > 0) {
      const worker = idle.pop();
      const { job, resolve, reject } = waiting.shift();
      worker.once('error', reject);
      worker.once('message', (result) => {
        worker.off('error', reject);
        idle.push(worker);
        resolve(result);
        startNext();
      });
      worker.postMessage(job);
    }
  };
  const runJob = (job) =>
    new Promise((resolve, reject) => {
      waiting.push({ job, resolve, reject });
      startNext();
    });

  const classes = ['knight', 'mage', 'rogue'];
  const results = await Promise.all(classes.map(async (id) => [id, await fit.fitValues(id, runJob)]));
  await Promise.all(workers.map((worker) => worker.terminate()));

  const entries = results.map(([id, values]) => {
    const lines = Object.entries(values).map(([key, value]) => `    ${key}: ${value},\n`);
    return `  ${id}: {\n${lines.join('')}  },\n`;
  });
  writeFileSync(
    `${root}tests/simulation/careful-values.ts`,
    `import type { Values } from './careful';

import type { ClassId } from '@/engine';

/** Written by \`npm run balance:fit\`. Don't change it by hand. */
export const VALUES: Record<ClassId, Values> = {
${entries.join('')}};
`,
  );
}
