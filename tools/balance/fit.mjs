/**
 * Teaches the careful automatic player what each stat and upgrade is worth, and writes the result to
 * tests/simulation/careful-values.ts. Run with `npm run balance:fit` after changing rules or content.
 */
import { execFile } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

import { runnerImport } from 'vite';

const root = fileURLToPath(new URL('../../', import.meta.url));
const classes = ['knight', 'mage', 'rogue'];
const [classId] = process.argv.slice(2);

if (classId) {
  const { module } = await runnerImport(`${root}tests/simulation/fit.ts`, {
    root,
    configFile: false,
    logLevel: 'error',
    resolve: { alias: { '@': `${root}src` } },
  });
  console.log(JSON.stringify(module.fitValues(classId)));
} else {
  // One process for each class, because a simulation only uses one processor core.
  const run = promisify(execFile);
  const results = await Promise.all(
    classes.map(async (id) => [id, JSON.parse((await run(process.execPath, [fileURLToPath(import.meta.url), id])).stdout)]),
  );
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
