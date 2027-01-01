const test = require('node:test'), assert = require('node:assert/strict');
const M = require('../model.js'), { FACES, face } = require('../faces.js');
const team = () => {
  let s = M.blank(); s = M.addCompany(s, { name: 'Acme', about: 'Lamps', color: '#3d8bff', managers: false }); const c = s.companies[0].id;
  const add = (name, boss) => { s = M.addAgent(s, { name, face: FACES[0].id, job: 'SDR', company: c, boss }); return s.agents.at(-1).id; };
  const a = add('A'), b = add('B', a), d = add('D', b); return { s, c, a, b, d };
};
const get = (s, id) => s.agents.find(x => x.id === id);

test('a new company starts with two managers that are off', () => {
  const s = M.addCompany(M.blank(), { name: ' Nova ' });
  assert.equal(s.companies[0].name, 'Nova');
  assert.deepEqual(s.agents.map(a => [a.job, a.on, a.company]), [['Head of Marketing', false, s.companies[0].id], ['Head of Sales', false, s.companies[0].id]]);
});
test('blank names are refused and the state is left alone', () => {
  const s = M.blank(), before = JSON.stringify(s);
  assert.throws(() => M.addCompany(s, { name: '  ' }), /name/);
  assert.throws(() => M.addAgent(s, { name: '', job: 'SDR', face: FACES[0].id }), /name/);
  const t = team(); assert.throws(() => M.editAgent(t.s, t.a, { name: ' ' }), /name/);
  assert.equal(JSON.stringify(s), before);
});
test('an unwritten job description comes from the job', () => {
  const { s, a } = team(); assert.equal(get(s, a).does, M.JOBS.find(j => j[0] === 'SDR')[2]);
});
test('removing a boss moves reports up', () => {
  const { s, a, b, d } = team(), n = M.removeAgent(s, b);
  assert.equal(get(n, d).boss, a); assert.equal(n.agents.length, 2); assert.equal(s.agents.length, 3);
  assert.equal(get(M.removeAgent(s, a), b).boss, null);
});
test('nobody can report to themselves or to someone beneath them', () => {
  const { s, a, b, d, c } = team();
  assert.throws(() => M.editAgent(s, a, { boss: d }), /report/);
  assert.throws(() => M.editAgent(s, a, { boss: a }), /report/);
  assert.deepEqual(M.bosses(s, a, c).map(x => x.id), []);
  assert.deepEqual(M.bosses(s, d, c).map(x => x.id), [a, b]);
});
test('moving company takes the people beneath and clears the old boss', () => {
  const t = team(), s = M.addCompany(t.s, { name: 'Two', managers: false }), to = s.companies[1].id, n = M.editAgent(s, t.b, { company: to });
  assert.equal(get(n, t.b).company, to); assert.equal(get(n, t.b).boss, null);
  assert.equal(get(n, t.d).company, to); assert.equal(get(n, t.d).boss, t.b); assert.equal(get(n, t.a).company, t.c);
});
test('removing a company removes its agents only', () => {
  const t = team(), s = M.addAgent(t.s, { name: 'Free', job: 'Assistant', face: FACES[1].id }), n = M.removeCompany(s, t.c);
  assert.deepEqual(n.agents.map(a => a.name), ['Free']); assert.equal(n.companies.length, 0);
});
test('editing a company keeps its agents and refuses a blank name', () => {
  const t = team(), n = M.editCompany(t.s, t.c, { name: 'New', about: 'x', site: '', color: 'nope' });
  assert.equal(n.companies[0].name, 'New'); assert.equal(n.companies[0].color, '#3d8bff'); assert.equal(n.agents.length, 3);
  assert.throws(() => M.editCompany(t.s, t.c, { name: '' }), /name/);
});
test('activity records only what happened', () => {
  const { s, a } = team(), n = M.editAgent(s, a, { on: false });
  assert.deepEqual(get(n, a).log.map(l => l.text), ['Switched off', 'Joined the team']);
});
test('no two cards on the map overlap and every agent is on it', () => {
  for (const s of [M.sample(), M.blank(), team().s]) {
    const { nodes, w, h } = M.layout(s);
    assert.equal(nodes.length, 1 + s.companies.length + s.agents.length);
    nodes.forEach((p, i) => { assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= w && p.y + p.h <= h);
      nodes.slice(i + 1).forEach(q => assert.ok(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y, `${p.id} over ${q.id}`)); });
  }
});
test('a backup comes back the same', () => { const s = M.sample(); assert.deepEqual(M.parse(JSON.stringify(s)), s); });
test('bad backups are refused', () => {
  for (const t of ['', 'hello', '[]', '{}', 'null', '{"app":"crew","v":1}', '{"app":"crew","v":9,"companies":[],"agents":[]}']) assert.throws(() => M.parse(t), /backup/);
});
test('a tampered backup is made safe', () => {
  const t = team(), s = structuredClone(t.s);
  s.agents[0].boss = t.d; s.agents[1].face = '"><img>'; s.agents[2].company = 'gone'; s.companies[0].color = 'red;x'; s.agents[0].id = 'x" onclick="';
  const n = M.parse(JSON.stringify(s)); assert.equal(M.layout(n).nodes.length, 1 + n.companies.length + n.agents.length);
  assert.ok(n.agents.every(a => /^[a-z0-9]+$/.test(a.id) && FACES.some(f => f.id === a.face)));
  assert.match(n.companies[0].color, /^#[0-9a-f]{6}$/);
});
test('there are 12 characters, each its own drawing', () => {
  assert.equal(FACES.length, 12); assert.equal(new Set(FACES.map(f => f.id)).size, 12);
  assert.equal(new Set(FACES.map(f => face(f.id, true).replace(/\bg\d+/g, ''))).size, 12);
});
