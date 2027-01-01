{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), bg = id => FACES.find(f => f.id === id).bg;
  const CCR = 'Claude Code Remote', tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', link = id => `https://claude.ai/code/${id}`;
  let db, mcp, can = null, live, setup, looks = {}, teams = {}, tasks = [], jobs = [], envs = [], G = M.group([], {}, 0), open = null, slow = false, asked = 0;

  const store = { get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
  let tt; const tip = $('#toast'); function toast(t) { clearTimeout(tt); tip.textContent = t; tip.hidePopover?.(); tip.showPopover?.(); tt = setTimeout(() => tip.hidePopover?.(), 6000); }
  const notice = t => { $('#notice').textContent = t || ''; $('#notice').hidden = !t; };
  const why = e => ({
    approval_required: 'Claude needs your OK for this. Try again and choose Allow.', consent_required: 'Claude needs your OK for this. Try again and choose Allow.', not_in_manifest: 'This app doesn’t have your permission to use Claude Code. Tap Connect to Claude and choose Allow.', selection_required: 'Claude Code is connected twice. Choose one when Claude asks.',
    server_not_connected: 'Claude Code isn’t connected to this page.', needs_reauth: 'Your Claude Code connection has expired. Reconnect it in claude.ai settings.', blocked_by_policy: 'Claude doesn’t let this app do that.', rate_limited: 'Too many requests. Wait a minute, then try again.',
  })[e?.code] || `That didn’t work${e?.message ? `: ${String(e.message).slice(0, 200)}` : ''}. Check your agents in Claude before you send it again.`;
  // Says why Claude refused, offers to ask again, and keeps the reason in the owner's own database so it can be looked up.
  let trouble = null, auth = '';
  const keep = () => { if (db && trouble) db.doc('live/trouble').set(trouble).catch(() => {}); };
  function problem(tool, e) {
    trouble = { at: new Date().toISOString(), tool, code: String(e?.code || 'unknown'), message: String(e?.message || '').slice(0, 300), ready: !!mcp, tools: can || [], auth }; keep();
    if (tool !== 'comment' && e?.code !== 'tool_error' && e?.code !== 'blocked_by_policy') { $('#link p').textContent = `The app isn’t connected to your agents, so it can’t send or refresh. ${why(e)}`; $('#link').hidden = false; }
  }
  const call = async (tool, input) => {
    try { if (!mcp) throw { code: 'server_not_connected' }; const r = M.unwrap(await mcp.callTool(CCR, tool, input, { cache: false })); $('#link').hidden = true; return r; } catch (e) { problem(tool, e); throw e; }
  };
  const able = t => !!mcp && (!can || can.includes(t));

  // ---- main screen
  const where = a => a.where === 'laptop' ? 'On your laptop' : 'In the cloud';
  const line = a => a.group === 'working' ? 'Working now' : a.needs || (a.state === 'REVIEW_READY' ? 'Finished. Ready for you to check.' : a.state === 'FAILED' ? 'Stopped because of a problem.' : a.did) || (a.group === 'needs' ? 'Waiting for your answer.' : 'Waiting for a task.');
  const crew = id => M.team(teams[id]?.helpers), count = n => `${n} subagent${n === 1 ? '' : 's'}`;
  const card = a => `<button type="button" class="agent ${a.group}" data-id="${esc(a.id)}"><span class="pic" style="--k:${bg(a.face)}">${face(a.face)}</span><span class="txt"><b>${esc(a.name)}</b><p>${esc(line(a))}</p><small>${where(a)}, ${M.ago(a.updated, Date.now())}${crew(a.id).length ? `. ${count(crew(a.id).length)}` : ''}</small></span></button>`;
  const jobRow = j => `<div class="job"><div><b>${esc(j.name || 'Repeating job')}</b><small>${esc(M.words(j.cron_expression))}${j.enabled === false ? '. Paused.' : ''}${M.run(j) === 'FAILED' ? '. The last run failed.' : M.run(j) === 'PENDING' ? '. Waiting for its agent to open on your laptop.' : ''}</small></div><div class="acts" data-job="${esc(j.id)}"><button type="button" data-do="run">Run now</button><button type="button" data-do="pause">${j.enabled === false ? 'Resume' : 'Pause'}</button><button type="button" data-do="drop">Delete</button></div></div>`;
  // One delivery: the task, its four steps, and what the agent said when it picked it up.
  function progress(t) {
    const d = M.delivery(t, Date.now());
    return `<span class="words">${esc(t.text.slice(0, 2000))}</span><span class="steps" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i${n <= d.done ? ' class="on"' : ''}></i>`).join('')}</span><small>${d.label}, ${M.ago(t.at, Date.now())}</small>${d.note ? `<small>Agent says: ${esc(d.note)}</small>` : ''}`;
  }
  function deliveries() { // the latest few from the last day
    const l = tasks.filter(t => t.status !== 'CANCELLED' && Date.now() - Date.parse(t.at) < 864e5).slice(0, 3);
    return l.length ? `<section class="deliveries"><h2>Deliveries</h2>${l.map(t => `<div class="job${M.delivery(t, Date.now()).bad ? ' bad' : ''}"><div><b>${esc(find(t.agent)?.name || 'Agent')}</b>${progress(t)}</div><div class="acts"><button type="button" data-open="${esc(t.agent)}">Open</button></div></div>`).join('')}</section>` : '';
  }
  function draw() {
    G = M.group(live?.list, looks, Date.now()); const all = [...G.needs, ...G.working, ...G.free, ...G.old], n = all.length, keep = document.activeElement?.dataset?.id, opened = new Set($$('main details[open]').map(d => d.id));
    const sec = (t, k) => G[k].length ? `<section><h2>${t}<span>${G[k].length}</span></h2><div class="grid">${G[k].map(card).join('')}</div></section>` : '', more = (t, k) => G[k].length ? `<details id="d-${k}" ${opened.has(`d-${k}`) ? 'open' : ''}><summary>${t} (${G[k].length})</summary><div class="grid">${G[k].map(card).join('')}</div></details>` : '';
    $('#main').innerHTML = (live ? n || G.hidden.length ? '' : '<div class="empty"><h2>No open agents</h2><p>Start one with a name and a first task.</p></div>' : '') + deliveries() + sec('Needs you', 'needs') + sec('Working now', 'working') + sec('Ready for a task', 'free') + (jobs.length ? `<section><h2>Repeating jobs<span>${jobs.length}</span></h2>${jobs.map(jobRow).join('')}</section>` : '') + more('Quiet for over a week', 'old') + more('Hidden', 'hidden');
    const waiting = asked && (!live?.at || Date.parse(live.at) < asked);
    $('#fresh').textContent = !live ? (slow ? 'Your agents can’t be reached right now.' : 'Loading your agents') : waiting ? 'Checking your agents. This takes a minute or two.' : `${G.working.length} working, ${G.needs.length} need${G.needs.length === 1 ? 's' : ''} you. Updated ${M.ago(live.at, Date.now())}.`;
    $('#ok').hidden = !waiting || !/^[\w-]+$/.test(setup?.keeper || ''); if (!$('#ok').hidden) $('#ok a').href = link(setup.keeper);
    $('#b-fresh').disabled = !!waiting || !db;
    $$('[data-id]', $('#main')).forEach(b => { b.onclick = () => show(b.dataset.id); }); if (keep) $(`#main [data-id="${CSS.escape(keep)}"]`)?.focus({ preventScroll: true });
    $$('[data-open]', $('#main')).forEach(b => { b.onclick = () => show(b.dataset.open); }); $$('[data-job] button').forEach(b => { b.onclick = () => control(b); });
  }
  // Claude doesn't let a page put work into a chat that already exists. So the page saves the task, and the owner's tap sends it as a comment to the control chat, which passes it on.
  let ask = false, com = null, thread = '';
  async function post(text) {
    try {
      if (!com) throw { code: 'off' }; if (new TextEncoder().encode(text).length > 4000) throw { code: 'too_long' };
      const can = await com.canSendToClaude(); if (can !== 'available') throw { code: can };
      const r = await com.sendToClaude(thread ? { threadId: thread, text } : { anchor: await com.anchorFor($('h1')), text }); thread = r.threadId;
    } catch (e) { thread = ''; problem('comment', e); throw e; }
  }
  const late = t => t.status === 'ASKED' && Date.now() - Date.parse(t.asked) > 3e5, ready = id => tasks.filter(t => (t.status === 'TOSEND' || late(t)) && (!id || t.agent === id)), chat = () => /^[\w-]+$/.test(setup?.keeper || '') ? link(setup.keeper) : 'https://claude.ai/code';
  const next = (what, words) => `<p>${what} Open your control chat and say <b>${words}</b>.</p><a class="btn" target="_blank" rel="noopener" href="${chat()}">Open control chat</a>`;
  function waiting() {
    const l = ready(), n = l.length, el = $('#out'), slow = l.some(late); el.hidden = !n && !ask;
    if (!el.hidden) el.innerHTML = n ? next(`${n} task${n === 1 ? ' hasn’t' : 's haven’t'} gone out yet.${slow ? ' The control chat may need your OK.' : ''}`, 'Send my tasks') : next('The app couldn’t ask for a new list.', 'Refresh my agents');
    const box = $('#f-next'), m = open && box ? ready(open).length : 0; if (box) { box.hidden = !m; if (m) box.innerHTML = next('Saved, but not sent yet.', 'Send my tasks'); }
  }
  async function send(t) { // t is a saved task; the comment carries the owner's own words
    const a = find(t.agent), when = t.cron ? `on this repeat: ${M.words(t.cron)} (${tz})` : 'now';
    await post(`Send this task to my agent "${a?.name || t.agent}" ${when}${t.prompt === t.text ? '' : ', with its subagents'}:\n\n${t.text.replace(/\r/g, '')}`);
    await db.doc(`tasks/${t.id}`).update({ status: 'ASKED', asked: new Date().toISOString() }).catch(() => {});
  }
  async function refresh() {
    asked = Date.now(); ask = false; waiting(); draw();
    try { await post('Refresh my agents.'); setTimeout(() => { if (asked && !(Date.parse(live?.at) >= asked)) { asked = 0; draw(); toast('The list hasn’t updated yet. It will change by itself if the answer arrives.'); } }, 3e5); } catch { asked = 0; ask = true; waiting(); draw(); }
  }
  async function control(b) {
    const id = b.parentElement.dataset.job, j = jobs.find(x => x.id === id), what = b.dataset.do; if (!j) return;
    if (what === 'drop' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete'; } }, 5000); return; }
    b.disabled = true;
    try { if (what === 'run') await call('fire_trigger', { trigger_id: id }); else if (what === 'pause') await call('update_trigger', { trigger_id: id, enabled: j.enabled === false }); else await call('delete_trigger', { trigger_id: id });
      toast({ run: 'Started.', pause: j.enabled === false ? 'Resumed.' : 'Paused.', drop: 'Deleted.' }[what]); await readJobs(); } catch (e) { toast(why(e)); b.disabled = false; }
  }
  async function readJobs() {
    if (!able('list_triggers')) return;
    try { const r = await call('list_triggers', { limit: 100, include_completed: true }), all = Array.isArray(r.data) ? r.data.filter(j => j && /^[\w-]+$/.test(j.id || '')) : []; jobs = all.filter(j => j.cron_expression && j.id !== setup?.refresh);
      for (const t of tasks) { const s = M.run(all.find(j => j.id === t.trigger)); if (s && s !== t.status) { t.status = s; db?.doc(`tasks/${t.id}`).update({ status: s }).catch(() => {}); } } draw(); sent(); } catch { /* the rest of the page works without this list */ }
  }

  // ---- the task form, shared by existing and new agents
  const form = (key, isNew) => `<form id="f">${isNew ? `<label>Name<input id="f-name" maxlength="80" autocomplete="off" placeholder="Morning news"></label>` : ''}<label>${isNew ? 'What should it do?' : 'What do you need it to do?'}<textarea id="f-text" maxlength="20000">${esc(store.get(key))}</textarea></label>${isNew ? `<label>Where it runs<select id="f-env"><option value="">In the cloud</option>${envs.map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></label>` : ''}<div class="two"><label>When<select id="f-when"><option value="now">Now, once</option><option value="daily">Every day</option><option value="weekdays">Weekdays</option></select></label><label id="f-tl" hidden>Time<input type="time" id="f-time" value="08:40"></label></div>${isNew ? '' : '<label class="tick" id="f-uses" hidden><input type="checkbox" id="f-use" checked><span></span></label>'}<p class="err" role="alert"></p>${isNew ? '' : '<div class="next" id="f-next" role="status" hidden></div>'}<div class="btns"><button class="main" id="f-go">${isNew ? 'Start agent' : 'Send task'}</button></div></form>`;
  function wire(box, key, agent, done) {
    const q = s => $(s, box), err = q('.err'); q('#f-text').oninput = e => { store.set(key, e.target.value); err.textContent = ''; }; q('#f-when').onchange = e => { q('#f-tl').hidden = e.target.value === 'now'; };
    if (!agent && !able('create_trigger')) q('#f-go').textContent = 'Copy task and open Claude';
    q('#f').onsubmit = async e => {
      e.preventDefault(); let o; const text = q('#f-text').value, when = q('#f-when').value;
      try { o = M.order({ agent, name: q('#f-name')?.value, text, env: q('#f-env')?.value, when, time: q('#f-time').value, tz, helpers: agent && q('#f-use').checked ? crew(agent.id) : [] }, Date.now()); } catch (x) { err.textContent = x.message; return; }
      const copy = async () => { const go = `<a class="btn" target="_blank" rel="noopener" href="${agent ? link(agent.id) : 'https://claude.ai/code'}">Open ${agent ? 'agent' : 'Claude'}</a>`; try { await navigator.clipboard.writeText(o.prompt); err.innerHTML = `Copied. Open it and paste the task there. ${go}`; } catch { err.innerHTML = `Copying was blocked. Select the text, copy it, then paste it there. ${go}`; } };
      if (agent) {
        const b = q('#f-go'), t = { agent: agent.id, text: text.trim(), at: new Date().toISOString(), trigger: '', when, status: 'TOSEND', name: o.name, prompt: o.prompt, cron: o.cron_expression || '' }; b.disabled = true; b.textContent = 'Sending';
        try { if (!db) throw 0; t.id = (await db.collection('tasks').add(t)).id; store.set(key, ''); } catch { b.disabled = false; b.textContent = 'Send task'; err.innerHTML = 'The task couldn’t be saved. <button type="button" class="copy">Copy task and open agent instead</button>'; $('.copy', err).onclick = copy; return; }
        let ok = true; try { await send(t); } catch { ok = false; }
        if (open === agent.id) done(); if (ok) toast('Sent to your control chat. It passes the task on in a minute or two.'); else $('#f-next')?.scrollIntoView({ block: 'center' });
        return;
      }
      if (!able('create_trigger')) { await copy(); return; }
      const b = q('#f-go'); b.disabled = true; b.textContent = 'Sending';
      try {
        await call('create_trigger', o); store.set(key, '');
        toast(when === 'now' ? 'Sent. It starts within about two minutes.' : `Set. ${M.words(o.cron_expression)}.`); done(); readJobs(); if (when === 'now') setTimeout(readJobs, 15e4);
      } catch (x) { err.innerHTML = `${esc(why(x))} <button type="button" class="copy">Copy task and open Claude instead</button>`; $('.copy', err).onclick = copy; b.disabled = false; b.textContent = 'Start agent'; }
    };
  }

  // ---- one agent
  const P = $('#sheet'), find = id => Object.values(G).flat().find(a => a.id === id);
  function sent() { waiting(); const el = $('#sent'); if (!el || !open) return; const l = tasks.filter(t => t.agent === open && t.status !== 'CANCELLED').sort((a, b) => a.at < b.at ? 1 : -1).slice(0, 15); el.innerHTML = l.length ? l.map(t => `<div class="job${M.delivery(t, Date.now()).bad ? ' bad' : ''}"><div>${progress(t)}</div>${t.status === 'TOSEND' ? `<div class="acts">${com ? `<button type="button" data-again="${esc(t.id)}">Try again</button>` : ''}<button type="button" data-cancel="${esc(t.id)}">Cancel</button></div>` : ''}</div>`).join('') : '<p class="lead">Nothing sent from here yet.</p>'; $$('[data-cancel]', el).forEach(b => { b.onclick = () => db.doc(`tasks/${b.dataset.cancel}`).update({ status: 'CANCELLED' }).catch(() => toast('That couldn’t be cancelled.')); }); $$('[data-again]', el).forEach(b => { b.onclick = async () => { b.disabled = true; try { await send(tasks.find(t => t.id === b.dataset.again)); } catch { b.disabled = false; toast('It still couldn’t be sent. Use the control chat instead.'); } }; }); }
  // ---- its subagents
  const READY = [['Researcher', 'Finds the facts the task needs and says where each one came from.'], ['Builder', 'Does the main work and keeps to what was asked.'], ['Checker', 'Tests the result, looks for mistakes and reports anything that is wrong.']];
  let edit = -1;
  async function saveTeam(id, helpers) {
    const before = teams[id]; teams = { ...teams, [id]: { helpers } }; roster(); draw();
    try { await db.doc(`teams/${id}`).set({ helpers }); return true; } catch { teams = { ...teams, [id]: before }; roster(); draw(); toast('That change couldn’t be saved.'); return false; }
  }
  function roster() { // redraws the list only, so nothing being typed is lost
    const el = $('#team'); if (!el || !open) return; const id = open, l = crew(id);
    el.innerHTML = l.map((h, i) => `<div class="job"><div><b>${esc(h.name)}</b><small>${esc(h.job)}</small></div><div class="acts"><button type="button" data-edit="${i}" aria-label="Edit ${esc(h.name)}">Edit</button><button type="button" data-out="${i}" aria-label="Remove ${esc(h.name)}">Remove</button></div></div>`).join('');
    const left = READY.filter(([n]) => !l.some(h => h.name.toLowerCase() === n.toLowerCase()));
    $('#t-ready').innerHTML = left.map(([n]) => `<button type="button" data-ready="${n}">Add ${n}</button>`).join('');
    $('#f-uses').hidden = !l.length; $('#f-uses span').textContent = `Use its ${count(l.length)}: ${l.map(h => h.name).join(', ')}`;
    $$('[data-edit]', el).forEach(b => { b.onclick = () => { edit = +b.dataset.edit; $('#t-name').value = l[edit].name; $('#t-job').value = l[edit].job; $('#t-go').textContent = 'Save changes'; $('#t-form .err').textContent = ''; $('#t-name').focus(); }; });
    $$('[data-out]', el).forEach(b => { b.onclick = () => { blank(); saveTeam(id, l.filter((_, i) => i !== +b.dataset.out)); }; });
    $$('[data-ready]', P).forEach(b => { b.onclick = () => { const r = READY.find(x => x[0] === b.dataset.ready); try { saveTeam(id, M.join(l, { name: r[0], job: r[1] })); } catch (e) { $('#t-form .err').textContent = e.message; } }; });
    $$('#team button, #t-form button', P).forEach(b => { b.disabled = !db; });
  }
  function blank() { edit = -1; $('#t-form').reset(); $('#t-go').textContent = 'Add subagent'; $('#t-form .err').textContent = ''; }
  const look = async p => { const id = open, v = { ...looks[id], ...p }; looks = { ...looks, [id]: v }; draw(); try { await db.doc(`looks/${id}`).set(v); } catch { toast('That change couldn’t be saved.'); } };
  function show(id) {
    const a = find(id); if (!a) return; open = id;
    P.innerHTML = `<div class="top" style="--k:${bg(a.face)}"><div class="pic">${face(a.face)}</div><div><h2 id="s-name">${esc(a.name)}</h2><span>${where(a)}, ${M.ago(a.updated, Date.now())}</span></div><button type="button" class="x">Close</button></div><div class="in"><div class="say ${a.group === 'needs' ? '' : 'calm'}"><b>${a.group === 'needs' ? 'It needs you' : a.group === 'working' ? 'Working now' : 'Last thing it did'}</b>${a.group === 'working' ? 'A new task waits until it finishes what it’s doing.' : esc(a.needs || a.did || line(a))}</div><h3>Give it a task</h3>${a.where === 'laptop' ? '<p class="lead">Your laptop has to be on, with this agent open in Claude there. If it isn’t, the task waits until it is.</p>' : ''}${form(`task-${id}`)}<section><h3>Its subagents</h3><p class="lead">Helpers this agent can hand parts of a task to. They start when you send a task, and finish with it.</p><div id="team"></div><form id="t-form"><div class="btns" id="t-ready"></div><label>Name<input id="t-name" maxlength="40" autocomplete="off" placeholder="Map designer"></label><label>Its job<textarea id="t-job" maxlength="300" placeholder="Plans the map and lists what to build"></textarea></label><p class="err" role="alert"></p><div class="btns"><button id="t-go">Add subagent</button></div></form></section><section><h3>Tasks you’ve sent</h3><div id="sent"></div></section><section><h3>See everything or stop it</h3><p class="lead">Read the full conversation, approve a step or stop the agent in Claude.</p><div class="btns" style="margin-top:12px"><a class="btn" target="_blank" rel="noopener" href="${link(a.id)}">Open in Claude</a></div></section><section><h3>Name and face</h3><p class="lead">Only changes how it looks here.</p><label>Name<input id="l-name" maxlength="80" autocomplete="off" value="${esc(a.name)}"></label><div class="faces">${FACES.map(f => `<button type="button" data-face="${f.id}" style="--k:${f.bg}" aria-label="${f.name}" aria-pressed="${f.id === a.face}">${face(f.id)}</button>`).join('')}</div><div class="btns"><button type="button" id="l-hide">${a.group === 'hidden' ? 'Show on main screen' : 'Hide from main screen'}</button></div></section></div>`;
    $('.x', P).onclick = () => P.close(); wire(P, `task-${id}`, a, () => show(id)); sent(); edit = -1; roster();
    $('#t-form').onsubmit = async e => { e.preventDefault(); const h = { name: $('#t-name').value, job: $('#t-job').value }; let l; try { l = M.join(crew(id), h, edit); } catch (x) { $('#t-form .err').textContent = x.message; return; } if (await saveTeam(id, l) && open === id) blank(); };
    $('#l-name').onchange = e => { const v = e.target.value.trim(); look({ name: v === a.title ? '' : v }); $('#s-name').textContent = v || a.title; };
    $$('[data-face]', P).forEach(b => { b.onclick = () => { look({ face: b.dataset.face }); $$('[data-face]', P).forEach(x => x.setAttribute('aria-pressed', x === b)); $('.top .pic', P).innerHTML = face(b.dataset.face); $('.top', P).style.setProperty('--k', bg(b.dataset.face)); }; });
    $('#l-hide').onclick = () => { look({ hidden: a.group !== 'hidden' }); P.close(); toast(a.group === 'hidden' ? 'Shown again.' : 'Hidden. Find it at the bottom of the page.'); }; for (const k of ['#l-name', '#l-hide']) $(k).disabled = !db; if (!P.open) P.showModal(); else P.scrollTop = 0;
  }
  const N = $('#new'); // emptied when closed, so the two forms never share ids on the page
  P.onclose = () => { open = null; P.innerHTML = ''; }; N.onclose = () => { N.innerHTML = ''; };
  $('#b-new').onclick = async () => {
    const put = () => { N.innerHTML = `<div class="in"><div class="btns" style="margin:0 0 18px;justify-content:space-between"><h2 id="n-title">New agent</h2><button type="button" class="x">Close</button></div><p class="lead">It starts as its own Claude session and appears in your list after you refresh.</p>${form('task-new', true)}</div>`; $('.x', N).onclick = () => N.close(); wire(N, 'task-new', null, () => N.close()); };
    put(); N.showModal(); $('#f-name').focus();
    if (!envs.length && able('list_environments')) try { const r = await call('list_environments', { limit: 50 }); envs = (r.environments || []).filter(e => e.state === 'active' && e.environment_id).map(e => ({ id: e.environment_id, name: e.kind === 'bridge' ? `On your laptop: ${String(e.name).split(':')[1] || e.name}` : `In the cloud: ${e.name}` })); const sel = $('#f-env'); if (sel && envs.length) { sel.innerHTML = envs.map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join(''); const c = envs.find(e => e.name.startsWith('In the cloud')); if (c) sel.value = c.id; } } catch { /* the cloud is used */ }
  };
  $('#b-fresh').onclick = refresh;
  $('#link button').onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = 'Connecting'; try { if (!mcp) mcp = await claude.use('mcp'); await call('list_triggers', { limit: 1 }); toast('Connected.'); await tools(); readJobs(); draw(); } catch { /* the reason is on the page */ } b.disabled = false; b.textContent = 'Connect to Claude'; };
  async function tools() { try { const s = (await mcp.listTools(CCR)).servers.find(s => s.server === CCR); can = s?.tools.map(t => t.name) || null; auth = s ? String(s.authStatus || '') : 'missing'; } catch (e) { can = null; auth = `list failed: ${e?.code}`; } if (can && !can.length) can = null; }

  // ---- connect
  (async () => {
    draw(); const late = setTimeout(() => { slow = true; draw(); }, 12000);
    if (!self.claude?.use) { clearTimeout(late); slow = true; draw(); notice('This app only works when you open it inside Claude, because that’s where your agents are.'); return; }
    claude.use('db').then(d => {
      db = d; keep(); if (!db) { clearTimeout(late); slow = true; draw(); notice('Your agent list can’t be opened here. Sign in to Claude and open this page again.'); return; }
      const lost = () => notice('The list stopped updating. Close this page and open it again.');
      db.doc('live/agents').onSnapshot(s => { if (s.exists) { clearTimeout(late); live = s.data(); if (ask && Date.now() - Date.parse(live.at) < 12e4) { ask = false; waiting(); } if (asked && Date.parse(live.at) >= asked) asked = 0; } else if (!s.metadata?.fromCache) { clearTimeout(late); live = { list: [], at: new Date().toISOString() }; } draw(); }, lost);
      db.doc('live/setup').onSnapshot(s => { setup = s.data(); waiting(); jobs = jobs.filter(j => j.id !== setup?.refresh); draw(); }, lost);
      db.collection('looks').onSnapshot(s => { looks = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); draw(); }, lost);
      db.collection('teams').onSnapshot(s => { teams = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); draw(); roster(); }, lost);
      db.collection('tasks').orderBy('at', 'desc').limit(200).onSnapshot(s => { tasks = s.docs.map(d => ({ ...d.data(), id: d.id })); draw(); sent(); }, lost);
    });
    claude.use('comments').then(c => { com = c; sent(); });
    mcp = await claude.use('mcp');
    if (mcp) { await tools(); if (can && !can.includes('create_trigger')) problem('create_trigger', { code: 'blocked_by_policy' }); readJobs(); } else problem('connect', { code: 'server_not_connected' });
    draw();
  })();
  setInterval(() => { if (!document.hidden) { draw(); sent(); } }, 6e4);
}
