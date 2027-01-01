const test = require('node:test'), assert = require('node:assert/strict'), M = require('../model.js'), { FACES, face } = require('../faces.js');
const now = Date.parse('2027-01-10T12:00:00Z'), at = h => new Date(now - h * 36e5).toISOString();
const S = (id, bucket, h, x = {}) => ({ id, title: id, bucket, where: 'bridge', created: at(h + 1), updated: at(h), ...x });
test('agents land in the group that says what you should do', () => {
  const g = M.group([S('a', 'WORKING', 0), S('b', 'BLOCKED', 1), S('c', 'COMPLETED', 2), S('d', 'REVIEW_READY', 3), S('e', 'FAILED', 1), S('f', 'COMPLETED', 24 * 9), S('g', 'COMPLETED', 1, { archived: true }), S('h', 'BLOCKED', 24 * 20)], {}, now);
  const ids = k => g[k].map(a => a.id); assert.deepEqual([ids('needs'), ids('working'), ids('free'), ids('old')], [['b', 'e', 'd'], ['a'], ['c'], ['f', 'h']]);
});
test('a finished agent that still asks for something needs you', () => assert.equal(M.group([S('a', 'COMPLETED', 1, { needs: 'Pick one' })], {}, now).needs.length, 1));
test('own name, face and hiding are kept apart from the live list', () => {
  const g = M.group([S('a', 'WORKING', 0), S('b', 'WORKING', 0)], { a: { name: 'Jet', face: 'sol' }, b: { hidden: true } }, now);
  assert.equal(g.working[0].name, 'Jet'); assert.equal(g.working[0].face, 'sol'); assert.deepEqual(g.hidden.map(a => a.id), ['b']);
});
test('a face stays the same when newer agents appear', () => { const a = S('a', 'WORKING', 5), f = l => M.group(l, {}, now).working.find(x => x.id === 'a').face; assert.equal(f([a]), f([S('z', 'WORKING', 0), a])); });
test('odd data never breaks the list', () => { const g = M.group([null, {}, { id: '../x', title: 'bad' }, { id: 'session_1' }, 5], { session_1: { face: 'nope' } }, now); assert.deepEqual(Object.values(g).flat().map(a => [a.id, a.name]), [['session_1', 'Untitled']]); assert.ok(FACES.some(f => f.id === g.old[0].face)); assert.equal(M.group(undefined, undefined, now).needs.length, 0); });
test('a task for an existing agent goes to that agent, soon, once', () => {
  const t = M.order({ agent: { id: 'session_1', name: 'Jet' }, text: ' Fix it ', when: 'now' }, now);
  assert.deepEqual(t, { name: 'Jet: Fix it', prompt: 'Fix it', initiation: 'human_request', persistent_session_id: 'session_1', run_once_at: '2027-01-10T12:01:30Z' });
});
test('a new agent starts fresh in the chosen place, on a repeat in local time', () => {
  const t = M.order({ name: 'News', text: 'Read the news', env: 'env_1', when: 'weekdays', time: '08:37', tz: 'America/New_York' }, now);
  assert.deepEqual(t, { name: 'News', prompt: 'Read the news', initiation: 'human_request', create_new_session_on_fire: true, environment_id: 'env_1', cron_expression: 'CRON_TZ=America/New_York 37 8 * * 1-5' });
  assert.match(M.order({ name: 'N', text: 'x', when: 'daily', time: '00:05', tz: 'UTC' }, now).cron_expression, / 5 0 \* \* \*$/);
});
test('empty tasks and bad times are refused', () => { assert.throws(() => M.order({ name: 'N', text: ' ', when: 'now' }, now), /task/); assert.throws(() => M.order({ name: '', text: 'x', when: 'now' }, now), /name/); assert.throws(() => M.order({ name: 'N', text: 'x', when: 'daily', time: '', tz: 'UTC' }, now), /time/); });
test('schedules read as plain words', () => { assert.equal(M.words('CRON_TZ=America/New_York 37 8 * * 1-5'), 'Weekdays at 8:37 AM'); assert.equal(M.words('5 0 * * *'), 'Every day at 12:05 AM UTC'); assert.equal(M.words('0 */4 * * *'), 'On a custom schedule'); });
test('times read as plain words', () => assert.deepEqual([0.001, 0.5, 3, 30, 24 * 40].map(h => M.ago(at(h), now)), ['just now', '30 min ago', '3 h ago', 'yesterday', '40 days ago']));
test('answers from Claude are read whichever way they are wrapped', () => { assert.equal(M.unwrap({ payload: { trigger: { id: 't' } } }).trigger.id, 't'); assert.equal(M.unwrap({ content: [{ type: 'text', text: '{"data":[]}' }] }).data.length, 0); assert.equal(M.unwrap({ payload: '{"a":1}' }).a, 1); assert.deepEqual(M.unwrap({ content: [{ type: 'text', text: 'done' }] }), {}); });
test('there are 12 characters, each its own drawing', () => { assert.equal(FACES.length, 12); assert.equal(new Set(FACES.map(f => face(f.id, true).replace(/\bg\d+/g, ''))).size, 12); });

test('a task carries the subagents the agent should use', () => {
  const o = M.order({ agent: { id: 's', name: 'Jet' }, text: 'Build it', when: 'now', helpers: [{ name: 'Checker', job: 'Tests\nit' }, { name: '', job: 'x' }] }, now);
  assert.equal(o.name, 'Jet: Build it'); assert.match(o.prompt, /^Build it\n\nUse subagents/); assert.ok(o.prompt.endsWith('\n- Checker: Tests it'));
  assert.equal(M.order({ agent: { id: 's', name: 'Jet' }, text: 'Build it', when: 'now', helpers: [] }, now).prompt, 'Build it'); assert.throws(() => M.order({ agent: { id: 's', name: 'Jet' }, text: ' ', when: 'now', helpers: [{ name: 'A', job: 'b' }] }, now), /task/);
});
test('subagents can be added and changed, with no doubles and no more than ten', () => {
  const a = M.join([], { name: ' Ann ', job: 'Reads' }); assert.deepEqual(a, [{ name: 'Ann', job: 'Reads' }]); assert.deepEqual(M.join(a, { name: 'Ann', job: 'Writes' }, 0), [{ name: 'Ann', job: 'Writes' }]);
  assert.throws(() => M.join(a, { name: 'ann', job: 'x' }), /already/); assert.throws(() => M.join(a, { name: 'B', job: '' }), /does/); assert.throws(() => M.join(a, { name: '', job: 'x' }), /name/);
  const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => ({ name: `n${i}`, job: 'x' })); assert.throws(() => M.join(ten, { name: 'n11', job: 'x' }), /up to 10/); assert.equal(M.join(ten.slice(0, 9), { name: 'n10', job: 'x' }).length, 10); assert.deepEqual(M.team([null, 5, { name: 'a' }]), []); assert.deepEqual(M.team('x'), []);
});
test('run results read the same with or without the long prefix', () => assert.deepEqual([{ last_run: { status: 'ROUTINE_RUN_STATUS_PENDING' } }, { last_run: { status: 'FAILED' } }, {}, undefined].map(M.run), ['PENDING', 'FAILED', '', '']));
test('a delivery moves through its four steps', () => {
  const d = t => M.delivery(t, now);
  assert.deepEqual([d({ status: 'TOSEND' }).done, d({ status: 'ASKED', asked: at(0.01) }).done, d({ status: 'SUCCEEDED' }).done], [1, 2, 3]);
  assert.match(d({ status: 'ASKED', asked: at(1) }).label, /not delivered/); assert.equal(d({ status: 'FAILED', receipt: { note: 'x' } }).bad, true); assert.match(d({ status: 'PENDING' }).label, /laptop/);
  assert.deepEqual(d({ status: 'SUCCEEDED', receipt: { note: ' building ' } }), { done: 4, label: 'Picked up by the agent', note: 'building' }); assert.match(d({ status: 'SUCCEEDED', when: 'daily' }).label, /repeat/);
});
