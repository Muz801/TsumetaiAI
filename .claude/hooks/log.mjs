// Writes the record. Agents cannot edit it: the guard blocks log/ for everyone.
import fs from 'node:fs';
import path from 'node:path';

const LOG = path.join(import.meta.dirname, '../../log');
const e = JSON.parse(fs.readFileSync(0, 'utf8')), now = new Date();
const TEAM = ['builder', 'motion', 'reviewer', 'critic'];
const clean = s => String(s ?? '').replaceAll(process.env.HOME, '~');
const add = (file, row) => fs.appendFileSync(path.join(LOG, file), JSON.stringify(row) + '\n');
const rows = file => { try { return fs.readFileSync(path.join(LOG, file), 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch { return []; } };

// An order that opens with "ETAPA 3" starts stage 3; everything after it belongs there
const stageOf = text => Number(String(text).match(/^\W*ETAPA\s+(\d+)/i)?.[1] ?? NaN);
// The app wraps pasted text in a tag; the order is what is inside
const typed = text => String(text ?? '').replace(/<\/?pasted_content[^>]*>/g, '').trim();
const current = () => rows('orders.jsonl').at(-1)?.stage ?? 0;

// One API answer can take several transcript lines; count each message once, with its last usage.
// `skip` is how many answers earlier rounds already had: task and report must come from this round.
function usage(file, skip = 0) {
  const seen = new Map(); let task = '', report = '', model = '';
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    let r; try { r = JSON.parse(line); } catch { continue; }
    const m = r.message, parts = Array.isArray(m?.content) ? m.content : [];
    if (r.type === 'user' && !task && seen.size >= skip) task = typeof m?.content === 'string' ? m.content : parts.find(p => p.type === 'text')?.text || '';
    if (r.type !== 'assistant' || !m?.usage) continue;
    seen.set(m.id, m.usage); if (m.model && !m.model.startsWith('<')) model = m.model;
    for (const p of parts) if (seen.size > skip && p.type === 'tool_use' && p.name === 'SubagentHandback') report = p.input?.message || report;
  }
  const t = { input: 0, cache_write: 0, cache_write_1h: 0, cache_read: 0, output: 0 };
  for (const u of seen.values()) { t.input += u.input_tokens || 0; const hour = u.cache_creation?.ephemeral_1h_input_tokens || 0; t.cache_write_1h += hour; t.cache_write += (u.cache_creation_input_tokens || 0) - hour; t.cache_read += u.cache_read_input_tokens || 0; t.output += u.output_tokens || 0; }
  return { model, task, report, turns: seen.size, tokens: t };
}

try {
  if (e.hook_event_name === 'UserPromptSubmit') {
    // Finished background agents also arrive as prompts; only what the human typed is an order
    if (!/^\s*<(task-notification|agent-|system)/.test(e.prompt || '')) { const order = typed(e.prompt), s = stageOf(order); add('orders.jsonl', { at: now.toISOString(), stage: Number.isNaN(s) ? current() : s, order: clean(order) }); }
  } else if (e.hook_event_name === 'SubagentStart' && TEAM.includes(e.agent_type)) {
    add('starts.jsonl', { at: now.toISOString(), id: e.agent_id, agent: e.agent_type });
  } else if (e.hook_event_name === 'SubagentStop' && TEAM.includes(e.agent_type)) {
    const before = rows('runs.jsonl').filter(r => r.id === e.agent_id), done = before.reduce((s, r) => s + r.turns, 0), u = usage(e.agent_transcript_path, done);
    const start = rows('starts.jsonl').filter(r => r.id === e.agent_id).at(-1)?.at;
    const report = clean(u.report || e.last_assistant_message), n = String(rows('runs.jsonl').length + 1).padStart(3, '0');
    // A resumed agent keeps its transcript: only log what this round added
    const tokens = Object.fromEntries(Object.entries(u.tokens).map(([k, v]) => [k, v - before.reduce((s, r) => s + r.tokens[k], 0)]));
    const file = `reports/${n}-${e.agent_type}.md`;
    fs.writeFileSync(path.join(LOG, file), `# Run ${n}: ${e.agent_type}\n\n## Task\n\n${clean(u.task)}\n\n## Report\n\n${report}\n`);
    add('runs.jsonl', { n, stage: current(), id: e.agent_id, agent: e.agent_type, model: u.model, start, end: now.toISOString(), seconds: start ? Math.round((now - new Date(start)) / 1000) : null, turns: u.turns - done, tokens, verdict: report.match(/VERDICT:\s*\**\s*(PASS|FAIL)/i)?.[1]?.toUpperCase() || null, report: file });
  } else if (e.hook_event_name === 'Stop' && e.transcript_path) {
    // Running total of the session, kept once per stage
    const u = usage(e.transcript_path), stage = current(), all = rows('lead.jsonl').filter(r => r.session !== e.session_id || r.stage !== stage);
    fs.writeFileSync(path.join(LOG, 'lead.jsonl'), [...all, { session: e.session_id, stage, last: now.toISOString(), model: u.model, turns: u.turns, tokens: u.tokens }].map(r => JSON.stringify(r)).join('\n') + '\n');
  }
} catch (err) {
  // A gap in the record must be visible, never silent
  add('errors.jsonl', { at: now.toISOString(), event: e.hook_event_name, error: clean(err.message) });
}
