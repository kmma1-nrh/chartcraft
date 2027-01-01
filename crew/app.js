{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const KEY = 'crew', bg = id => FACES.find(f => f.id === id).bg, letter = x => esc([...x.trim()][0]?.toUpperCase() || '?');

  // ---- what is saved
  let S, blocked = false, damaged = null;
  const read = k => { try { return localStorage.getItem(k); } catch { blocked = true; return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, v); } catch { blocked = true; } };
  const old = read(KEY); try { S = old ? M.parse(old) : M.sample(); } catch { S = M.sample(); damaged = old; write(KEY + '-damaged', old); }
  write(KEY, JSON.stringify(S)); // keeps the example's ids steady, so an unfinished agent still points at the right company
  let ui = { view: innerWidth < 700 ? 'list' : 'map', agent: null, company: null }; try { ui = { ...ui, ...JSON.parse(read(KEY + '-ui') || '{}') }; } catch {}
  const saveUi = () => write(KEY + '-ui', JSON.stringify(ui));
  const commit = n => { S = n; write(KEY, JSON.stringify(S)); draw(); };
  const attempt = (fn, box) => { try { commit(fn()); if (box) box.textContent = ''; return true; } catch (e) { if (box) box.textContent = e.message; else toast(e.message); return false; } };

  let tt; const tip = $('#toast');
  function toast(text, act, fn) {
    clearTimeout(tt); tip.textContent = text; if (act) { const b = document.createElement('button'); b.type = 'button'; b.textContent = act; b.onclick = () => { tip.hidePopover?.(); fn(); }; tip.append(b); }
    tip.hidePopover?.(); tip.showPopover?.(); tt = setTimeout(() => tip.hidePopover?.(), act ? 9000 : 4000);
  }

  // ---- map
  const map = $('#map'), world = $('#world'); let L, cam = { x: 0, y: 0, k: 1 };
  const place = () => { world.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.k})`; $('#z-val').textContent = `${Math.round(cam.k * 100)}%`; };
  function fit() {
    const w = map.clientWidth, h = map.clientHeight; if (!w || !h) return;
    cam.k = Math.min(1, Math.max(w < 700 ? .65 : .3, Math.min(w / L.w, (h - 70) / L.h)));
    cam.x = (w - L.w * cam.k) / 2; cam.y = Math.max(0, (h - 70 - L.h * cam.k) * .3); place();
  }
  function zoom(f, x = map.clientWidth / 2, y = map.clientHeight / 2) { const k = Math.min(2, Math.max(.2, cam.k * f)), r = k / cam.k; cam = { k, x: x - (x - cam.x) * r, y: y - (y - cam.y) * r }; place(); }
  const state = a => a.on ? '<small class="on">On</small>' : '<small>Off</small>';
  const count = n => `${n} agent${n === 1 ? '' : 's'}`;
  function card(o) {
    const st = `style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px`;
    if (o.type === 'you') return `<button type="button" class="card you" data-you ${st}"><span class="badge">${letter(S.name)}</span><span><b>${esc(S.name)}</b><small>You decide. ${count(S.agents.length)}.</small></span></button>`;
    if (o.type === 'company') { const c = S.companies.find(x => x.id === o.id); return `<button type="button" class="card company" data-company="${c.id}" ${st};--k:${c.color}"><span class="badge">${letter(c.name)}</span><span><b>${esc(c.name)}</b><small>${esc(c.about || count(S.agents.filter(a => a.company === c.id).length))}</small></span></button>`; }
    const a = S.agents.find(x => x.id === o.id); return `<button type="button" class="card" data-agent="${a.id}" ${st}"><span class="pic">${face(a.face)}</span><span><b>${esc(a.name)}</b><small>${esc(a.job)}</small>${state(a)}</span></button>`;
  }
  const link = ([a, b, how]) => { if (how === 'side') { const x = a.x + 13, y = b.y + b.h / 2; return `M${x} ${a.y + a.h}V${y - 10}Q${x} ${y} ${x + 10} ${y}H${b.x}`; } const x1 = a.x + a.w / 2, y1 = a.y + a.h, x2 = b.x + b.w / 2, m = (y1 + b.y) / 2; return `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${b.y}`; };
  function drawList() {
    const row = (a, d) => `<button type="button" class="row" data-agent="${a.id}" style="margin-left:${Math.min(d, 4) * 20}px;width:calc(100% - ${Math.min(d, 4) * 20}px)"><i class="pic">${face(a.face)}</i><span><b>${esc(a.name)}</b><small>${esc(a.job)}</small></span>${state(a)}</button>`;
    const tree = (c, b, d = 0) => S.agents.filter(a => a.company === c && a.boss === b).map(a => row(a, d) + tree(c, a.id, d + 1)).join('');
    $('#list').innerHTML = (S.agents.some(a => !a.company) ? `<section><div class="head"><h2>Works just for you</h2></div>${tree(null, null)}</section>` : '') + S.companies.map(c => `<section><div class="head"><span class="badge" style="--k:${c.color}">${letter(c.name)}</span><h2>${esc(c.name)}</h2><button type="button" data-company="${c.id}" aria-label="Edit ${esc(c.name)}">Edit</button></div>${tree(c.id, null) || '<p class="lead">No agents here yet.</p>'}</section>`).join('');
  }
  let shape = '';
  function draw() {
    const none = !S.agents.length && !S.companies.length, list = ui.view === 'list', was = document.activeElement?.closest?.('[data-agent],[data-company],[data-you]')?.dataset;
    L = M.layout(S); world.style.width = `${L.w}px`; world.style.height = `${L.h}px`;
    world.innerHTML = `<svg width="${L.w}" height="${L.h}" aria-hidden="true"><path d="${L.links.map(link).join('')}"/></svg>${L.nodes.map(card).join('')}`;
    drawList(); $('#team').textContent = S.name; $('#banner').hidden = !S.example; $('#empty').hidden = !none;
    map.hidden = $('#zoom').hidden = list; $('#list').hidden = !list; $('#v-map').setAttribute('aria-pressed', !list); $('#v-list').setAttribute('aria-pressed', list);
    const now = `${L.w}x${L.h}${ui.view}`; if (now !== shape) { shape = now; fit(); }
    const k = was && Object.keys(was)[0]; if (k) $(`main [data-${k}${was[k] ? `="${was[k]}"` : ''}]:not([hidden] *)`)?.focus({ preventScroll: true });
  }

  const pts = new Map(); let moved = false;
  map.addEventListener('pointerdown', e => { if (e.button) return; if (!pts.size) moved = false; pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }); });
  addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) return; const all = [...pts.values()], before = all.map(q => ({ ...q }));
    if (!moved && all.length < 2 && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 7) return;
    if (!moved) { moved = true; map.classList.add('drag'); }
    p.x = e.clientX; p.y = e.clientY;
    if (all.length === 1) { cam.x += p.x - before[0].x; cam.y += p.y - before[0].y; place(); return; }
    const [a, b] = all, [c, d] = before, r = map.getBoundingClientRect(), mid = (u, v) => [(u.x + v.x) / 2 - r.left, (u.y + v.y) / 2 - r.top], [x0, y0] = mid(c, d), [x1, y1] = mid(a, b);
    cam.x += x1 - x0; cam.y += y1 - y0; zoom(Math.hypot(a.x - b.x, a.y - b.y) / (Math.hypot(c.x - d.x, c.y - d.y) || 1), x1, y1);
  });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { pts.delete(e.pointerId); if (!pts.size) map.classList.remove('drag'); });
  map.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  map.addEventListener('wheel', e => { e.preventDefault(); const r = map.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  map.addEventListener('keydown', e => { const d = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] }[e.key]; if (d) { cam.x += d[0]; cam.y += d[1]; place(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoom(1.2); else if (e.key === '-') zoom(1 / 1.2); });
  map.addEventListener('focusin', e => { const c = e.target.closest('.card'); map.scrollLeft = map.scrollTop = 0; if (!c || !c.matches(':focus-visible')) return; const r = c.getBoundingClientRect(), m = map.getBoundingClientRect(); cam.x += Math.max(0, m.left + 16 - r.left) - Math.max(0, r.right - m.right + 16); cam.y += Math.max(0, m.top + 16 - r.top) - Math.max(0, r.bottom - m.bottom + 76); place(); });
  const size = new ResizeObserver(() => fit()); size.observe(map);
  $('#z-in').onclick = () => zoom(1.25); $('#z-out').onclick = () => zoom(1 / 1.25); $('#z-fit').onclick = fit;
  for (const v of ['map', 'list']) $(`#v-${v}`).onclick = () => { ui.view = v; saveUi(); draw(); };
  $('main').addEventListener('click', e => { const b = e.target.closest('[data-agent],[data-company],[data-you]'); if (!b) return; if (b.dataset.agent) openAgent(b.dataset.agent); else if (b.dataset.company) openCompany(b.dataset.company); else openManage(); });

  // ---- shared form pieces
  const opt = (v, t, sel) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(t)}</option>`;
  const companyOpts = sel => opt('', 'None, works just for me', sel || '') + S.companies.map(c => opt(c.id, c.name, sel)).join('');
  const bossOpts = (id, company, sel) => opt('', 'You', sel || '') + M.bosses(S, id, company).map(a => opt(a.id, `${a.name}, ${a.job}`, sel)).join('');
  const show = d => { if (!d.open) d.showModal(); };

  // ---- new agent, in three steps. The unfinished one is kept.
  const W = $('#d-agent'), free = () => FACES.find(f => !S.agents.some(a => a.face === f.id)) || FACES[0];
  function newAgent(company) {
    if (!ui.agent) { const f = free(); ui.agent = { step: 0, face: f.id, name: f.name, named: false, job: '', does: '', company: company ?? S.companies[0]?.id ?? '', boss: '' }; }
    if (company) { ui.agent.company = company; ui.agent.boss = ''; } wizard(); show(W);
  }
  function wizard(focus) {
    const d = ui.agent; if (!S.companies.some(c => c.id === d.company)) d.company = ''; if (!M.bosses(S, null, d.company).some(b => b.id === d.boss)) d.boss = ''; saveUi();
    const pages = [
      () => `<h2 id="w-title">Choose a face</h2><p class="lead">You can change it later.</p><div class="faces">${FACES.map(f => `<button type="button" data-face="${f.id}" style="--k:${f.bg}" aria-pressed="${f.id === d.face}">${face(f.id)}<span>${f.name}${S.agents.some(a => a.face === f.id) ? ' (in use)' : ''}</span></button>`).join('')}</div>`,
      () => `<h2 id="w-title">Name and job</h2><label class="f">Name<input id="w-name" maxlength="60" autocomplete="off" value="${esc(d.name)}"></label><label class="f">Job title <small>Pick one below or write your own</small><input id="w-job" maxlength="60" autocomplete="off" value="${esc(d.job)}"></label><div class="jobs">${M.JOBS.map(j => `<button type="button" data-job="${esc(j[0])}" aria-pressed="${j[0] === d.job}"><b>${j[0]}</b><small>${j[1]}</small></button>`).join('')}</div>`,
      () => `<h2 id="w-title">Place in the team</h2><label class="f">Company<select id="w-company">${companyOpts(d.company)}</select></label><label class="f">Reports to<select id="w-boss">${bossOpts(null, d.company, d.boss)}</select></label><label class="f">What it does <small>Every task will start from this</small><textarea id="w-does" maxlength="2000">${esc(d.does)}</textarea></label>`,
    ];
    W.innerHTML = `<div class="stage" style="--k:${bg(d.face)}"><div class="fig">${face(d.face, innerWidth > 700)}</div><div class="who"><b></b><span></span></div></div><div><div class="body">${pages[d.step]()}</div><div class="foot"><button type="button" id="w-back">${d.step ? 'Back' : 'Cancel'}</button><span class="err" role="alert"></span><button type="button" class="main" id="w-next">${d.step < 2 ? 'Continue' : 'Add agent'}</button></div></div>`;
    const who = () => { $('.who b', W).textContent = d.name || 'No name yet'; $('.who span', W).textContent = d.job || `Step ${d.step + 1} of 3`; }; who();
    const keep = () => { saveUi(); who(); $('.err', W).textContent = ''; }, setJob = v => { const was = M.JOBS.find(j => j[0] === d.job)?.[2] || ''; if (!d.does || d.does === was) d.does = M.JOBS.find(j => j[0] === v)?.[2] || ''; d.job = v; };
    $$('[data-face]', W).forEach(b => { b.onclick = () => { d.face = b.dataset.face; if (!d.named) d.name = FACES.find(f => f.id === d.face).name; const y = $('.body', W).scrollTop; wizard(); $('.body', W).scrollTop = y; $(`[data-face=${d.face}]`, W).focus({ preventScroll: true }); }; });
    const marks = () => $$('[data-job]', W).forEach(b => b.setAttribute('aria-pressed', b.dataset.job === d.job));
    $$('[data-job]', W).forEach(b => { b.onclick = () => { setJob(b.dataset.job); $('#w-job').value = d.job; marks(); keep(); }; });
    const on = (id, fn) => { const el = $(id, W); if (el) el.oninput = () => { fn(el.value); keep(); }; };
    on('#w-name', v => { d.name = v; d.named = true; }); on('#w-job', v => { setJob(v); marks(); }); on('#w-does', v => { d.does = v; }); on('#w-boss', v => { d.boss = v; });
    on('#w-company', v => { d.company = v; d.boss = ''; $('#w-boss').innerHTML = bossOpts(null, v, ''); });
    $('#w-back').onclick = () => { if (d.step) { d.step--; wizard(true); } else { ui.agent = null; saveUi(); W.close(); } };
    $('#w-next').onclick = () => {
      const err = $('.err', W);
      if (d.step === 1 && !d.name.trim()) { err.textContent = 'Give the agent a name.'; $('#w-name').focus(); return; }
      if (d.step === 1 && !d.job.trim()) { err.textContent = 'Pick or write a job title.'; $('#w-job').focus(); return; }
      if (d.step < 2) { d.step++; wizard(true); return; }
      if (attempt(() => M.addAgent(S, d), err)) { ui.agent = null; saveUi(); W.close(); const a = S.agents.at(-1); toast(`${a.name} joined the team.`, 'Open', () => openAgent(a.id)); }
    };
    if (focus) { const t = $('h2', W); t.tabIndex = -1; t.focus(); }
  }

  // ---- company: new or edit
  const C = $('#d-company');
  function openCompany(id) {
    const c = S.companies.find(x => x.id === id), d = c ? { ...c } : ui.company ||= { name: '', about: '', site: '', color: M.COLORS[S.companies.length % M.COLORS.length] };
    C.innerHTML = `<div class="body"><h2 id="c-title">${c ? 'Edit company' : 'Add company'}</h2><label class="f">Name<input id="c-name" maxlength="60" autocomplete="off" value="${esc(d.name)}"></label><label class="f">What it sells, and to whom<textarea id="c-about" maxlength="300">${esc(d.about)}</textarea></label><label class="f">Website <small>Optional</small><input id="c-site" maxlength="200" inputmode="url" autocomplete="off" value="${esc(d.site)}"></label><fieldset class="swatches f" style="margin-top:16px"><legend>Colour</legend>${M.COLORS.map((k, i) => `<button type="button" data-k="${k}" style="--k:${k}" aria-label="Colour ${i + 1}" aria-pressed="${k === d.color}"></button>`).join('')}</fieldset>${c ? '<div class="btns" style="margin-top:24px"><button type="button" id="c-agent">Add agent here</button><button type="button" class="danger" id="c-del">Remove company</button></div>' : '<p class="lead" style="margin-bottom:0">It starts with a Head of Marketing and a Head of Sales, both switched off.</p>'}</div><div class="foot"><button type="button" id="c-no">Cancel</button><span class="err" role="alert"></span><button type="button" class="main" id="c-ok">${c ? 'Save changes' : 'Add company'}</button></div>`;
    const keep = () => { $('.err', C).textContent = ''; if (!c) saveUi(); };
    for (const k of ['name', 'about', 'site']) $(`#c-${k}`).oninput = e => { d[k] = e.target.value; keep(); };
    $$('[data-k]', C).forEach(b => { b.onclick = () => { d.color = b.dataset.k; $$('[data-k]', C).forEach(x => x.setAttribute('aria-pressed', x === b)); keep(); }; });
    $('#c-no').onclick = () => { if (!c) { ui.company = null; saveUi(); } C.close(); };
    $('#c-ok').onclick = () => {
      const ok = attempt(() => c ? M.editCompany(S, id, d) : M.addCompany(S, d), $('.err', C)); if (!ok) { $('#c-name').focus(); return; }
      if (!c) { ui.company = null; saveUi(); toast(`${S.companies.at(-1).name} added with two managers.`); } C.close();
    };
    if (c) { $('#c-agent').onclick = () => { C.close(); newAgent(id); };
      $('#c-del').onclick = () => { const before = S, n = S.agents.filter(a => a.company === id).length; C.close(); commit(M.removeCompany(S, id)); toast(`${c.name} removed${n ? ` with ${count(n)}` : ''}.`, 'Undo', () => commit(before)); }; }
    show(C);
  }

  // ---- one agent
  const P = $('#d-sheet'); let tab = 'profile', who = null;
  const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  function openAgent(id) { who = id; tab = 'profile'; sheet(); show(P); }
  function sheet(focus) {
    const a = S.agents.find(x => x.id === who); if (!a) { P.close(); return; } const set = (p, box) => attempt(() => M.editAgent(S, who, p), box);
    const tabs = { profile: 'Profile', rules: 'Rules', may: 'Permissions', log: 'Activity' };
    const body = {
      profile: () => `<p class="note">Agents can’t do tasks yet. What you set here is what they’ll follow once AI is connected.</p><div class="sw"><label for="s-on"><b>On the team</b><small>Switch off to leave this agent out of future work</small></label><input type="checkbox" id="s-on" ${a.on ? 'checked' : ''}></div><label class="f">Name<input id="s-nm" maxlength="60" autocomplete="off" value="${esc(a.name)}"></label><label class="f">Job title<input id="s-job" maxlength="60" autocomplete="off" value="${esc(a.job)}"></label><label class="f">What it does<textarea id="s-does" maxlength="2000">${esc(a.does)}</textarea></label><label class="f">Company<select id="s-co">${companyOpts(a.company)}</select></label><label class="f">Reports to<select id="s-boss">${bossOpts(a.id, a.company, a.boss)}</select></label><p class="err" role="alert"></p><div class="end"><h3>Face</h3><div class="faces">${FACES.map(f => `<button type="button" data-face="${f.id}" style="--k:${f.bg}" aria-label="${f.name}" aria-pressed="${f.id === a.face}">${face(f.id)}</button>`).join('')}</div></div><div class="end"><h3>Remove ${esc(a.name)}</h3><p>Anyone reporting to this agent moves up one level.</p><button type="button" class="danger" id="s-del">Remove agent</button></div>`,
      rules: () => `<h3>Rules for ${esc(a.name)}</h3><p class="lead">Things this agent must always follow, such as “Never mention prices” or “Write in French”.</p><form id="r-form"><label class="f" style="margin:0">New rule<input id="r-new" maxlength="500" autocomplete="off"></label><div class="btns"><button class="main">Add rule</button></div></form>${a.rules.length ? `<ul class="rules">${a.rules.map((r, i) => `<li><span>${esc(r)}</span><button type="button" data-rule="${i}" aria-label="Remove rule: ${esc(r)}">Remove</button></li>`).join('')}</ul>` : '<p class="lead" style="margin-top:20px">No rules yet.</p>'}`,
      may: () => `<div class="sw"><label for="p-web"><b>Search the web</b><small>Look things up and read public pages</small></label><input type="checkbox" id="p-web" ${a.may.web ? 'checked' : ''}></div><div class="sw"><label for="p-draft"><b>Write drafts</b><small>Prepare emails, posts and documents for you to read</small></label><input type="checkbox" id="p-draft" ${a.may.draft ? 'checked' : ''}></div><div class="sw"><label for="p-ask"><b>Ask before sending, buying or posting</b><small>Always on, for every agent</small></label><input type="checkbox" id="p-ask" checked disabled></div>`,
      log: () => `<p class="lead" style="margin-top:0">Changes to this agent. Finished tasks will show here too.</p><ul class="log">${a.log.map(l => `<li><span>${esc(l.text)}</span><time>${when(l.at)}</time></li>`).join('')}</ul>`,
    };
    P.innerHTML = `<div class="top" style="--k:${bg(a.face)}"><div class="pic">${face(a.face)}</div><div class="t"><h2 id="s-name">${esc(a.name)}</h2><span>${esc(a.job)}</span></div><button type="button" class="x" id="s-x">Close</button></div><div class="tabs" role="tablist">${Object.entries(tabs).map(([k, t]) => `<button type="button" role="tab" id="t-${k}" aria-controls="s-body" aria-selected="${k === tab}" tabindex="${k === tab ? 0 : -1}">${t}</button>`).join('')}</div><div class="body" id="s-body" role="tabpanel" aria-labelledby="t-${tab}">${body[tab]()}</div>`;
    const again = () => { const y = $('#s-body').scrollTop, id = document.activeElement?.id; sheet(); $('#s-body').scrollTop = y; if (id) document.getElementById(id)?.focus({ preventScroll: true }); };
    const err = $('.err', P), on = (id, ev, fn) => { const el = $(id, P); if (el) el[ev] = () => fn(el); };
    $('#s-x').onclick = () => P.close();
    Object.keys(tabs).forEach((k, i, all) => { const b = $(`#t-${k}`); b.onclick = () => { tab = k; sheet(k); }; b.onkeydown = e => { const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (s) { e.preventDefault(); tab = all[(i + s + all.length) % all.length]; sheet(tab); } }; });
    on('#s-on', 'onchange', el => set({ on: el.checked }));
    const title = () => { const n = S.agents.find(x => x.id === who); $('#s-name').textContent = n.name; $('.t span', P).textContent = n.job; $$('.end h3', P).at(-1).textContent = `Remove ${n.name}`; };
    on('#s-nm', 'onchange', el => { if (set({ name: el.value }, err)) title(); }); on('#s-job', 'onchange', el => { if (set({ job: el.value }, err)) title(); });
    on('#s-does', 'oninput', el => set({ does: el.value })); on('#s-co', 'onchange', el => { set({ company: el.value }, err); again(); }); on('#s-boss', 'onchange', el => { set({ boss: el.value }, err); });
    $$('[data-face]', P).forEach(b => { b.onclick = () => { set({ face: b.dataset.face }); again(); $(`[data-face=${b.dataset.face}]`, P).focus({ preventScroll: true }); }; });
    on('#s-del', 'onclick', () => { const before = S; P.close(); commit(M.removeAgent(S, a.id)); toast(`${before.agents.find(x => x.id === a.id).name} removed.`, 'Undo', () => commit(before)); });
    on('#p-web', 'onchange', el => set({ may: { web: el.checked } })); on('#p-draft', 'onchange', el => set({ may: { draft: el.checked } }));
    const form = $('#r-form', P); if (form) form.onsubmit = e => { e.preventDefault(); const v = $('#r-new').value.trim(); if (v) { set({ rules: [...a.rules, v] }); sheet(); } $('#r-new').focus(); };
    $$('[data-rule]', P).forEach(b => { b.onclick = () => { set({ rules: a.rules.filter((_, i) => i !== +b.dataset.rule) }); sheet(); $('#r-new').focus(); }; });
    if (focus) $(`#t-${focus}`).focus();
  }

  // ---- manage
  const G = $('#d-manage');
  function openManage() {
    G.innerHTML = `<div class="body"><h2 id="m-title">Manage</h2><label class="f">Team name<input id="m-name" maxlength="60" autocomplete="off" value="${esc(S.name)}"></label><div class="end"><h3>Back up</h3><p>Your team is saved only in this browser. Copy a backup to keep it safe or move it to another device.</p><textarea id="m-out" readonly aria-label="Backup text">${esc(JSON.stringify(S))}</textarea><div class="btns"><button type="button" id="m-copy">Copy backup</button></div></div><div class="end"><h3>Restore</h3><p>This replaces the team you have now.</p><textarea id="m-in" aria-label="Paste your backup"></textarea><p class="err" role="alert"></p><div class="btns"><button type="button" id="m-put">Restore backup</button></div></div><div class="end"><h3>Start over</h3><p>Removes every company and agent.</p><button type="button" class="danger" id="m-clear">Clear the team</button></div></div><div class="foot"><span></span><button type="button" class="main" id="m-x">Done</button></div>`;
    $('#m-name').onchange = e => { const v = e.target.value.trim(); if (v) { commit({ ...S, name: v }); $('#m-out').value = JSON.stringify(S); } else e.target.value = S.name; };
    $('#m-copy').onclick = async () => { const t = $('#m-out'); try { await navigator.clipboard.writeText(t.value); toast('Backup copied.'); } catch { t.select(); toast('Select the text and copy it yourself. This browser blocked copying.'); } };
    $('#m-put').onclick = () => { const before = S; if (attempt(() => M.parse($('#m-in').value), $('.err', G))) { G.close(); toast('Backup restored.', 'Undo', () => commit(before)); } };
    $('#m-clear').onclick = () => { G.close(); clear(); }; $('#m-x').onclick = () => G.close(); show(G);
  }
  const clear = () => { const before = S; commit({ ...M.blank(), name: S.name }); toast('Team cleared.', 'Undo', () => commit(before)); };

  $('#b-agent').onclick = $('#e-agent').onclick = () => newAgent(); $('#b-company').onclick = $('#e-company').onclick = () => openCompany(); $('#b-manage').onclick = openManage; $('#b-fresh').onclick = clear;
  addEventListener('storage', e => { if (e.key === KEY && e.newValue && !$('dialog[open]')) try { S = M.parse(e.newValue); draw(); } catch {} });
  draw(); document.fonts?.ready.then(fit);
  if (blocked) toast('This browser is blocking storage, so your team won’t be kept after you close the page.');
  else if (damaged) toast('Your saved team couldn’t be read, so this is the example. A copy of the old data was kept.');
}
