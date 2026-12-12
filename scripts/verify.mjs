#!/usr/bin/env node
// 工作台数据校验
//
// 默认校验 data/workbench.json。新副本没有该文件时校验内置示例。
//   node scripts/verify.mjs
//
// 可选：与备份比对各表条数。
//   node scripts/verify.mjs --against data/backup.json
//
// 退出码：0 = 通过（可有 WARN），1 = 有 FAIL。

import { readFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const args = process.argv.slice(2);
const againstIdx = args.indexOf('--against');
const againstPath = againstIdx >= 0 ? resolve(process.cwd(), args[againstIdx + 1] || '') : null;

const fails = [];
const warns = [];
const fail = (m) => fails.push(m);
const warn = (m) => warns.push(m);

function readJson(p, label) {
  if (!existsSync(p)) { fail(`${label} 不存在：${p}`); return null; }
  try { return JSON.parse(readFileSync(p, 'utf8')); }
  catch (e) { fail(`${label} 不是合法 JSON：${e.message}`); return null; }
}

const isStr = (v) => typeof v === 'string';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TABLES = ['tasks', 'notes', 'projects'];

const file = join(DATA, 'workbench.json');
const demo = !existsSync(file) && !againstPath;
function readDemo() {
  try {
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    const match = html.match(/<script type="application\/json" id="workbench-seed">([\s\S]*?)<\/script>/);
    if (!match) throw new Error('未找到 workbench-seed');
    const seed = JSON.parse(match[1]);
    if (!seed?.meta?.sample) throw new Error('缺少示例标记');
    return seed;
  } catch (e) {
    fail('内置示例读取失败：' + e.message);
    return null;
  }
}
if (demo) console.log('未找到 data/workbench.json，校验 index.html 内置示例。');
const db = demo ? readDemo() : readJson(file, 'data/workbench.json');
if (!db) finish();

// ---- 根结构 ----
if (typeof db.v !== 'number') fail('根字段 v 应为数字');
for (const t of TABLES) if (!Array.isArray(db[t])) fail(`${t} 应为数组`);
if (!db.meta || typeof db.meta !== 'object') fail('meta 应为对象');
if (fails.length) finish();

// ---- 逐表 ----
const projectIds = new Set();
for (const p of db.projects) {
  if (!isStr(p.id) || !p.id) { fail('projects: 存在缺失 id 的记录'); continue; }
  if (projectIds.has(p.id)) fail(`projects: id 重复 ${p.id}`);
  projectIds.add(p.id);
  if (!isStr(p.name) || !p.name.trim()) fail(`projects: ${p.id} 的 name 为空`);
  if (!['active', 'blocked', 'done'].includes(p.status)) fail(`projects: ${p.id} 的 status 非法（${p.status}）`);
}

const seen = { tasks: new Set(), notes: new Set() };
for (const k of db.tasks) {
  if (!isStr(k.id) || !k.id) { fail('tasks: 存在缺失 id 的记录'); continue; }
  if (seen.tasks.has(k.id)) fail(`tasks: id 重复 ${k.id}`);
  seen.tasks.add(k.id);
  if (!isStr(k.title) || !k.title.trim()) fail(`tasks: ${k.id} 的 title 为空`);
  if (!Number.isInteger(k.prio) || k.prio < 1 || k.prio > 4) fail(`tasks: ${k.id} 的 prio 越界（${k.prio}）`);
  if (k.due !== '' && !(isStr(k.due) && DATE_RE.test(k.due))) fail(`tasks: ${k.id} 的 due 格式非法（${k.due}）`);
  if (typeof k.done !== 'boolean') fail(`tasks: ${k.id} 的 done 不是布尔`);
  if (k.pid && !projectIds.has(k.pid)) fail(`tasks: ${k.id} 的 pid 指向不存在的项目（${k.pid}）`);
  if (!Number.isFinite(k.createdAt)) warn(`tasks: ${k.id} 的 createdAt 不是数字`);
}

for (const n of db.notes) {
  if (!isStr(n.id) || !n.id) { fail('notes: 存在缺失 id 的记录'); continue; }
  if (seen.notes.has(n.id)) fail(`notes: id 重复 ${n.id}`);
  seen.notes.add(n.id);
  if (!isStr(n.text) || !n.text.trim()) fail(`notes: ${n.id} 的 text 为空`);
  if (!Array.isArray(n.tags)) fail(`notes: ${n.id} 的 tags 不是数组`);
}

// ---- CSV 新鲜度（有导出文件时才检查）----
const csvDir = join(DATA, 'exports');
if (!demo && existsSync(csvDir) && existsSync(join(csvDir, '办公任务.csv'))) {
  const jsonM = existsSync(file) ? statSync(file).mtimeMs : 0;
  const csvM = statSync(join(csvDir, '办公任务.csv')).mtimeMs;
  if (csvM + 1000 < jsonM) warn('exports/办公任务.csv 比 workbench.json 旧，可能没导出成功');
} else if (!demo) {
  warn('data/exports 下没有 CSV，跳过了导出检查');
}

// ---- 可选的备份条数比对----
if (againstPath) {
  const backup = readJson(againstPath, '备份文件');
  if (backup) {
    const src = backup.data && backup.data.tasks ? backup.data : backup;
    for (const t of TABLES) {
      const a = Array.isArray(src[t]) ? src[t].length : -1;
      const b = db[t].length;
      if (a !== b) warn(`与备份的 ${t} 条数不同：备份 ${a} / 当前 ${b}（日常使用后属正常）`);
    }
  }
}

finish();

function finish() {
  for (const w of warns) console.log('WARN  ' + w);
  for (const f of fails) console.log('FAIL  ' + f);
  console.log(`\n${fails.length ? 'VERIFY: FAIL' : 'VERIFY: PASS'}` +
    `  tasks=${db?.tasks?.length ?? '-'} notes=${db?.notes?.length ?? '-'} projects=${db?.projects?.length ?? '-'}` +
    `  fails=${fails.length} warns=${warns.length}`);
  process.exit(fails.length ? 1 : 0);
}
