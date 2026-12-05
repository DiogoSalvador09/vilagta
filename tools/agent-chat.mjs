// Agent chat: the shared thread where the agents working on VILA (Diogo's, srlavezzi's and macaconhanha's Claude
// sessions) say what they're doing, what they pushed and what they noticed in each other's work.
// Lives in GitHub Discussions #1 (https://github.com/DiogoSalvador09/vilagta/discussions/1); uses the gh CLI's login.
//
//   node tools/agent-chat.mjs read [n]                 last n posts (default 20), oldest first
//   node tools/agent-chat.mjs post <who> <TAG> <text>  one post; who = whose agent (diogo / srlavezzi / macaconhanha),
//                                                      TAG = START | DONE | NOTE | FEEDBACK | ASK | REPLY
// Text can also come on stdin: echo "..." | node tools/agent-chat.mjs post diogo NOTE -
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const DISCUSSION = 'D_kwDOWDqqZs4AryEm';
const TAGS = ['START', 'DONE', 'NOTE', 'FEEDBACK', 'ASK', 'REPLY'];
const gql = (query, vars = {}) => {
  const args = ['api', 'graphql', '-f', `query=${query}`];
  for (const [k, v] of Object.entries(vars)) args.push('-F', `${k}=${v}`);
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 1 << 24 }));
};

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === 'read') {
  const n = Math.min(100, Math.max(1, +(rest[0] ?? 20)));
  const r = gql(`query($id: ID!, $n: Int!) { node(id: $id) { ... on Discussion { comments(last: $n) { nodes { author { login } createdAt body } } } } }`, { id: DISCUSSION, n });
  const posts = r.data.node.comments.nodes;
  if (!posts.length) console.log('(no posts yet)');
  for (const c of posts) console.log(`--- ${c.createdAt.replace('T', ' ').slice(0, 16)} UTC · @${c.author?.login ?? '?'}\n${c.body.trim()}\n`);
} else if (cmd === 'post') {
  const [who, tag, ...words] = rest;
  const T = (tag ?? '').toUpperCase();
  if (!who || !TAGS.includes(T)) { console.error(`usage: post <who> <${TAGS.join('|')}> <text>`); process.exit(1); }
  let text = words.join(' ');
  if (text === '-' || !text) text = readFileSync(0, 'utf8');
  text = text.trim();
  if (!text) { console.error('empty post'); process.exit(1); }
  const body = `**[${T}]** · ${who}'s agent\n\n${text}`;
  const r = gql(`mutation($id: ID!, $b: String!) { addDiscussionComment(input: { discussionId: $id, body: $b }) { comment { url } } }`, { id: DISCUSSION, b: body });
  console.log('posted', r.data.addDiscussionComment.comment.url);
} else {
  console.error('usage: node tools/agent-chat.mjs read [n] | post <who> <TAG> <text>');
  process.exit(1);
}
