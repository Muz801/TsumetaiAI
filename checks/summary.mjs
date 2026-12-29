// node checks/summary.mjs      → the whole project
// node checks/summary.mjs 3    → only stage 3
import fs from 'node:fs';
const read = f => { try { return fs.readFileSync(new URL(`../log/${f}`, import.meta.url), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };
const only = process.argv[2] === undefined ? null : Number(process.argv[2]), here = r => only === null || r.stage === only;

// USD per million tokens, platform.claude.com pricing, read on 2026-12-27
const PRICE = { 'claude-opus-5-6': [4, 5, 8, .2, 20], 'claude-sonnet-5-6': [2, 2.5, 4, .1, 10] }, KEYS = ['input', 'cache_write', 'cache_write_1h', 'cache_read', 'output'];
const cost = r => PRICE[r.model] ? KEYS.reduce((s, k, i) => s + r.tokens[k] * PRICE[r.model][i], 0) / 1e6 : NaN;

// The lead's rows are running totals per session: take away what earlier stages had
const totals = read('lead.jsonl');
const lead = totals.map(r => { const before = totals.filter(x => x.session === r.session && x.last < r.last).at(-1); return { ...r, agent: 'lead', turns: r.turns - (before?.turns || 0), tokens: Object.fromEntries(KEYS.map(k => [k, r.tokens[k] - (before?.tokens[k] || 0)])) }; }).filter(here);
const runs = read('runs.jsonl').filter(here), sum = (list, f) => list.reduce((s, r) => s + f(r), 0), k = n => (n / 1000).toFixed(1) + 'k';
const row = (name, list, count = list.length) => `| ${name} | ${[...new Set(list.map(r => r.model))].join(', ') || '-'} | ${count} | ${(sum(list, r => r.seconds || 0) / 60).toFixed(1)} | ${k(sum(list, r => r.tokens.input + r.tokens.cache_write + r.tokens.cache_write_1h))} | ${k(sum(list, r => r.tokens.cache_read))} | ${k(sum(list, r => r.tokens.output))} | $${sum(list, cost).toFixed(2)} | ${list.filter(r => r.verdict === 'FAIL').length} |`;
const stages = new Set([...lead, ...runs].map(r => r.stage).sort());
console.log([only === null ? `Whole project, stages: ${[...stages].join(', ') || 'none'}` : `Stage ${only}`, '',
  '| Agent | Model | Runs | Minutes | New input | Cached input | Output | API price | FAIL verdicts |', '| - | - | - | - | - | - | - | - | - |',
  ...['builder', 'motion', 'reviewer', 'critic'].map(a => [a, runs.filter(r => r.agent === a)]).filter(([, l]) => l.length).map(([a, l]) => row(a, l)),
  row('lead', lead, '-'), row('**Total**', [...runs, ...lead], runs.length), '',
  'API price is what these tokens cost at list price. The work ran on a subscription, so it was not billed this way.',
  'The turn the lead is on right now is counted when it ends.'].join('\n'));
