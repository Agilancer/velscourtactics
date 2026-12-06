// The story's part of the Journal: the main road, what the companions have asked, what strangers have asked, and
// what is over, each with the step in hand and what has been written down about it (game/quests.js keeps it all).
import { el, esc } from '../core/util.js';
import { activeQuests, doneQuests, storyOf } from '../game/quests.js';
import { STORY_ITEMS } from '../data/story.js';
import { HEROES } from '../data/cast.js';
import { ZONE } from '../world/zones.js';
import { fresh } from '../game/chronicle.js';
import { goodsPic, ic } from './art.js';

const ACTS = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const where = (q, step) => ZONE[step?.zone || q.zone || (q.at || '').split('.')[0]]?.name || '';

function questRow(ui, st, { q, s, step, say, prog }) {
  const f = fresh(st).story || {};
  const head = q.line === 'main' ? `Act ${ACTS[q.act || 1]}` : q.line === 'companion' ? (HEROES[q.hero]?.name.split(' ')[0] || 'A companion') : 'Asked of you';
  const place = where(q, step);
  const bar = prog ? `<i class="qbar"><u style="width:${Math.round(100 * prog[0] / Math.max(1, prog[1]))}%"></u></i>` : '';
  const count = prog ? ` <b>${prog[0]}/${prog[1]}</b>` : '';
  const last = (s.log || []).slice(-2).map((t) => `<em>${esc(t)}</em>`).join('');
  const r = ui.row(`<b>${esc(q.name)}</b>${f[q.id] ? '<i class="newtag">new</i>' : ''}<small>${esc(head)}${place ? ' · ' + esc(place) : ''}</small><span>${esc(say)}${count}</span>${last ? `<span class="qlog">${last}</span>` : ''}${bar}`, [], goodsPic(ic(q.line === 'main' ? 'quest_ready' : 'quest_busy'), 'mark'));
  r.classList.add('story', 'q-' + q.line);
  return r;
}

export function drawStory(ui, b) {
  const st = ui.g.st, sto = storyOf(st), act = activeQuests(st);
  const groups = [['main', 'The road'], ['companion', 'Your companions'], ['side', 'Asked of you']];
  for (const [line, title] of groups) {
    const list = act.filter((a) => a.q.line === line && a.step);
    if (!list.length) continue;
    b.append(el('h4', '', title));
    for (const a of list) b.append(questRow(ui, st, a));
  }
  const items = Object.entries(sto.items).filter(([, n]) => n > 0);
  if (items.length) {
    b.append(el('h4', '', 'Carried'));
    b.append(el('div', 'note', items.map(([k, n]) => esc(STORY_ITEMS[k] || k) + (n > 1 ? ` (${n})` : '')).join('<br>')));
  }
  const done = doneQuests(st);
  if (done.length) {
    b.append(el('h4', '', `Over and done (${done.length})`));
    for (const q of done.slice(0, 30)) {
      const r = ui.row(`<b>${esc(q.name)}</b><span>${esc(q.done || '')}</span>`, [], goodsPic(ic('quest'), 'mark'));
      r.classList.add('done', 'story');
      b.append(r);
    }
  }
  const f = fresh(st);
  if (f.story) for (const id in f.story) delete f.story[id];
}
