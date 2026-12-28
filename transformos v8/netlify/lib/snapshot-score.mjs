// The TransformOS score, out of 10. It is worked out here, on the server, so that nobody sees a score before the operator has
// checked it, and the way it is reached never leaves the server. The same sums as a snapshot run by hand: scoring-method/score.cjs
// in the project's files, so change both together.
//
// TransformOS gives the first score of each area. The operator can then move any of them, with a reason. The first score is kept
// beside the operator's, and neither it nor the reason is ever sent to the company.

const OM = 'Operating model', VIEWS = 'Six views of the business';
const AREAS = [ // group, name, and the answers that cover it (the keys are in snapshot-result.js)
  [OM, 'Strategy and direction', ['strategy0']], [OM, 'Operating model and structure', ['people0']], [OM, 'Processes and capabilities', ['operational0']],
  [OM, 'People and organisation', ['people1', 'operational1']], [OM, 'Technology and data', ['innovation1']], [OM, 'Governance and controls', ['governance0']],
  [OM, 'Culture and behaviours', ['culture0']], [OM, 'Customer experience', ['commercial1']], [OM, 'Commercial performance', ['commercial0', 'financial1']],
  [OM, 'Financial sustainability', ['financial0']], [OM, 'Innovation and future readiness', ['innovation0']],
  [VIEWS, 'Commercial health', ['commercial0', 'commercial1']], [VIEWS, 'Operational capability', ['operational0', 'operational1']],
  [VIEWS, 'Financial management', ['financial0', 'financial1']], [VIEWS, 'People and organisation', ['people0', 'people1']],
  [VIEWS, 'Innovation and future-readiness', ['innovation0', 'innovation1']], [VIEWS, 'Market position', ['market0', 'market1']]
];
export const ANSWERS = [...new Set(AREAS.flatMap(a => a[2]))];
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

// The first score of each area. An answer is a level from 1 to 5, and an area scores the average of its answers, times two.
// "could" is the same with every answer below 4 raised to 4.
export const firstScores = ans => AREAS.map(([group, name, from], i) => {
  const levels = from.map(k => ans[k]).filter(Boolean);
  return { key: 'a' + i, group, name, from, ...(levels.length && { today: mean(levels) * 2, could: mean(levels.map(v => Math.max(v, 4))) * 2 }) };
});

// The scores as they stand, with the operator's changes in place of the first ones. A group scores the average of its areas, and
// the total is the average of the groups. Everything counts equally. This is all the company is ever sent.
export function scoreCard(items, changes = {}) {
  const now = items.map(({ key, group, name, today, could }) => ({ group, name, today, could, ...(changes[key] && { today: changes[key].today, could: changes[key].could }) }));
  const total = list => ({ today: mean(list.map(x => x.today)), could: mean(list.map(x => x.could)) });
  const groups = [...new Set(now.map(x => x.group))].map(name => {
    const list = now.filter(x => x.group === name).map(({ group, ...x }) => x);
    return { name, items: list, ...total(list.filter(x => x.today != null)) };
  });
  return { groups, ...total(groups) };
}

// One change by the operator. Gives back the new set of changes, or a message saying what is wrong with it.
export function changeScore(items, changes = {}, { key, today, could, note, undo } = {}) {
  if (!items.some(x => x.key === key)) return { error: 'That score isn\u2019t on this Snapshot.' };
  if (undo) { const { [key]: gone, ...rest } = changes; return { changes: rest }; }
  const good = v => typeof v === 'number' && v >= 0 && v <= 10, why = String(note || '').trim().slice(0, 1000);
  if (!good(today) || !good(could)) return { error: 'A score is a number from 0 to 10.' };
  if (could < today) return { error: '\u201cCould be\u201d can\u2019t be lower than today.' };
  if (!why) return { error: 'Add your reason, so you can stand behind the score later.' };
  return { changes: { ...changes, [key]: { today: Math.round(today * 10) / 10, could: Math.round(could * 10) / 10, note: why, at: new Date().toISOString() } } };
}
