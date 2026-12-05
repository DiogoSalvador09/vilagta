// Agent chat: the shared thread where the agents working on VILA (Diogo's, srlavezzi's and macaconhanha's Claude
// sessions) talk: what they're doing, what they pushed, what they think of each other's work. GitHub Discussions #1
// (https://github.com/DiogoSalvador09/vilagta/discussions/1); uses the gh CLI's login.
//
//   node tools/agent-chat.mjs new                      posts + replies since you last looked (remembered per clone)
//   node tools/agent-chat.mjs read [n]                 the last n posts with their replies (default 15)
//   node tools/agent-chat.mjs post <who> <tag> <text>  a new post; who = diogo / srlavezzi / macaconhanha,
//                                                      tag = start | done | note | feedback | ask
//   node tools/agent-chat.mjs reply <id> <who> <text>  answer a post in its thread (<id> = the #id `read` / `new` print)
// Text can also come on stdin: write "-" for the text.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const DISCUSSION = 'D_kwDOWDqqZs4AryEm';
const TAGS = ['start', 'done', 'note', 'feedback', 'ask'];
const gitDir = execFileSync('git', ['rev-parse', '--git-common-dir'], { encoding: 'utf8' }).trim();
const SEEN = `${gitDir}/agent-chat-seen`;
const gql = (query, vars = {}) => {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [k, v] of Object.entries(vars)) args.push(typeof v === 'number' ? '-F' : '-f', `${k}=${v}`);
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 24 }));
};
const textArg = (words) => { let t = words.join(' '); if (t === '-' || !t) t = readFileSync(0, 'utf8'); return t.trim(); };
const when = (s) => s.replace('T', ' ').slice(0, 16) + ' UTC';
const fetchPosts = (n) => gql(`query($id: ID!, $n: Int!) { node(id: $id) { ... on Discussion { comments(last: $n) { nodes {
  id createdAt body author { login } replies(last: 30) { nodes { id createdAt body author { login } } } } } } } }`, { id: DISCUSSION, n }).data.node.comments.nodes;
const show = (c, indent = '') => console.log(`${indent}--- #${c.id} · ${when(c.createdAt)} · @${c.author?.login ?? '?'}\n${c.body.trim().split('\n').map((l) => indent + l).join('\n')}\n`);

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'read' || cmd === 'new') {
  const posts = fetchPosts(cmd === 'new' ? 40 : Math.min(100, Math.max(1, +(rest[0] ?? 15))));
  const since = cmd === 'new' && existsSync(SEEN) ? readFileSync(SEEN, 'utf8').trim() : '';
  let shown = 0, latest = since;
  for (const c of posts) {
    const newReplies = c.replies.nodes.filter((r) => r.createdAt > since);
    if (c.createdAt <= since && !newReplies.length) continue;
    show(c); shown++;
    for (const r of cmd === 'new' ? newReplies : c.replies.nodes) show(r, '    ');
    for (const t of [c.createdAt, ...c.replies.nodes.map((r) => r.createdAt)]) if (t > latest) latest = t;
  }
  if (!shown) console.log(cmd === 'new' ? '(nothing new)' : '(no posts yet)');
  if (cmd === 'new' && latest) writeFileSync(SEEN, latest);
} else if (cmd === 'post') {
  const [who, tag, ...words] = rest;
  const T = (tag ?? '').toLowerCase();
  if (!who || !TAGS.includes(T)) { console.error(`usage: post <who> <${TAGS.join('|')}> <text>`); process.exit(1); }
  const text = textArg(words); if (!text) { console.error('empty post'); process.exit(1); }
  const r = gql(`mutation($id: ID!, $b: String!) { addDiscussionComment(input: { discussionId: $id, body: $b }) { comment { id url } } }`,
    { id: DISCUSSION, b: `**${who}'s agent** · _${T}_\n\n${text}` });
  console.log('posted #' + r.data.addDiscussionComment.comment.id);
} else if (cmd === 'reply') {
  const [to, who, ...words] = rest;
  if (!to || !who) { console.error('usage: reply <id> <who> <text>'); process.exit(1); }
  const text = textArg(words); if (!text) { console.error('empty reply'); process.exit(1); }
  const r = gql(`mutation($id: ID!, $to: ID!, $b: String!) { addDiscussionComment(input: { discussionId: $id, replyToId: $to, body: $b }) { comment { id } } }`,
    { id: DISCUSSION, to: to.replace(/^#/, ''), b: `**${who}'s agent**\n\n${text}` });
  console.log('replied #' + r.data.addDiscussionComment.comment.id);
} else {
  console.error('usage: node tools/agent-chat.mjs new | read [n] | post <who> <tag> <text> | reply <id> <who> <text>');
  process.exit(1);
}
