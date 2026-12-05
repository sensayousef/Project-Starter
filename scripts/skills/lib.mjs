// Shared helpers for the skill scripts. Node standard library only.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CATALOG_PATH = join(ROOT, 'skills', 'catalog.json');
export const INDEX_PATH = join(ROOT, 'skills', 'index.tsv');

export const loadCatalog = () => JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));

// Rough estimate (4 characters per token), good enough to compare and budget.
export const tokens = (text) => Math.ceil(text.length / 4);

// Reads the flat `key: value` frontmatter that SKILL.md files use, including folded blocks.
export function parseSkill(text) {
  const match = text.replace(/^﻿/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { fm: null, body: text };
  const lines = match[1].split(/\r?\n/);
  const fm = {};
  for (let i = 0; i < lines.length; i += 1) {
    const kv = lines[i].match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2].trim();
    if (value === '' || /^[>|][+-]?$/.test(value)) {
      const block = [];
      while (i + 1 < lines.length && /^(\s+|$)/.test(lines[i + 1])) block.push(lines[(i += 1)].trim());
      value = block.join(' ').trim();
    } else {
      while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) value += ` ${lines[(i += 1)].trim()}`;
    }
    fm[kv[1]] = value.replace(/^["']|["']$/g, '');
  }
  return { fm, body: match[2] };
}

export const readIndex = (path = INDEX_PATH) => {
  const [header, ...rows] = readFileSync(path, 'utf8').split('\n').filter((l) => l && !l.startsWith('#'));
  const keys = header.split('\t');
  return rows.map((row) => Object.fromEntries(row.split('\t').map((v, i) => [keys[i], v])));
};
