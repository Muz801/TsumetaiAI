// Runs before every tool call. Exit code 2 blocks the call and tells the agent why.
// A prompt asks an agent to behave. This file makes it impossible not to.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = fs.realpathSync(path.join(import.meta.dirname, '../..'));
const input = JSON.parse(fs.readFileSync(0, 'utf8'));
const role = input.agent_type || 'lead', tool = input.tool_name || '', args = input.tool_input || {};

// What each role may write. Nobody can touch the checks, the design, the log or these rules.
const WRITES = {
  lead: [/^(BRIEF|DECISIONS|README|STAGES|TASKS)\.md$/],
  builder: [/^site\/(?!lib\/|img\/|js\/motion\.js$|css\/motion\.css$).+\.(html|css|js|svg)$/],
  motion: [/^site\/(js\/motion\.js|css\/motion\.css)$/],
  reviewer: [], critic: [],
};
// Whole commands, not prefixes: no pipes, no redirects, no chaining.
const COMMANDS = [/^node checks\/(check|summary)\.mjs( [\w=,.\/-]+)*$/, /^git (status|diff|log|show)( [\w=:.\/^~-]+)*$/, /^ls( -[a-zA-Z]+)?( [\w.\/-]+)?$/];
const LEAD_COMMANDS = [/^git add( (site|log|design|checks|evals|\.claude|\.gitignore|\w+\.md)[\w.\/-]*)+$/, /^git commit -m "[^"`$\\]+"$/];
const HARMLESS = new Set(['ToolSearch', 'TodoWrite', 'TaskCreate', 'TaskUpdate', 'TaskList', 'TaskGet', 'TaskStop', 'TaskOutput', 'SendMessage', 'SubagentHandback', 'AskUserQuestion', 'mcp__ccd_turn__update_plan', 'mcp__ccd_view__show_pane']);

function block(why) {
  try {
    fs.appendFileSync(path.join(ROOT, 'log/blocked.jsonl'), JSON.stringify({ at: new Date().toISOString(), agent: role, tool, tried: String(args.command || args.file_path || args.path || args.url || args.subagent_type || '').replaceAll(process.env.HOME, '~').slice(0, 200), why }) + '\n');
  } catch { /* the block matters more than the note */ }
  process.stderr.write(`Blocked: ${why}. Do not look for a way around it; report it if it stops your task.\n`);
  process.exit(2);
}
// Real path, even for a file that does not exist yet, so a symlink is not a way out
function real(p) {
  let abs = path.resolve(input.cwd || ROOT, p); const rest = [];
  while (!fs.existsSync(abs)) { rest.unshift(path.basename(abs)); abs = path.dirname(abs); }
  return path.join(fs.realpathSync(abs), ...rest);
}
const inside = (p, base) => p === base || p.startsWith(base + path.sep);
const relative = p => path.relative(ROOT, real(p));

if (HARMLESS.has(tool)) process.exit(0);

if (['Read', 'Glob', 'Grep'].includes(tool)) {
  const target = args.file_path || args.path || input.cwd || ROOT;
  // Claude Code stores long tool results next to the transcript; reading those back is fine
  const own = input.transcript_path ? input.transcript_path.replace(/\.jsonl$/, '') : null;
  if (!inside(real(target), ROOT) && !(own && inside(real(target), path.resolve(own)))) block('only files of this project can be read');
  if (/(^|\/)\.\.(\/|$)/.test(`${args.pattern || ''}/${args.glob || ''}`) && tool === 'Glob') block('the pattern leaves the project');
  process.exit(0);
}
if (['Write', 'Edit', 'NotebookEdit'].includes(tool)) {
  const file = relative(args.file_path || args.notebook_path || '');
  if (!(WRITES[role] || []).some(r => r.test(file))) block(`${role} cannot write ${file}`);
  process.exit(0);
}
if (tool === 'Bash') {
  const cmd = String(args.command || '').trim();
  const ok = [...COMMANDS, ...(role === 'lead' ? LEAD_COMMANDS : [])].some(r => r.test(cmd));
  if (!ok || cmd.includes('..') || / \//.test(cmd)) block(`command not on the list for ${role}`);
  process.exit(0);
}
if (tool === 'Agent' || tool === 'Task') {
  if (role !== 'lead') block('only the lead delegates');
  if (!['builder', 'motion', 'reviewer', 'critic'].includes(args.subagent_type)) block('that agent is not part of this team');
  // A model passed in the call would win over the one in the agent's file
  if (args.model || args.effort) block('model and effort are fixed in the agent file; call it again without them');
  process.exit(0);
}
if (tool.startsWith('mcp__Claude_Browser__')) {
  const urls = [args.url, ...(args.actions || []).map(a => a?.input?.url)].filter(Boolean);
  if (urls.some(u => !/^(back|forward|(https?:\/\/)?(localhost|127\.0\.0\.1)(:\d+)?(\/|\?|#|$))/.test(u))) block('the browser is only for the local page');
  if (/file_upload|request_access/.test(tool)) block('not needed here');
  process.exit(0);
}
block(`${tool} is not part of this project`);
