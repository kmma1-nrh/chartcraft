// The team's data and every change to it. No page code here, so it can be tested on its own.
const M = (() => {
  const JOBS = [ // title, short line, what it does by default
    ['Assistant', 'Keeps track of everything for you', 'Takes requests, passes each one to the right agent and reports back.'],
    ['Head of Sales', 'Leads the sales team', 'Sets the sales targets, decides who to contact first and checks the team’s drafts.'],
    ['Business Developer', 'Finds new companies and qualifies them', 'Finds companies that could become clients. Checks each one’s website for what it does, its size and the right person to contact.'],
    ['SDR', 'Writes first emails and follow-ups', 'Drafts a first email for each new lead, then a follow-up if there is no answer.'],
    ['Account Manager', 'Looks after current clients', 'Answers client questions, prepares meetings and notices when a client goes quiet.'],
    ['Customer Support', 'Answers questions and fixes problems', 'Drafts clear replies to customer questions and flags anything that needs a person.'],
    ['Head of Marketing', 'Leads marketing, decides what to post', 'Plans the month’s content and checks every draft before it reaches you.'],
    ['Content Writer', 'Writes posts, pages and newsletters', 'Writes drafts in your tone of voice, from your notes and recent research.'],
    ['Social Media Manager', 'Plans posts and replies to comments', 'Prepares posts for each channel and drafts replies to comments.'],
    ['Market Researcher', 'Studies the market and competitors', 'Compares competitors, prices and trends, and lists the source of every claim.'],
    ['Data Analyst', 'Turns numbers into answers', 'Reads your figures, finds what changed and explains it in plain words.'],
    ['Project Manager', 'Keeps work on time', 'Breaks work into steps, follows deadlines and says early when something is late.'],
    ['Bookkeeper', 'Sorts invoices and expenses', 'Lists invoices, matches payments and flags anything unpaid or unusual.'],
    ['Designer', 'Prepares visuals and layouts', 'Writes visual briefs and prepares layouts that follow your brand.'],
  ];
  const COLORS = ['#ff8a5c', '#3d8bff', '#9b7bff', '#2fb890', '#f2b53a', '#ee5d78', '#5cc4e8', '#b99a78'];
  const list = () => typeof FACES !== 'undefined' ? FACES : require('./faces.js').FACES, faces = () => list().map(f => f.id);
  const uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const copy = s => JSON.parse(JSON.stringify(s));
  const find = (s, id) => s.agents.find(a => a.id === id);
  const note = (a, text) => { a.log.unshift({ at: Date.now(), text }); a.log.length = Math.min(a.log.length, 100); };
  const need = (x, what) => { const t = str(x, 60).trim(); if (!t) throw Error(`Give ${what} a name.`); return t; };

  const blank = () => ({ app: 'crew', v: 1, name: 'My team', example: false, companies: [], agents: [] });

  function under(s, id) { // everyone beneath an agent
    const out = [], go = b => s.agents.forEach(a => { if (a.boss === b && !out.includes(a.id)) { out.push(a.id); go(a.id); } });
    go(id); return out;
  }
  const bosses = (s, id, company) => { const no = id ? [id, ...under(s, id)] : []; return s.agents.filter(a => a.company === (company || null) && !no.includes(a.id)); };

  function addAgent(s, d) {
    const n = copy(s), job = str(d.job, 60).trim(), company = n.companies.some(c => c.id === d.company) ? d.company : null;
    const a = { id: uid(), name: need(d.name, 'the agent'), face: faces().includes(d.face) ? d.face : faces()[0], job: job || 'Assistant', does: '', company, boss: null, on: d.on !== false, rules: [], may: { web: true, draft: true }, log: [] };
    a.does = str(d.does, 2000).trim() || JOBS.find(j => j[0] === a.job)?.[2] || '';
    if (d.boss && bosses(n, null, company).some(b => b.id === d.boss)) a.boss = d.boss;
    note(a, 'Joined the team'); n.agents.push(a); return n;
  }
  function addCompany(s, d) {
    let n = copy(s); const c = { id: uid(), name: need(d.name, 'the company'), about: str(d.about, 300).trim(), site: str(d.site, 200).trim(), color: COLORS.includes(d.color) ? d.color : COLORS[n.companies.length % COLORS.length] };
    n.companies.push(c);
    if (d.managers !== false) {
      const used = n.agents.map(a => a.face), free = faces().filter(f => !used.includes(f)), all = [...free, ...faces()], names = Object.fromEntries(list().map(f => [f.id, f.name]));
      ['Head of Marketing', 'Head of Sales'].forEach((job, i) => { n = addAgent(n, { name: names[all[i]], face: all[i], job, company: c.id, on: false }); });
    }
    return n;
  }
  function editCompany(s, id, d) {
    const n = copy(s), c = n.companies.find(x => x.id === id); if (!c) throw Error('That company is no longer here.');
    Object.assign(c, { name: need(d.name, 'the company'), about: str(d.about, 300).trim(), site: str(d.site, 200).trim(), color: COLORS.includes(d.color) ? d.color : c.color }); return n;
  }
  function editAgent(s, id, p) {
    const n = copy(s), a = find(n, id); if (!a) throw Error('That agent is no longer here.');
    if ('name' in p) { const t = need(p.name, 'the agent'); if (t !== a.name) { note(a, `Renamed from ${a.name} to ${t}`); a.name = t; } }
    if ('job' in p) { const t = str(p.job, 60).trim(); if (!t) throw Error('Give the agent a job title.'); if (t !== a.job) { note(a, `Job changed to ${t}`); a.job = t; } }
    if ('does' in p) a.does = str(p.does, 2000);
    if ('face' in p && faces().includes(p.face)) a.face = p.face;
    if ('rules' in p) a.rules = p.rules;
    if ('may' in p) a.may = { ...a.may, ...p.may };
    if ('on' in p && !!p.on !== a.on) { a.on = !!p.on; note(a, a.on ? 'Switched on' : 'Switched off'); }
    if ('company' in p && (p.company || null) !== a.company) {
      const to = n.companies.find(c => c.id === p.company); a.company = to ? to.id : null; a.boss = null;
      under(n, id).forEach(u => { find(n, u).company = a.company; }); note(a, `Moved to ${to ? to.name : n.name}`);
    }
    if ('boss' in p && (p.boss || null) !== a.boss) {
      const b = p.boss ? bosses(n, id, a.company).find(x => x.id === p.boss) : null;
      if (p.boss && !b) throw Error(`${a.name} can’t report to that agent.`);
      a.boss = b ? b.id : null; note(a, b ? `Now reports to ${b.name}` : 'Now reports to you');
    }
    return n;
  }
  function removeAgent(s, id) {
    const n = copy(s), gone = find(n, id); if (!gone) return n;
    n.agents = n.agents.filter(a => a.id !== id);
    n.agents.forEach(a => { if (a.boss === id) { a.boss = gone.boss; note(a, `${gone.name} left the team`); } });
    return n;
  }
  const removeCompany = (s, id) => { const n = copy(s); n.companies = n.companies.filter(c => c.id !== id); n.agents = n.agents.filter(a => a.company !== id); return n; };

  // Map positions. You on top, companies below, then one column for each agent that reports to you.
  const CARD = { w: 236, h: 92 }, CO = { w: 272, h: 92 }, YOU = { w: 300, h: 92 }, GAP = 28, IN = 26, PAD = 24;
  function layout(s) {
    const nodes = [], links = [], put = (id, type, x, y, z) => { const o = { id, type, x, y, ...z }; nodes.push(o); return o; };
    const kids = (c, b) => s.agents.filter(a => a.company === c && a.boss === b);
    const rows = (a, d = 0) => [[a, d], ...kids(a.company, a.id).flatMap(k => rows(k, d + 1))];
    const groups = [...(kids(null, null).length ? [null] : []), ...s.companies].map(c => {
      const cols = kids(c ? c.id : null, null).map(a => { const r = rows(a); return { r, w: CARD.w + IN * Math.max(...r.map(x => x[1])) }; });
      const inner = cols.reduce((t, x) => t + x.w, 0) + GAP * Math.max(0, cols.length - 1);
      return { c, cols, inner, w: Math.max(inner, c ? CO.w : 0) };
    });
    const total = Math.max(YOU.w, groups.reduce((t, g) => t + g.w, 0) + GAP * 2 * Math.max(0, groups.length - 1));
    const you = put('you', 'you', PAD + (total - YOU.w) / 2, PAD, YOU), y1 = PAD + YOU.h + 64;
    let x = PAD + (total - (groups.reduce((t, g) => t + g.w, 0) + GAP * 2 * Math.max(0, groups.length - 1))) / 2;
    for (const g of groups) {
      const top = g.c ? put(g.c.id, 'company', x + (g.w - CO.w) / 2, y1, CO) : you; if (g.c) links.push([you, top, 'down']);
      let cx = x + (g.w - g.inner) / 2;
      for (const col of g.cols) {
        const at = {};
        col.r.forEach(([a, d], i) => { const o = put(a.id, 'agent', cx + d * IN, (g.c ? y1 + CO.h + 52 : y1) + i * (CARD.h + 16), CARD); at[a.id] = o; links.push(d ? [at[a.boss], o, 'side'] : [top, o, 'down']); });
        cx += col.w + GAP;
      }
      x += g.w + GAP * 2;
    }
    return { nodes, links, w: total + PAD * 2, h: Math.max(...nodes.map(o => o.y + o.h)) + PAD };
  }

  function parse(text) {
    const bad = () => Error('That isn’t a Crew backup. Paste the whole text you copied.');
    let r; try { r = JSON.parse(text); } catch { throw bad(); }
    if (!r || r.app !== 'crew' || r.v !== 1 || !Array.isArray(r.companies) || !Array.isArray(r.agents)) throw bad();
    const ids = {}, id = x => { const k = String(x); return ids[k] ||= /^[a-z0-9]{1,20}$/.test(k) && k !== 'you' ? k : uid(); };
    const n = { ...blank(), name: str(r.name, 60) || 'My team', example: r.example === true }, seen = new Set(), once = o => { if (seen.has(o.id)) return false; seen.add(o.id); return true; };
    n.companies = r.companies.filter(c => c && str(c.name, 60).trim()).map((c, i) => ({ id: id(c.id), name: str(c.name, 60), about: str(c.about, 300), site: str(c.site, 200), color: COLORS.includes(c.color) ? c.color : COLORS[i % COLORS.length] })).filter(once);
    n.agents = r.agents.filter(a => a && str(a.name, 60).trim()).map(a => ({
      id: id(a.id), name: str(a.name, 60), face: faces().includes(a.face) ? a.face : faces()[0], job: str(a.job, 60) || 'Assistant', does: str(a.does, 2000),
      company: a.company && n.companies.some(c => c.id === id(a.company)) ? id(a.company) : null, boss: a.boss ? id(a.boss) : null, on: a.on === true,
      rules: (Array.isArray(a.rules) ? a.rules : []).filter(x => typeof x === 'string').map(x => x.slice(0, 500)), may: { web: a.may?.web !== false, draft: a.may?.draft !== false },
      log: (Array.isArray(a.log) ? a.log : []).filter(l => l && Number.isFinite(l.at)).slice(0, 100).map(l => ({ at: l.at, text: str(l.text, 200) })) })).filter(once);
    n.agents.forEach(a => { if (a.boss) { const b = find(n, a.boss); if (!b || b.company !== a.company || a.boss === a.id || under(n, a.id).includes(a.boss)) a.boss = null; } });
    return n;
  }

  function sample() {
    let s = { ...blank(), example: true }; const at = name => s.agents.find(a => a.name === name)?.id;
    s = addAgent(s, { name: 'Wren', face: 'wren', job: 'Assistant' });
    s = addCompany(s, { name: 'Northlight', about: 'Handmade lamps for small hotels', color: '#ff8a5c', managers: false }); const a = s.companies[0].id;
    s = addCompany(s, { name: 'Fern & Co', about: 'Office plants by subscription', color: '#2fb890', managers: false }); const b = s.companies[1].id;
    const add = (name, job, company, boss, on) => { s = addAgent(s, { name, face: name.toLowerCase(), job, company, boss: at(boss), on }); };
    add('Kofi', 'Head of Sales', a); add('Mei', 'Business Developer', a, 'Kofi'); add('Bram', 'SDR', a, 'Kofi');
    add('Pia', 'Head of Marketing', a); add('Juno', 'Content Writer', a, 'Pia');
    add('Ravi', 'Account Manager', b); add('Nia', 'Customer Support', b, 'Ravi', false);
    return s;
  }
  return { JOBS, COLORS, blank, sample, addAgent, addCompany, editCompany, editAgent, removeAgent, removeCompany, bosses, under, layout, parse };
})();
if (typeof module !== 'undefined') module.exports = M;
