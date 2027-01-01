// Sorting agents and building task orders. No page code here, so it can be tested on its own.
const M = (() => {
  const faces = () => (typeof FACES !== 'undefined' ? FACES : require('./faces.js').FACES).map(f => f.id), DAY = 864e5;
  const str = (x, n = 400) => typeof x === 'string' ? x.trim().slice(0, n) : '';

  // list: what the list keeper saved. looks: your own names, faces and hidden agents.
  function group(list, looks, now) {
    const g = { needs: [], working: [], free: [], old: [], hidden: [] }, ids = faces();
    const ok = (Array.isArray(list) ? list : []).filter(s => s && /^[\w-]+$/.test(s.id || '') && !s.archived).sort((a, b) => (Date.parse(a.created) || 0) - (Date.parse(b.created) || 0) || (a.id < b.id ? -1 : 1));
    ok.forEach((s, i) => {
      const own = looks?.[s.id] || {}, t = Date.parse(s.updated) || 0, needs = str(s.needs), b = str(s.bucket);
      const a = { id: s.id, name: str(own.name, 80) || str(s.title, 120) || 'Untitled', title: str(s.title, 120), face: ids.includes(own.face) ? own.face : ids[i % ids.length], needs, did: str(s.did), where: s.where === 'bridge' ? 'laptop' : 'cloud', updated: t, state: b };
      const k = own.hidden ? 'hidden' : b === 'WORKING' ? 'working' : now - t > 7 * DAY ? 'old' : b === 'BLOCKED' || b === 'FAILED' || b === 'REVIEW_READY' || needs ? 'needs' : 'free';
      a.group = k; g[k].push(a);
    });
    const rank = a => a.state === 'REVIEW_READY' ? 1 : 0;
    for (const k in g) g[k].sort((a, b) => (k === 'needs' ? rank(a) - rank(b) : 0) || b.updated - a.updated || (a.id < b.id ? -1 : 1));
    return g;
  }

  // Turns the form into the request that Claude's scheduled tasks take.
  function order({ agent, name, text, env, when, time, tz }, now) {
    const prompt = str(text, 20000), title = agent ? `${agent.name}: ${prompt}`.replace(/\s+/g, ' ').slice(0, 80) : str(name, 80);
    if (!title) throw Error('Give the agent a name.'); if (!prompt) throw Error('Write the task first.');
    const o = { name: title, prompt, initiation: 'human_request', ...(agent ? { persistent_session_id: agent.id } : { create_new_session_on_fire: true, ...(env ? { environment_id: env } : {}) }) };
    if (when === 'now') return { ...o, run_once_at: new Date(now + 9e4).toISOString().replace(/\.\d+Z$/, 'Z') };
    const t = /^(\d\d):(\d\d)$/.exec(time || ''); if (!t) throw Error('Choose a time.');
    return { ...o, cron_expression: `CRON_TZ=${tz} ${+t[2]} ${+t[1]} * * ${when === 'weekdays' ? '1-5' : '*'}` };
  }
  function words(cron) {
    const m = /^(?:CRON_TZ=(\S+) )?(\d+) (\d+) \* \* (\*|1-5)$/.exec(cron || ''); if (!m) return 'On a custom schedule';
    return `${m[4] === '*' ? 'Every day' : 'Weekdays'} at ${m[3] % 12 || 12}:${m[2].padStart(2, '0')} ${m[3] < 12 ? 'AM' : 'PM'}${m[1] ? '' : ' UTC'}`;
  }
  function ago(t, now) {
    const m = Math.floor((now - (typeof t === 'number' ? t : Date.parse(t))) / 6e4); if (!(m >= 0)) return 'just now';
    return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : m < 2880 ? 'yesterday' : `${Math.floor(m / 1440)} days ago`;
  }
  function unwrap(r) {
    const tries = [r?.payload, ...(Array.isArray(r?.content) ? r.content.map(c => c?.text) : [])];
    for (let t of tries) { if (typeof t === 'string') try { t = JSON.parse(t); } catch { continue; } if (t && typeof t === 'object') return t; }
    return {};
  }
  return { group, order, words, ago, unwrap };
})();
if (typeof module !== 'undefined') module.exports = M;
