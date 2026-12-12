#!/usr/bin/env node
/**
 * Generate data/workbench.json from the seed backup JSON.
 * Preserves the exact `data` object (v, tasks, notes, projects, meta) with zero field additions/deletions.
 * Idempotent: running repeatedly produces identical byte output.
 *
 * Usage:
 *   node scripts/import.mjs [seedPath] [outputPath]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DEFAULT_SEED = path.join(ROOT, 'data', 'backup.json');
const DEFAULT_OUT = path.join(ROOT, 'data', 'workbench.json');

const seedPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_SEED;
const outPath = process.argv[3] ? path.resolve(process.argv[3]) : DEFAULT_OUT;

const raw = fs.readFileSync(seedPath, 'utf8');
const backup = JSON.parse(raw);

if (!backup || typeof backup !== 'object' || !backup.data || typeof backup.data !== 'object') {
  console.error(`ERROR: Invalid backup structure in ${seedPath}: missing top-level "data" object.`);
  process.exit(1);
}

const data = backup.data;
for (const key of ['v', 'tasks', 'notes', 'projects', 'meta']) {
  if (!(key in data)) {
    console.error(`ERROR: Missing required key "data.${key}" in ${seedPath}.`);
    process.exit(1);
  }
}

const output = JSON.stringify(data, null, 2) + '\n';

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output, 'utf8');

console.log(
  `Imported ${path.relative(ROOT, seedPath)} -> ${path.relative(ROOT, outPath)} ` +
  `(tasks=${data.tasks.length}, notes=${data.notes.length}, projects=${data.projects.length})`
);
