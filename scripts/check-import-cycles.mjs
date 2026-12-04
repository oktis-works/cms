// Import-cycle check for the packages/cms monolith (F1 exit gate).
//
// A cycle here is a loop of STATIC EVALUATION edges: `import` / `export ... from`
// statements whose specifiers carry runtime values. Excluded on purpose:
//   * type-only imports (`import type`, `export type`, `{ type X }`-only specifiers)
//     — erased at compile time, they cannot break ESM evaluation;
//   * dynamic `import()` — deferred by definition, the sanctioned way to break a
//     cycle (the CLI uses it deliberately for lazy command loading);
//   * comments and template literals — they embed example/theme source code that
//     looks like imports but never executes (e.g. generated/theme-assets.ts
//     templates containing `import Index from '../index'`).
// Regex-based on purpose: no dependency added for a check that only needs specifiers.
//
//   node scripts/check-import-cycles.mjs

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const ROOT = join(import.meta.dirname, '..', 'packages', 'cms', 'src');
const EXT = /\.(ts|tsx|js|jsx|mjs)$/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path, out);
    } else if (EXT.test(name) && !name.endsWith('.d.ts')) {
      out.push(path);
    }
  }
  return out;
}

// Removes template literals first (they contain `//` and quotes), then comments.
// Lookbehind keeps `://` inside strings intact when killing `//` line comments.
function stripNoise(code) {
  return code
    .replace(/`(?:\\[\s\S]|[^\\`])*`/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(?<!:)\/\/[^\n]*/g, '');
}

// Resolves a relative specifier to a file inside ROOT (index-file fallbacks).
// Supports the ESM `.js`-suffix style: `./foo.js` may live in `foo.ts`.
function resolveSpec(spec, from) {
  if (!spec.startsWith('.')) return null;
  const base = resolve(dirname(from), spec);
  const candidates = [base];
  if (base.endsWith('.js') || base.endsWith('.jsx')) {
    candidates.push(base.replace(/\.jsx?$/, '.ts'), base.replace(/\.jsx?$/, '.tsx'));
  }
  candidates.push(`${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.jsx`,
    join(base, 'index.ts'), join(base, 'index.tsx'), join(base, 'index.js'));
  for (const c of candidates) {
    try {
      if (statSync(c).isFile() && EXT.test(c) && c.startsWith(ROOT)) return c;
    } catch { /* not this candidate */ }
  }
  return null;
}

const STMT_RE = /(?:^|[\n;])\s*(?:import|export)\b([^'"]*?)from\s*['"]([^'"]+)['"]/g;
const SIDE_EFFECT_RE = /\bimport\s*['"]([^'"]+)['"]/g;

// 'type' only when the whole statement is type-only: `import type ...`, or every
// named specifier inside `{}` is `type`-prefixed (mixed `{ A, type B }` is a value).
function isTypeOnly(middle) {
  if (/^\s*type\b/.test(middle)) return true;
  const brace = middle.match(/\{([^}]*)\}/s);
  if (!brace) return false;
  const specs = brace[1].split(',').map((s) => s.trim()).filter(Boolean);
  return specs.length > 0 && specs.every((s) => /^type\s/.test(s));
}

const graph = new Map();
for (const file of walk(ROOT)) {
  const deps = new Set();
  const code = stripNoise(readFileSync(file, 'utf8'));
  for (const m of code.matchAll(STMT_RE)) {
    if (isTypeOnly(m[1])) continue;
    const target = resolveSpec(m[2], file);
    if (target && target !== file) deps.add(target);
  }
  for (const m of code.matchAll(SIDE_EFFECT_RE)) {
    const target = resolveSpec(m[1], file);
    if (target && target !== file) deps.add(target);
  }
  graph.set(file, deps);
}

// Tarjan SCC (iterative): any SCC with > 1 node is a cycle.
const index = new Map();
const low = new Map();
const onStack = new Set();
const stack = [];
let counter = 0;
const cycles = [];

for (const root of graph.keys()) {
  if (index.has(root)) continue;
  const work = [{ node: root, edges: [...graph.get(root)], i: 0 }];
  index.set(root, low.set(root, counter++).get(root));
  stack.push(root);
  onStack.add(root);

  while (work.length) {
    const frame = work[work.length - 1];
    if (frame.i < frame.edges.length) {
      const next = frame.edges[frame.i++];
      if (!index.has(next)) {
        index.set(next, low.set(next, counter++).get(next));
        stack.push(next);
        onStack.add(next);
        work.push({ node: next, edges: [...graph.get(next)], i: 0 });
      } else if (onStack.has(next)) {
        low.set(frame.node, Math.min(low.get(frame.node), index.get(next)));
      }
    } else {
      work.pop();
      if (work.length) {
        const parent = work[work.length - 1].node;
        low.set(parent, Math.min(low.get(parent), low.get(frame.node)));
      }
      if (low.get(frame.node) === index.get(frame.node)) {
        const scc = [];
        let n;
        do {
          n = stack.pop();
          onStack.delete(n);
          scc.push(n);
        } while (n !== frame.node);
        if (scc.length > 1) cycles.push(scc);
      }
    }
  }
}

if (cycles.length === 0) {
  console.log(`✓ no static import cycles in packages/cms/src (${graph.size} modules)`);
  process.exit(0);
}

console.error(`✗ ${cycles.length} import cycle(s) in packages/cms/src:\n`);
for (const scc of cycles) {
  console.error(`  cycle (${scc.length} files):`);
  for (const f of scc.sort()) console.error(`    ${relative(process.cwd(), f)}`);
}
process.exit(1);
