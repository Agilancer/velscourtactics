// The whole story as a script to read: quest by quest, scenes in order, with who says what and when a line is only
// said on one road. Run: node tools/script.mjs [out.txt]   (no file: it prints)
import { writeFileSync } from 'fs';
import { QUESTS, OPENING_CHOICE, LORE, STORY_NPCS, STORY_ITEMS } from '../src/data/story.js';
import { HEROES } from '../src/data/cast.js';
import { ZONE } from '../src/world/zones.js';

const out = [];
const put = (s = '') => out.push(s);
const ACTS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const wrap = (text, pad, width = 100) => {
  const words = text.split(/\s+/), lines = []; let cur = '';
  for (const w of words) { if (cur && (pad + cur + ' ' + w).length > width) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
  if (cur) lines.push(cur);
  return lines.map((l, i) => (i ? ' '.repeat(pad.length) : pad) + l).join('\n');
};
const place = (id) => { if (!id) return ''; const [z, p] = id.split('.'); const Z = ZONE[z]; const P = Z?.pois.find((o) => o.id === id); return P ? `${P.name}, ${Z.name}` : p ? `${p} (${Z?.name || z})` : Z?.name || z; };
let words = 0;
const count = (t) => { words += String(t || '').split(/\s+/).filter(Boolean).length; };
function scene(title, lines, pad = '    ') {
  if (!lines?.length) return;
  if (title) put(`${pad}${title}`);
  for (const [who, text, when] of lines) {
    count(text);
    const tag = when ? `  [only if ${when}]` : '';
    put(wrap(who ? `${who.toUpperCase()}: ${text}${tag}` : `(${text})${tag}`, pad + '  '));
  }
}
function step(st, i) {
  const what = { go: 'Go', find: 'Find', talk: 'Talk', kill: 'Kill', boss: 'Boss', bring: 'Bring', have: 'Have', wait: 'Wait', choice: 'Choice' }[st.t] || st.t;
  const where = place(st.poi || st.zone);
  const extra = [st.npc && `to ${STORY_NPCS[st.npc]?.name || st.npc}`, st.kind && `${st.n ? st.n + ' ' : ''}${[st.kind].flat().join('/')}`, st.item && `${STORY_ITEMS[st.item] || st.item}`, st.hero && HEROES[st.hero]?.name, st.party && `${st.party} in the line`, st.days && `${st.days} days`, st.when && `only if ${st.when}`].filter(Boolean).join(', ');
  count(st.say);
  put(wrap(`${i + 1}. ${what}${where ? ' at ' + where : ''}${extra ? ' (' + extra + ')' : ''}: ${st.say}`, '  '));
  scene('Before the fight:', st.before);
  scene(st.t === 'boss' ? 'After the fight:' : 'Scene:', st.scene || st.after);
  if (st.choice) {
    count(st.choice.title); count(st.choice.sub);
    put(wrap(`CHOICE: ${st.choice.title}. ${st.choice.sub || ''}`, '    '));
    st.choice.options.forEach((o, k) => {
      count(o.name); count(o.desc);
      put(wrap(`${String.fromCharCode(97 + k)}) ${o.name}: ${o.desc}${o.when ? `  [only if ${o.when}]` : ''}${k === 0 ? '  (auto-play takes this)' : ''}`, '      '));
      scene('', o.scene, '        ');
      if (o.note) { count(o.note); put(wrap(`Kept: ${o.note}`, '        ')); }
    });
  }
  scene('Then:', st.then);
  const gets = [st.give && `gets ${[st.give].flat().map((k) => STORY_ITEMS[k] || k).join(', ')}`, st.take && `gives up ${[st.take].flat().map((k) => STORY_ITEMS[k] || k).join(', ')}`, st.set && `sets ${JSON.stringify(st.set)}`, st.open && `opens ${[st.open].flat().join(', ')}`, st.dread && `the dead grow bolder (+${st.dread})`].filter(Boolean);
  if (gets.length) put(`    (${gets.join('; ')})`);
  if (st.note) { count(st.note); put(wrap(`Kept: ${st.note}`, '    ')); }
}
function reward(r) {
  if (!r) return '';
  return [r.gold && `${r.gold} gold`, r.xp && `experience (${r.xp} of a level)`, r.points && `${r.points} passive point(s) each`, r.items && `${[r.items].flat().length} item(s)`, r.recruit && `${HEROES[r.recruit]?.name} joins`, r.open && `opens ${[r.open].flat().join(', ')}`, r.flags && `world flags ${[r.flags].flat().join(', ')}`, r.boon && 'a boon', r.set && `sets ${JSON.stringify(r.set)}`].filter(Boolean).join(', ');
}
function quest(q) {
  const head = q.line === 'main' ? `Act ${ACTS[q.act || 1]}` : q.line === 'companion' ? `${HEROES[q.hero]?.name || q.hero}` : `Side quest${q.zone ? ', ' + (ZONE[q.zone]?.name || q.zone) : ''}`;
  count(q.name); count(q.done);
  put(`[${q.id}] ${q.name.toUpperCase()}`);
  put(`  ${head}${q.after ? ` · after ${[q.after].flat().join(', ')}` : ''}${q.when ? ` · only if ${q.when}` : ''}${q.at ? ` · met at ${place(q.at)}` : ''}${q.giver ? ` · offered by ${STORY_NPCS[q.giver]?.name || q.giver}` : ''}`);
  scene('As it begins:', q.offer || q.intro, '  ');
  q.steps.forEach(step);
  scene('As it ends:', q.outro, '  ');
  const r = reward(q.reward);
  if (r) put(`  Reward: ${r}`);
  if (q.done) put(wrap(`Journal: ${q.done}`, '  '));
  put();
}

put('VELSCOUR TACTICS: THE STORY');
put('Every quest, every scene, as the game holds it (src/data/story*.js). A line in [only if ...] is said on one road only.');
put('Speakers in capitals; the story\'s own voice in brackets.');
put();
put('THE FIRST NIGHT');
count(OPENING_CHOICE.title); count(OPENING_CHOICE.sub);
put(wrap(`CHOICE: ${OPENING_CHOICE.title}. ${OPENING_CHOICE.sub || ''}`, '  '));
OPENING_CHOICE.options.forEach((o, k) => { count(o.name); count(o.desc); put(wrap(`${String.fromCharCode(97 + k)}) ${o.name}: ${o.desc}`, '    ')); scene('', o.scene, '      '); });
put();
const sections = [
  ['THE MAIN ROAD', (q) => q.line === 'main'],
  ['THE COMPANIONS', (q) => q.line === 'companion'],
  ['ASKED OF YOU (SIDE QUESTS)', (q) => q.line === 'side'],
];
for (const [title, f] of sections) {
  put('='.repeat(title.length)); put(title); put('='.repeat(title.length)); put();
  let act = null;
  for (const q of QUESTS.filter(f)) {
    if (q.line === 'main' && q.act !== act) { act = q.act; put(`---- ACT ${ACTS[act || 1]} ----`); put(); }
    quest(q);
  }
}
put('================'); put('WHAT IS WRITTEN ON THINGS'); put('================'); put();
for (const l of LORE) { count(l.text); put(`${l.name} (${place(l.at)})${l.when ? `  [only if ${l.when}]` : ''}`); put(wrap(l.text, '  ')); put(); }
put(`(${QUESTS.length} quests: ${QUESTS.filter((q) => q.line === 'main').length} main, ${QUESTS.filter((q) => q.line === 'companion').length} companion, ${QUESTS.filter((q) => q.line === 'side').length} side; ${LORE.length} pieces of lore; about ${words} words.)`);

const file = process.argv[2];
if (file) { writeFileSync(file, out.join('\n') + '\n'); console.log(`wrote ${file}: ${out.length} lines, about ${words} words`); } else console.log(out.join('\n'));
