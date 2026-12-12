#!/usr/bin/env node
/**
 * Generate the three CSV files from data/workbench.json into data/exports.generated/:
 *   - 办公任务.csv
 *   - 灵感速记表.csv
 *   - 项目表.csv
 *
 * Format matches data/exports/ originals exactly:
 *   - UTF-8 with BOM (EF BB BF)
 *   - CRLF (\r\n) line endings (including inside quoted multiline fields), no trailing newline
 *   - Booleans as TRUE / FALSE
 *   - Dates as YYYY-MM-DDT00:00:00Z (local timezone day, matching index.html localDay)
 *
 * Usage:
 *   node scripts/export-csv.mjs [workbenchPath] [outputDir]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const DEFAULT_WORKBENCH = path.join(ROOT, 'data', 'workbench.json');
const DEFAULT_OUT_DIR = path.join(ROOT, 'data', 'exports.generated');

const workbenchPath = process.argv[2] ? path.resolve(process.argv[2]) : DEFAULT_WORKBENCH;
const outDir = process.argv[3] ? path.resolve(process.argv[3]) : DEFAULT_OUT_DIR;

const BOM = '\uFEFF';
const CRLF = '\r\n';

/**
 * Format timestamp (ms) as local YYYY-MM-DD, matching index.html's localDay().
 */
function localDay(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTimestampDate(ts) {
  return ts ? formatDueDate(localDay(ts)) : '';
}

function formatDueDate(due) {
  return typeof due === 'string' && /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(due)
    ? `${due.slice(0, 10)}T00:00:00Z` : '';
}

function statusToText(status) {
  if (status === 'done') return '已完成';
  if (status === 'blocked') return '卡住';
  return '进行中';
}

function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  // Normalize embedded newlines to CRLF to match the browser export.
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, CRLF);
  if (normalized.includes(',') || normalized.includes('"') || normalized.includes('\n') || normalized.includes('\r')) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function serializeCsv(headers, rows) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return BOM + lines.join(CRLF);
}

const data = JSON.parse(fs.readFileSync(workbenchPath, 'utf8'));
const records = rows => Array.isArray(rows)
  ? rows.filter(row => row !== null && typeof row === 'object' && !Array.isArray(row)) : [];
const tasks = records(data.tasks);
const notes = records(data.notes);
const projects = records(data.projects);

const projectNameById = new Map(projects.map((p) => [p.id, p.name ?? '']));
const recordId = row => row.remoteId || row.id;

// 1. 办公任务.csv
const taskHeaders = ['_id', '优先级', '创建日期', '截止日期', '所属项目', '是否完成', '标题'];
const taskRows = tasks.map((t) => [
  recordId(t),
  Number(t.prio) || '',
  formatTimestampDate(t.createdAt),
  formatDueDate(t.due),
  t.pid ? (projectNameById.get(t.pid) ?? '') : '',
  t.done ? 'TRUE' : 'FALSE',
  t.title ?? '',
]);

// 2. 灵感速记表.csv
const noteHeaders = ['_id', '内容', '备注', '日期', '标签'];
const noteRows = notes.map((n) => [
  recordId(n),
  n.text ?? '',
  '',
  formatTimestampDate(n.createdAt),
  Array.isArray(n.tags) ? n.tags.join(',') : '',
]);

// 3. 项目表.csv
const projectHeaders = ['_id', '下一步', '卡点', '当前阶段', '状态', '项目名称'];
const projectRows = projects.map((p) => [
  recordId(p),
  p.next ?? '',
  p.blocker ?? '',
  p.stage ?? '',
  statusToText(p.status),
  p.name ?? '',
]);

fs.mkdirSync(outDir, { recursive: true });

const files = [
  { name: '办公任务.csv', content: serializeCsv(taskHeaders, taskRows), count: taskRows.length },
  { name: '灵感速记表.csv', content: serializeCsv(noteHeaders, noteRows), count: noteRows.length },
  { name: '项目表.csv', content: serializeCsv(projectHeaders, projectRows), count: projectRows.length },
];

for (const f of files) {
  const dest = path.join(outDir, f.name);
  fs.writeFileSync(dest, f.content, 'utf8');
  console.log(`Exported ${path.relative(ROOT, dest)} (${f.count} rows)`);
}
