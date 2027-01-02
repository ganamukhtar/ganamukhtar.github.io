// On the sample page (try.html) this same code runs with made-up posts, and nothing is sent anywhere.
const TRY = window.TRY, $ = q => document.querySelector(q), APPS = { tt: 'TikTok', ig: 'Instagram', yt: 'YouTube', fb: 'Facebook', th: 'Threads', bs: 'Bluesky', li: 'LinkedIn', pi: 'Pinterest', db: 'Dropbox', gd: 'Google Drive' };
const NEXT = { x: 'X', sn: 'Snapchat' };
if (TRY) for (const k in NEXT) { APPS[k] = NEXT[k]; delete NEXT[k]; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), web = u => /^https:\/\//.test(u ?? '') || TRY && u ? esc(u) : '', link = p => TRY ? p.slice(1) + '.html' : p;
const ap = (k, m = '') => `<span class="ap ${m}"><svg aria-hidden="true"><use href="#i-${k}"/></svg></span>`;
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), many = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
let anyone = false, me = null, busy = '', make = null, add = null, sure = '', shots = [], media = [], tk = {}, page = 'home', sheet = ''; const from = /^#from-(\w+)/.exec(location.hash)?.[1];
const mem = { get: k => { try { return localStorage.getItem(k); } catch {} }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
let skipped = !TRY && mem.get('skip');

let tm; const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tm); tm = setTimeout(() => e.hidden = true, 4500); };
// A connection can drop for a second, so try again quietly before saying anything. Paying and emailing codes are never repeated.
const again = (path, method, file) => !file && (method !== 'POST' || /^(flows|videos|check|go|jobs)\b/.test(path)), rest = ms => new Promise(r => setTimeout(r, ms));
async function call(path, method = 'GET', body, type) {
  if (TRY) return TRY(path, method, body);
  const file = body instanceof Blob, tries = again(path, method, file) ? [0, 300, 900, 2000, 3000] : [0];
  if (!file && body && ['flows', 'videos'].includes(path)) body = { ...body, once: crypto.randomUUID().replaceAll('-', '') }; // so it's only added once
  let r, d;
  for (const [n, ms] of tries.entries()) {
    if (ms) await rest(ms);
    r = await fetch('/api/' + path, { method, keepalive: ['DELETE', 'PATCH'].includes(method), headers: body ? { 'Content-Type': file ? type : 'application/json' } : {}, body: file ? body : body && JSON.stringify(body), signal: path === 'me' && method === 'GET' ? AbortSignal.timeout(12e3) : undefined }).catch(() => null);
    d = await r?.json().catch(() => null) ?? null;
    if (n && r && (method === 'DELETE' && r.status === 404 || path.startsWith('jobs/') && r.status === 409)) return {}; // the first try got through after all
    if (r && d && r.status < 500) break;
  }
  if (!r?.ok || !d) throw Object.assign(new Error(d?.error ?? 'That didn’t go through. Check your internet and try again.'), { code: r?.status, open: d?.open, again: d?.again });
  return d;
}
let retry; async function load(quiet) {
  const was = quiet && JSON.stringify(me);
  try { me = await call('me'); } catch (e) {
    if (e.code === 401) { me = false; anyone = e.open; }
    else { clearTimeout(retry); retry = setTimeout(load, me === null ? 4000 : 10e3, true); } // only refreshing, so there's nothing to tell the person
  }
  if (!quiet || JSON.stringify(me) !== was) draw();
  watch();
}
// While posts are on their way, keep them moving and show how they're doing.
const live = () => ['home', 'workflows', 'flow'].includes(page);
let soon, quick = 0; function watch() {
  clearTimeout(soon); if (!me) return;
  const next = me.jobs.some(leaving); if (!next) quick = 0; if (!next && !me.jobs.some(j => ['getting', 'sending'].includes(j.state))) return;
  soon = setTimeout(async () => { if (document.hidden || !live() || busy || sure) return watch(); await call('go', 'POST').catch(() => {}); if (live() && !busy && !sure && !sheet) await load(true); else watch(); }, TRY ? 1500 : next && quick++ < 3 ? 500 : 3000);
}
// A post you've started waits in this browser while you connect an app, then goes away.
const draft = {
  db: () => new Promise((ok, no) => { const q = indexedDB.open('draft', 1); q.onupgradeneeded = () => q.result.createObjectStore('d'); q.onsuccess = () => ok(q.result); q.onerror = no; }),
  run: async (how, fn) => { try { const db = await draft.db(); return await new Promise((ok, no) => { const t = db.transaction('d', how), q = fn(t.objectStore('d')); t.oncomplete = () => { db.close(); ok(q.result); }; t.onerror = t.onabort = no; }); } catch {} },
  set: v => draft.run('readwrite', s => s.put(v, 1)), take: async () => { const v = await draft.run('readonly', s => s.get(1)); await draft.run('readwrite', s => s.delete(1)); return v; },
};
const keepFor = { get: () => { try { const v = JSON.parse(sessionStorage.getItem('back')); sessionStorage.removeItem('back'); return v; } catch {} }, set: v => { try { sessionStorage.setItem('back', JSON.stringify(v)); } catch {} } };
const acc = i => me.accounts.find(a => a.id === i), src = () => me.accounts.filter(a => me.starts.includes(a.app) && a.ok), dst = () => me.accounts.filter(a => a.ok), stored = a => ['ig', 'tt', 'bs', 'li', 'pi', 'th', 'db', 'gd'].includes(a), byHand = () => dst().filter(a => me.store || !stored(a.app));
// The app's name is enough until someone has two accounts on it.
const label = a => me.accounts.filter(x => x.app === a.app).length > 1 ? `${APPS[a.app]} (${a.name})` : APPS[a.app];
const when = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? many(Math.round(m / 60), 'hour') + ' ago' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }); };
const sw = (id, on, l) => `<button class="sw" id="${id}" role="switch" aria-checked="${on}" aria-label="${esc(l)}"></button>`;

// Rows that belong together: one missing video, or one tap that posts to several apps. TikTok always has its own.
const same = j => ['file', 'ready'].includes(j.state) && !(j.state === 'ready' && j.app === 'tt') ? me.jobs.filter(x => x.state === j.state && x.video === j.video && (x.state === 'file' || x.app !== 'tt')) : [j];
const files = a => ['db', 'gd'].includes(a), sentTo = l => l.every(files) ? 'Saved' : 'Posted'; // these keep a copy instead of posting it
const STATE = { queued: 'Sending', sending: 'Sending', getting: 'Sending', done: 'Posted', skipped: 'Skipped' };
const pic = j => web(j.thumb) ? `<img class="pic" src="${web(j.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="pic"></span>', title = j => esc(j.caption.split('\n').find(x => x.trim()) ?? 'No caption');
function job(j) {
  const app = j.app, off = busy === j.id ? 'disabled' : '', b = (d, t, alt) => `<button class="btn sm ${alt ? 'alt' : ''}" data-${d}="${j.id}" ${off}>${t}</button>`;
  const act = j.state === 'ready' ? (app === 'tt' ? b('look', 'Look and post') : b('send', off ? 'Posting' : 'Post it')) + b('skip', 'Skip', 1) : j.state === 'check' ? b('send', 'Send it') + b('skip', 'Skip', 1) : j.state === 'failed' ? b('send', 'Try again') + b('skip', 'Skip', 1)
    : j.state === 'file' ? (j.kind === 'photos' || (same(j).every(x => stored(x.app)) && !me.store) ? '' : `<label class="btn sm" ${off}>${off ? 'Sending' : 'Add video'}<input type="file" accept="video/*" data-file="${j.id}" hidden ${off}></label>`) + b('skip', 'Skip', 1)
    : j.state === 'done' && web(j.link) ? `<a class="btn sm alt" href="${web(j.link)}" target="_blank" rel="noopener">See it</a>` : j.state === 'queued' ? b('send', off ? 'Sending' : 'Send now', 1) : '';
  const all = same(j), mine = x => acc(x.account) ?? { app: x.app, name: '' }, who = [...new Set(all.map(x => mine(x).vis ?? 'public'))];
  const line = j.state === 'ready' ? `Ready for ${and(all.map(x => label(mine(x))))}.${app === 'tt' ? '' : who.length === 1 ? ` ${VIS[who[0]]} can see it.`.replace('Only me can', 'Only you can') : ` ${all.filter(x => mine(x).vis && mine(x).vis !== 'public').map(x => `${label(mine(x))}: ${VIS[mine(x).vis].toLowerCase()}`).join('. ')}.`}` : j.note && j.state !== 'done' ? j.note : j.state === 'done' ? sentTo([app]) + ' ' + when(j.done).replace('Just', 'just') : STATE[j.state];
  return `<div class="job">${pic(j)}<div><h3>${title(j)}</h3><div class="to">${all.map(x => ap(x.app)).join('')}<span class="s mut">${esc(line)}</span></div></div><div class="act">${act}</div></div>`;
}

const leaving = j => j.state === 'queued' && j.due <= Date.now() + 6e4 && !!acc(j.account)?.ok; // goes by itself in a moment
const held = j => j.state === 'queued' && !leaving(j), how = j => !held(j) ? STATE[j.state] : acc(j.account)?.ok ? 'Trying again soon' : 'Needs connecting again';
// An app that signed them out gets a button that goes straight to signing in again.
const cut = j => ['queued', 'getting'].includes(j.state) && acc(j.account)?.ok === 0 && me.ready[j.app];
function post(all) { // one row for each post, with every app it went to
  const j = all[0], due = all.filter(x => held(x) && acc(x.account)?.ok), done = all.filter(x => x.state === 'done'), off = busy === j.video ? 'disabled' : '';
  const line = done.length ? sentTo(done.map(x => x.app)) + ' ' + when(Math.max(...done.map(x => x.done))).replace('Just', 'just') : '';
  return `<div class="job">${pic(j)}<div><h3>${title(j)}</h3>${line ? `<span class="s mut">${esc(line)}</span>` : ''}<div class="went">${all.map(x => { const done = x.state === 'done', to = done && !/^You deleted/.test(x.note ?? '') && (web(x.link) || web(acc(x.account)?.page)); return `<span title="${esc(x.note ?? '')}">${ap(x.app)}${cut(x) ? `<a class="btn sm" href="/connect/${x.app}" data-again>Reconnect ${APPS[x.app]}</a>` : `<span>${done ? esc(x.note || sentTo([x.app])) : how(x)}</span>`}${to ? `<a href="${to}" target="_blank" rel="noopener" aria-label="See it on ${APPS[x.app]}">See it</a>` : ''}</span>`; }).join('')}</div></div>${due.length ? `<div class="act"><button class="btn sm alt" data-now="${j.video}" ${off}>${off ? 'Sending' : 'Send now'}</button></div>` : ''}</div>`;
}

// One grid for picking apps, used everywhere. An app that isn't connected yet is a link to connect it.
const grid = (kind, on, { skip, only, no = {}, keys = Object.keys(APPS), again } = {}) => `<div class="grid">${keys.flatMap(k => {
  const mine = again ? [] : me.accounts.filter(a => a.app === k && a.id !== skip && (a.ok || on?.includes(a.id)) && (!only || only.includes(a.id) || no[a.app]));
  const join = me.ready[k] && !only && !(skip && acc(skip)?.app === k) ? `<a href="/connect/${k}">${ap(k)}<span>${APPS[k]}</span></a>` : '';
  return mine.length ? mine.map(a => no[k] ? `<button class="no" disabled>${ap(k)}<span>${APPS[k]}<small>${no[k]}</small></span></button>` : `<button data-${kind}="${a.id}" id="${kind}-${a.id}" ${on ? `aria-pressed="${on.includes(a.id)}"` : ''} ${busy ? 'disabled' : ''}>${ap(k)}<span>${APPS[k]}${mine.length > 1 ? `<small>${esc(a.name)}</small>` : ''}</span></button>`) : [join];
}).join('')}</div>`;
// With lots of accounts, each app shows once. Tapping it opens just that app's accounts.
let into = ''; const wide = () => me.accounts.length > 8, lots = n => `${n} account${n === 1 ? '' : 's'}`;
const byApp = (kind, on, { skip, only, no = {}, keys = Object.keys(APPS) } = {}) => {
  const of = k => me.accounts.filter(a => a.app === k && a.id !== skip && (a.ok || on?.includes(a.id)) && (!only || only.includes(a.id) || no[k])), press = a => on ? `aria-pressed="${on.includes(a.id)}"` : '', off = busy ? 'disabled' : '';
  const l = keys.filter(k => of(k).length || me.ready[k] && !only), one = l.length === 1 && of(l[0]).length > 1, k = one ? l[0] : l.includes(into) && of(into).length > 1 ? into : '';
  if (k) return `${one ? '' : '<button class="lk up" id="up">‹ All apps</button>'}<div class="hd2">${ap(k)}<h3>${APPS[k]}</h3></div><div class="pl">${only || !me.ready[k] ? '' : `<a class="plus" href="/connect/${k}">+ Connect another</a>`}${of(k).map(a => `<button data-${kind}="${a.id}" id="${kind}-${a.id}" ${press(a)} ${off}>${esc(a.name)}</button>`).join('')}</div>`;
  return `<div class="grid">${l.map(k => { const m = of(k), n = m.filter(a => on?.includes(a.id)).length, t = s => `${ap(k)}<span>${APPS[k]}<small>${s}</small></span>`;
    return !m.length ? `<a href="/connect/${k}">${t('Connect')}</a>` : no[k] ? `<button class="no" disabled>${t(no[k])}</button>` : m.length === 1 ? `<button data-${kind}="${m[0].id}" id="${kind}-${m[0].id}" ${press(m[0])} ${off}>${t(esc(m[0].name))}</button>` : `<button data-into="${k}" id="into-${k}" ${on ? `aria-pressed="${n > 0}"` : ''}>${t(n ? `${n} picked` : lots(m.length))}</button>`; }).join('')}</div>`;
};
const pick = (kind, on, o) => (wide() ? byApp : grid)(kind, on, o);
const pickMore = (...a) => { const h = pick(...a); return h + (h.includes('class="pl"') ? '' : '<button class="lk" id="more">Connect another account</button>'); }; // inside one app, it has its own button
const later = () => { const l = [...Object.keys(APPS).filter(k => !me.ready[k]), ...Object.keys(NEXT)]; return l.length ? `<div class="later s mut">Coming soon ${l.map(k => `<span title="${APPS[k] ?? NEXT[k]}">${ap(k, 'm')}</span>`).join('')}</div>` : ''; };
const safe = '<p class="s mut safe">You sign in on each app’s own page, so we never see your password.</p>';
const path = () => `<div class="path" aria-hidden="true">${ap(acc(make.src)?.app ?? 'ig')}${wide() ? `<span>${esc(acc(make.src)?.name ?? '')}</span>` : ''}<span>→</span>${make.dests.map(i => ap(acc(i).app)).join('') || '<span class="mut">Tap the apps below</span>'}</div>`;
const end = (id, t, ok) => `<div class="end"><button class="btn" id="${id}" ${ok && !busy ? '' : 'disabled'}>${busy ? 'One moment' : t}</button></div>`;
const VIS = { public: 'Everyone', unlisted: 'Anyone with the link', private: 'Only me' };
// YouTube has to let people choose this. It's set once for each channel, so nobody is asked every time.
const vis = a => `<label class="field" for="vis">Who can see new videos</label><select id="vis" ${busy ? 'disabled' : ''}>${Object.entries(VIS).map(([k, t]) => `<option value="${k}" ${k === (a.vis ?? 'public') ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const seen = l => { const o = l.map(acc).filter(a => a.app === 'yt' && (a.vis ?? 'public') !== 'public'), open = l.some(i => acc(i).app !== 'tt' && !files(acc(i).app) && !o.includes(acc(i))); // TikTok asks on its own page
  return open || o.length ? `<p class="s mut seen">${[open && 'Everyone can see these posts.', ...o.map(a => `${esc(label(a))}: ${VIS[a.vis].toLowerCase()}.`)].filter(Boolean).join(' ')}</p>` : ''; };

// Pinterest needs a board. It's picked once for each account.
const pins = {}, boardless = l => l.map(acc).filter(a => a?.app === 'pi' && a.ok && !a.board);
const getPins = i => { pins[i] = []; pins[i].wait = 1; call(`accounts/${i}/boards`).then(l => pins[i] = l, e => pins[i] = Object.assign([], { bad: e.message })).then(draw); };
const board = a => { const l = pins[a.id]; if (!l) setTimeout(() => pins[a.id] || getPins(a.id)); const t = label(a).replace('Pinterest', 'Pinterest board');
  return `<label class="field" for="b-${a.id}">${esc(t)}</label>${l && !l.wait && !l.length ? `<p class="s ${l.bad ? 'bad' : 'mut'}">${esc(l.bad ?? 'You don’t have a board yet. Make one on Pinterest, then come back.')}</p><button class="btn sm alt" style="margin-top:10px" data-pins="${a.id}">Look again</button>` : `<select id="b-${a.id}" data-board="${a.id}" ${busy || !l || l.wait ? 'disabled' : ''}>${a.board ? '' : `<option value="">${!l || l.wait ? 'Getting your boards' : 'Pick a board'}</option>`}${a.board && !l?.some(b => b.name === a.board) ? `<option value="" selected>${esc(a.board)}</option>` : ''}${(l ?? []).map(b => `<option value="${esc(b.id)}" ${b.name === a.board ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>`}`; };

// Someone's own posts on one account, straight from that app. Facebook also lets them change or delete the ones sent from here.
const SHOWS = ['ig', 'fb', 'th'], theirs = {}, gone = new Set, getPosts = i => { theirs[i] = { wait: 1, l: theirs[i]?.l }; return call(`accounts/${i}/posts`).then(l => theirs[i] = { l }, e => theirs[i] = { bad: e.message }).then(draw); };
const first = x => x.text.split('\n').find(t => t.trim()) ?? 'No caption', onDay = t => new Date(t).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }); let words = null;
const tile = x => `<button data-post="${esc(x.id)}" aria-label="${esc(first(x))}">${web(x.pic) ? `<img src="${web(x.pic)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<span>${esc(first(x))}</span></button>`;

// Plans. Paying, cards and receipts are all on Stripe's own pages.
let want = '', yearly = false; const needs = () => !!me?.pay && !me.plan, day = t => new Date(t).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }), ORDER = ['me', 'few', 'agency'];
const reach = p => p.per === 1 ? 'One account on each app' : p.per > 99 ? 'Unlimited accounts' : `Up to ${p.per} accounts on each app`;
const cost = (k, y = yearly) => '$' + me.plans[k][y ? 'year' : 'price'], per = y => y ? 'a year' : 'a month';
// Going down, or from yearly to monthly, waits until the time they paid for is over.
const waits = p => { const up = ORDER.indexOf(want) - ORDER.indexOf(p.id); return p.yearly && !yearly ? up <= 0 : yearly === p.yearly && up < 0; };
const term = () => `<div class="term" role="group" aria-label="How to pay">${[[false, 'Monthly'], [true, 'Yearly']].map(([y, t]) => `<button data-term="${y ? 'year' : 'month'}" id="term-${y ? 'year' : 'month'}" aria-pressed="${yearly === y}" ${busy ? 'disabled' : ''}>${t}${y ? '<small>1 month free</small>' : ''}</button>`).join('')}</div>`;
const plans = skip => `${term()}<div class="size">${ORDER.filter(k => k !== skip).map(k => { const p = me.plans[k]; return `<button data-plan="${k}" id="plan-${k}" aria-pressed="${want === k}" ${busy ? 'disabled' : ''}><span><b>${p.name}</b><small>${reach(p)}<br>Unlimited posts</small></span><strong>${cost(k)}</strong></button>`; }).join('')}</div>`;
const picker = () => `<div class="first"><h1>${me.had ? 'Pick up where <em>you left off.</em>' : 'Last step. <em>Pick your plan.</em>'}</h1><p class="lead mut">${me.had ? 'Everything you set up is still here.' : 'Your accounts are connected and your workflow is ready.'} Once you pick, it turns on.</p><div style="margin-top:24px">${plans()}</div>${end('pay', want ? `Pay ${cost(want)} and start` : 'Pick a plan', want)}<p class="s mut mid">${yearly ? 'Renews yearly. Switch or cancel anytime.' : 'Renews monthly. Switch or cancel anytime. Have a code? Add it on the next page.'}</p></div>`;
const full = k => !!me.plan && me.accounts.filter(a => a.app === k && a.ok).length >= me.plan.per;
const pays = async (path, body) => { const d = await call(path, 'POST', body); if (d.url) { location.href = d.url; await new Promise(() => {}); } }; // stays busy while Stripe's page opens

// Setting up the first workflow: two questions.
const setting = () => !skipped && !me.flows.length && !me.jobs.length;
const fresh = () => ({ src: '', dests: [], old: false, perDay: 2, opts: {} });
const starts = () => [...me.starts].sort((a, b) => (b === from) - (a === from));
const tidyMake = () => { make ??= fresh(); if (!acc(make.src)) make.src = ''; make.dests = make.dests.filter(i => acc(i) && i !== make.src); };
// Some apps want a yes from the person on every post, until they let workflows post by themselves.
const alone = () => me.auto ?? [];
const itself = l => l.map(acc).filter(a => alone().includes(a.app)).map(a => `${a.name} on ${APPS[a.app]}`);
const asks = l => (itself(l).length ? `<p class="s mut seen">New posts will go to ${esc(and(itself(l)))} by themselves. Pause any time.</p>` : '') + need(l.filter(i => !alone().includes(acc(i).app)));
const need = l => { const a = ['tt', 'yt', 'li', 'pi'].filter(k => l.some(i => acc(i).app === k)).map(k => APPS[k]); return a.length ? `<p class="s mut seen">${and(a)} ${a.length > 1 ? 'need' : 'needs'} your OK on each post. We’ll get it ready, then you tap to post.</p>` : ''; };
const choose = () => `${(sheet === 'flow' ? pickMore : pick)('dst', make.dests, { skip: make.src })}${make.dests.length ? `<div class="opt"><div><b>Send my old posts too</b><div class="s mut">${make.old ? `A few a day. Skips what’s already there${make.dests.some(i => acc(i).app === 'li') ? ', except on LinkedIn' : ''}` : 'Off. Only new posts go out'}</div></div>${sw('old', make.old, 'Send my old posts too')}</div>${make.old ? `<div class="opt"><label for="pd"><b>How many a day</b></label><select id="pd">${[1, 2, 3, 4, 5].map(d => `<option ${d === make.perDay ? 'selected' : ''}>${d}</option>`).join('')}</select></div>` : ''}${boardless(make.dests).map(board).join('')}${seen(make.dests)}${asks(make.dests)}${acc(make.src)?.app === 'ig' ? '<p class="s mut" style="margin-top:6px">Instagram won’t share Reels that use its songs. Videos with your own sound are good to go.</p>' : ''}` : ''}${end('go', isTT(make.dests).length ? 'Next' : make.id ? 'Save' : 'Turn it on', make.dests.length && !boardless(make.dests).length)}`;
function setup() {
  tidyMake();
  return `<div class="first">${make.src
    ? `${nth(2)}${path()}<h1>Where should <em>it go?</em></h1><p class="mut lead">Tap every app you want your posts on.</p>${choose()}<button class="lk" id="to1">Pick a different first app</button><button class="lk" id="skip">Skip for now</button>`
    : `${nth(1)}<h1>Where do you <em>post first?</em></h1><p class="mut lead">Tap one. Keep posting there like you always do.</p>${pick('src', null, { keys: starts() })}${me.starts.length < 3 ? '<p class="s mut" style="margin-top:18px">More apps to start from are coming.</p>' : ''}${safe}<button class="lk" id="skip">Skip for now</button>`}</div>`;
}

// The walkthrough. It opens by itself once, right after someone is set up, and from "How it works" after that.
let tour = null, tourJs, toured = !TRY && mem.get('tour');
const guide = async () => { tourJs ??= await import('./tour.js').catch(() => null); if (!tourJs) return; tour = 0; toured = 1; if (!TRY) mem.set('tour', '1'); page = 'home'; sheet = ''; $('#toast').hidden = true; draw(); scrollTo(0, 0); };
const tourFor = () => { const f = me.flows.find(f => f.active) ?? me.flows[0], d = f ? [...new Set(goes(f).map(a => a.app))] : [], dests = d.length ? d : ['fb', 'yt', 'tt'], src = acc(f?.src)?.app ?? 'ig', tap = dests.filter(k => ['tt', 'yt', 'li', 'pi'].includes(k) && !alone().includes(k));
  return { ap, src, dests, names: APPS, from: APPS[src], to: d.length ? and(dests.map(k => APPS[k])) : 'every app you pick', taps: d.length ? and(tap.map(k => APPS[k])) : '' }; };
const nobodyYet = () => !me.late && !!me.flows.some(f => f.active) && !me.jobs.length; // set up, and nothing has been posted yet
const begin = () => { const t = tourFor(), f = me.flows.find(f => f.active), name = a => esc(a?.name ?? '');
  return `<h1>Go create. <em>We’re on it.</em></h1><p class="mut lead">You’re all set. Here’s where things stand.</p>
<ol class="steps"><li class="yes"><i></i><div><b>${t.from} is connected</b><span class="mut">${name(acc(f.src))}</span></div></li><li class="yes"><i></i><div><b>Your workflow is on</b><span class="mut">New posts go to ${esc(t.to)}${f.old ? ', and your old ones too' : ''}</span></div></li><li class="now2"><i>3</i><div><b>Post something on ${t.from}</b><span class="mut">Like you always do. It’ll show up here by itself.</span></div></li></ol>
<h2 class="sec">While you’re here</h2><div class="menu more2"><button class="line" data-flow="${f.id}"><span class="g"><b>Add more apps</b><span class="s mut">Send your posts to even more places</span></span><span class="chev" aria-hidden="true">›</span></button>${f.old ? '' : `<button class="line" data-flow="${f.id}"><span class="g"><b>Send your old posts too</b><span class="s mut">A few a day until they’re all up</span></span><span class="chev" aria-hidden="true">›</span></button>`}<button class="line" id="how"><span class="g"><b>How it works</b><span class="s mut">A quick look around</span></span><span class="chev" aria-hidden="true">›</span></button></div>`; };
const nth = n => `<p class="nth">${n} of ${me.pay && !me.plan ? 3 : 2}</p>`;

// Everything you add or change opens over the page you're on.
const SHEETS = {
  post: () => {
    const all = byHand(), pics = shots.length && shots[0].type.startsWith('image/'), kind = pics ? 'photos' : 'video', d = all.filter(a => !pics || a.app !== 'yt').map(a => a.id), to = add.to = add.to.filter(i => d.includes(i));
    if (!all.length) return ['New post', `<p class="mut">Connect an app to send to first.</p>${grid('add', null, { again: true })}${later()}`];
    const file = `<input type="file" id="vf" aria-label="${me.store ? 'Choose a video or photos' : 'Choose a video'}" accept="${me.store ? 'video/*,image/*' : 'video/*'}" ${me.store ? 'multiple' : ''} ${busy ? 'disabled' : ''}>`;
    if (!shots.length) return ['New post', `<div class="drop"><b>${me.store ? 'Choose a video or photos' : 'Choose a video'}</b><small>${me.store ? 'One video up to 95 MB, or up to 20 photos' : 'Up to 95 MB'}</small>${file}</div>`];
    return ['New post', `<div class="shot ${shots.length > 1 ? 'lots' : ''}"><div class="pics" id="media"></div><label class="swap">Change${file}</label><textarea id="cap" maxlength="5000" aria-label="Caption" placeholder="Write a caption" ${busy ? 'disabled' : ''}>${esc(add.caption)}</textarea></div>
<h3 class="field">Send it to</h3>${pick('to', to, { only: d, no: pics && all.some(a => a.app === 'yt') ? { yt: 'only takes videos' } : {} })}${boardless(to).map(board).join('')}${seen(to)}${isTT(to).length ? end('tonext', 'Next', !boardless(to).length) : end('post', 'Post it', to.length && !boardless(to).length)}`];
  },
  tikpost: () => { const kind = shots[0]?.type.startsWith('image/') ? 'photos' : 'video'; return ['Your TikTok settings', `<p class="mut">TikTok asks you to pick these yourself.</p>${tiktoks(add, add.to, kind)}${ttEnd(add.to, 'post', 'Post it', tiktoksOk(add, add.to, kind))}`, 'id="topost"']; },
  src: () => ['I post first on', `${pickMore('src', null, { keys: starts() })}${later()}`],
  flow: () => { tidyMake(); return [make.id ? 'Send my posts to' : 'Send it to', `${path()}${choose()}${make.id ? `<button class="lk bad" id="drop">${sure === 'drop' ? 'Tap again to delete' : 'Delete this workflow'}</button>` : ''}`]; },
  look: () => { const s = seeing; if (!s) return null;
    return ['Post to TikTok', s.media ? `<div class="shot ${s.media.length > 1 ? 'lots' : ''}"><div class="pics" id="media"></div><textarea id="words" maxlength="${s.kind === 'photos' ? 4000 : 2200}" aria-label="Caption" placeholder="Write a caption" ${busy ? 'disabled' : ''}>${esc(s.caption)}</textarea></div>${tiktoks(s, [s.account], s.kind)}${ttEnd([s.account], 'lookgo', 'Post it', tiktoksOk(s, [s.account], s.kind))}` : `<p class="mut">${esc(s.bad ?? 'Getting your post')}</p>${s.bad ? end('lookagain', 'Try again', true) : ''}`]; },
  tikflow: () => ['Your TikTok settings', `<p class="mut">TikTok asks you to pick these yourself. You can change them on any post.</p>${tiktoks(make, make.dests)}${ttEnd(make.dests, 'on', make.id ? 'Save' : 'Turn it on', make.src && make.dests.length && tiktoksOk(make, make.dests))}`, setting() ? '' : 'id="toflow"'],
  add: () => ['Add an account', `<p class="mut">You sign in on the app’s own page. We never see your password.</p>${grid('add', null, { again: true })}${sheet.includes(':') ? '' : later()}`, sheet.includes(':') ? 'id="less"' : ''],
  acc: () => { const a = acc(sheet.slice(4)); return a ? [APPS[a.app], `<p class="mut">${esc(a.name)}</p>${a.ok ? a.again ? '<p style="margin-top:8px">LinkedIn wants a fresh sign-in every two months. It’s that time.</p>' : '' : '<p class="bad" style="margin-top:8px">Needs connecting again.</p>'}${a.app === 'yt' ? vis(a) : a.app === 'pi' && a.ok ? board(a) : ''}${SHOWS.includes(a.app) && a.ok ? `<button class="btn wide" data-posts="${a.id}">See your posts</button>` : ''}${me.ready[a.app] ? `<a class="btn wide ${SHOWS.includes(a.app) && a.ok && !a.again ? 'alt' : ''}" href="/connect/${a.app}" ${a.again ? 'data-again' : ''}>${!a.again ? `Add another ${APPS[a.app]}` : 'Connect again'}</a>` : ''}<button class="btn alt wide" id="rm" style="margin-bottom:18px" ${busy ? 'disabled' : ''}>${sure === 'rm' ? 'Tap again to remove' : 'Remove this one'}</button>`] : null; },
  posts: () => { const i = sheet.slice(6), a = acc(i), t = theirs[i], l = t?.l?.filter(x => !gone.has(x.id)); if (!a) return null;
    return ['Your posts', `<p class="mut">${esc(a.name)}</p>${l?.length ? `<div class="mine">${l.map(tile).join('')}</div>` : `<p class="${t?.bad ? 'bad' : 'mut'}" style="margin:22px 0">${esc(t?.bad ?? (t?.l && !t.wait ? 'Nothing here yet.' : 'Getting your posts'))}</p>${t?.bad ? end('postsagain', 'Try again', true) : ''}`}`, `id="bk" data-acc="${a.id}"`]; },
  one: () => { const [, i, n] = sheet.split(':'), a = acc(i), x = theirs[i]?.l?.find(x => x.id === n); if (!x) return null;
    const show = (x.all?.length ? x.all : [{ pic: x.pic }]).map(m => m.video && web(m.url) ? `<video src="${web(m.url)}" ${web(m.pic) ? `poster="${web(m.pic)}"` : ''} controls playsinline preload="metadata"></video>` : web(m.url ?? m.pic) ? `<img src="${web(m.url ?? m.pic)}" alt="" referrerpolicy="no-referrer">` : '').join(''), off = busy ? 'disabled' : '';
    return ['Your post', `${show ? `<div class="seen1">${show}</div>` : ''}${words === null ? `<p class="cap">${esc(x.text) || '<span class="mut">No caption</span>'}</p><p class="s mut">${onDay(x.at)}</p>` : `<label class="field" for="reword">Caption</label><textarea id="reword" maxlength="5000" ${off}>${esc(words)}</textarea>`}
${words !== null ? `${end('resave', 'Save', words.trim())}` : `<div class="act2">${web(x.link) ? `<a class="btn" href="${web(x.link)}" target="_blank" rel="noopener">${a.app === 'fb' && !x.ours ? 'Edit' : 'See'} it on ${APPS[a.app]}</a>` : ''}${x.ours ? `<button class="btn alt" id="reopen" ${off}>Edit caption</button><button class="btn alt bad" id="unpost" ${off}>${sure === 'unpost' ? 'Tap again to delete' : busy ? 'One moment' : 'Delete'}</button>` : ''}</div>`}`, words !== null ? 'id="reback"' : `id="bk" data-posts="${a.id}"`]; },
  plan: () => { const p = me.plan; if (!p) return null; const free = p.id === 'free', now = p.next ? me.plans[p.next] : null;
    return ['Your plan', `<b>${p.name}</b>${free ? '' : `<div class="now"><strong>$${p.price}</strong><span class="mut">${per(p.yearly)}</span></div>`}<p class="mut">${reach(me.plans[free ? 'agency' : p.id])}. Unlimited posts. ${free ? 'You won’t be charged.' : me.late ? 'Your last payment didn’t go through.' : p.ends ? `Ends ${day(p.to)}.` : now ? `Changes to ${now.name}, ${cost(p.next, p.nextYearly)} ${per(p.nextYearly)}, on ${day(p.to)}.` : `Next payment ${day(p.to)}.`}</p>${end(me.late ? 'card' : p.ends ? 'keep' : 'swap', me.late ? 'Update my card' : p.ends ? 'Keep my plan' : 'Switch plan', true)}${free ? '' : `${me.late ? '' : '<button class="lk" id="card">Change card or see receipts</button>'}${p.ends ? '' : '<button class="lk" id="quit">Cancel plan</button>'}`}`, 'id="bk" data-back="you"']; },
  swap: () => { const p = me.plan; if (!p) return null; const same = want === p.id && yearly === p.yearly;
    return ['Switch plan', `<p class="mut" style="margin-bottom:16px">${p.id === 'free' ? 'You’ll pay on the next page.' : !p.yearly && yearly ? 'You pay for the year now, minus what’s left of this month.' : p.yearly && !yearly ? 'Moving up? What’s left of your year goes toward it. Anything else starts when your year ends.' : `Moving up? You pay the difference now. Moving down? Your price drops ${p.yearly ? 'when your year ends' : 'next month'}.`}</p>${plans(p.next || yearly !== p.yearly ? '' : p.id)}${end('swapgo', !want ? 'Pick a plan' : p.id === 'free' ? `Pay ${cost(want)} and start` : same ? `Stay on ${cost(want)}` : waits(p) ? `Switch to ${cost(want)} on ${day(p.to)}` : `Switch to ${cost(want)} now`, want && !(want === p.next && yearly === p.nextYearly))}`, 'id="bk" data-back="plan"']; },
  quit: () => me.plan ? ['Cancel your plan?', `<p class="mut">You’ve paid through ${day(me.plan.to)}, so everything keeps posting until then. After that, your posts stop going out. Your accounts and workflows stay saved in case you come back.</p>${end('shut2', 'Keep my plan', true)}<button class="lk bad" id="quitgo" ${busy ? 'disabled' : ''}>Cancel it</button>`, 'id="bk" data-back="plan"'] : null,
  more: () => { const k = sheet.slice(5), p = me.plan, to = me.plans[ORDER.find(x => me.plans[x].per > (p?.per ?? 0))]; if (!p || !to) return null;
    return [`Another ${APPS[k]}?`, `<div class="duo">${ap(k)}<b>+</b>${ap(k)}</div><p class="mut">Your plan has ${p.per === 1 ? 'one account' : p.per + ' accounts'} on each app. For $${p.yearly ? to.year : to.price} ${per(p.yearly)} you get ${to.per > 99 ? 'unlimited accounts' : `up to ${to.per} on each`}.</p>${end('swap', 'See plans', true)}<button class="lk" id="shut2">Not now</button>`]; },
  you: () => ['You', `<p class="mut">${esc(me.email)}</p>${meter()}<div class="menu">${me.pay && me.plan ? `<button class="line" id="plan"><b class="g">Your plan</b><span class="mut">${me.plan.id === 'free' ? 'Free' : `$${me.plan.price} ${per(me.plan.yearly)}`}</span><span class="chev" aria-hidden="true">›</span></button>` : ''}${me.flows.length ? '<button class="line" id="how"><b class="g">How it works</b></button>' : ''}<a class="line" href="mailto:hello@acrosspost.com"><b class="g">Get help</b></a><a class="line" href="${link('/terms')}"><b class="g">Terms</b></a><a class="line" href="${link('/privacy')}"><b class="g">Privacy</b></a><button class="line" id="out"><b class="g">Sign out</b></button><button class="line bad" id="wipe"><b>${sure === 'wipe' ? me.plan?.price && me.plan.id !== 'free' ? 'Tap again to delete everything and end your plan' : 'Tap again to delete everything' : 'Delete my account and data'}</b></button></div>`],
};
function open(name) { into = ''; if (!sheet) { sure = ''; $('#toast').hidden = true; } sheet = name; draw(); $('#sheet').scrollTop = 0; }
function shut() { if (busy) return; sheet = ''; seeing = null; sure = ''; if (me && !setting()) make = null; $('#dlg').close(); document.body.append($('#toast')); draw(); watch(); }
$('#dlg').addEventListener('close', () => { if (sheet && !busy && !$('#dlg').open) shut(); });
$('#dlg').addEventListener('cancel', e => { e.preventDefault(); shut(); });

const meter = () => { const line = me.jobs.filter(j => ['queued', 'getting', 'sending'].includes(j.state) && !cut(j)).length; return `<div class="used"><div class="bar-row s"><b>${many(me.used, 'post')} this month</b><span class="mut">${line ? many(line, 'post') + ' sending' : ''}</span></div></div>`; };
// What belongs to one workflow: posts from its account, on the apps it sends to.
let at = ''; const inside = (f, j) => j.src === f.src && f.dests.includes(j.account), needy = j => ['ready', 'check', 'file', 'failed'].includes(j.state), waitsIn = f => me.jobs.filter(j => inside(f, j) && needy(j)), goes = f => f.dests.map(acc).filter(Boolean);
let old = {}; const askOld = f => { if (TRY || old[f.id]?.at > Date.now() - 6e4) return; old[f.id] = { l: [], ...old[f.id], at: Date.now() }; call('flows/' + f.id).then(d => { old[f.id].l = d.jobs; if (page === 'flow' && at === f.id) draw(); }, () => {}); };
const groups = (f, all) => { const l = [...me.jobs, ...(all ? (old[f.id]?.l ?? []).filter(x => !me.jobs.some(j => j.id === x.id)) : [])].filter(j => inside(f, j) && !needy(j)); return [...new Set(l.map(j => j.video))].map(v => l.filter(j => j.video === v)); };
const trail = f => `${ap(acc(f.src)?.app ?? 'ig')}<span aria-hidden="true">→</span>${goes(f).map(a => ap(a.app)).join('')}`, named = f => `${acc(f.src)?.name ?? 'Instagram'} to ${and(goes(f).map(label))}`;
const lately = l => { const t = Math.max(0, ...l.flat().map(j => j.done ?? 0)); return l.flat().some(j => ['queued', 'getting', 'sending'].includes(j.state) && !cut(j)) ? 'Sending a new post' : t ? `Last post ${when(t).replace('Just', 'just')}` : 'Waiting for your next post'; };
const PAGES = {
  home() {
    if (!me.flows.length && !me.jobs.length) return `<h1>Let’s get you <em>set up</em></h1><p class="mut lead">Two quick questions, then we take it from there.</p><button class="btn go" style="margin-top:26px" id="resume">Start</button>`;
    if (needs()) return picker();
    if (nobodyYet()) return begin();
    const waits = me.jobs.filter(j => ['ready', 'check', 'file', 'failed'].includes(j.state)), rest = me.jobs.filter(j => !waits.includes(j)),
      need = waits.filter(j => same(j)[0] === j), on = me.flows.filter(f => f.active),
      off = [...new Set(me.accounts.filter(a => !a.ok && me.ready[a.app] && (on.some(f => f.src === a.id || f.dests.includes(a.id)) || me.jobs.some(j => j.account === a.id && cut(j)))).map(a => a.app))]; // signed out, and something needs it
    const n = need.length, posts = [...new Set(rest.map(j => j.video))].map(v => rest.filter(j => j.video === v));
    return `<h1>${on.length ? 'Go create. <em>We’re on it.</em>' : 'Nothing is <em>running yet</em>'}</h1><p class="mut lead">${n ? `${many(n, 'post')} ${n === 1 ? 'needs' : 'need'} you.` : off.length ? `${and(off.map(k => APPS[k]))} got disconnected. Reconnect ${off.length > 1 ? 'them' : 'it'} and we’ll take it from there.` : on.length ? 'Nothing needs you right now. New posts show up here by themselves.' : 'Turn on a workflow and we’ll pick up your new posts.'}</p>${off.filter(k => !me.jobs.some(j => j.app === k && cut(j))).map(k => `<p style="margin-top:14px"><a class="btn sm" href="/connect/${k}" data-again>Reconnect ${APPS[k]}</a></p>`).join('')}
${me.late ? `<div class="late"><p><b>Your last payment didn’t go through.</b><br>Update your card to keep posting.</p><button class="btn sm" id="card" ${busy ? 'disabled' : ''}>Update my card</button></div>` : ''}${on.length ? '' : '<a class="btn go" style="margin-top:22px" href="#workflows">Go to workflows</a>'}
${n ? `<h2 class="sec">Needs you</h2>${need.map(job).join('')}` : ''}
<h2 class="sec">Posts</h2>${posts.slice(0, 90).map(post).join('') || '<p class="mut">Your next post will show up here.</p>'}${meter()}`;
  },
  workflows() { // one card for each workflow, so they never blur together
    return `<h1>Your <em>workflows</em></h1><div class="wks"><button class="plus" id="mk">+ New workflow</button>${me.flows.map(f => {
      const s = acc(f.src), l = groups(f), need = waitsIn(f).length, seen = l.filter(g => web(g[0].thumb)).slice(0, 4);
      return `<div class="wk ${f.active ? '' : 'off'}"><a href="#flow-${f.id}" aria-label="Open ${esc(named(f))}"><span class="row">${trail(f)}</span><b class="nm">${esc(s?.name ?? 'Instagram')}</b><span class="mut">to ${esc(and([...new Set(goes(f).map(x => APPS[x.app]))]))}</span>
<span class="last">${seen.length ? `<span class="pics">${seen.map(g => `<img src="${web(g[0].thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">`).join('')}</span>` : ''}<span class="s ${need ? 'hot' : 'mut'}">${!f.active ? 'Paused' : need ? `${many(need, 'post')} ${need === 1 ? 'needs' : 'need'} you` : lately(l)}</span></span></a>${sw('w-' + f.id, f.active, named(f))}</div>`; }).join('')}</div>`;
  },
  flow() { // one workflow, with only its own posts
    const f = me.flows.find(f => f.id === at); if (!f) return PAGES.workflows();
    const s = acc(f.src), need = waitsIn(f).filter(j => same(j)[0] === j), l = (askOld(f), groups(f, true));
    return `<a class="lk back" href="#workflows">‹ All workflows</a><div class="wk-top"><div><span class="row big">${trail(f)}</span><h1>${esc(s?.name ?? 'Instagram')}</h1><p class="mut lead">${f.active ? `New posts go to ${esc(and(goes(f).map(label)))}.` : 'Paused. Nothing goes out until you turn it back on.'}</p></div>${sw('w-' + f.id, f.active, named(f))}</div>
<button class="btn alt sm" data-flow="${f.id}">Change this workflow</button>
${need.length ? `<h2 class="sec">Needs you</h2>${need.map(job).join('')}` : ''}
<h2 class="sec">Posts</h2>${l.map(post).join('') || '<p class="mut">Your next post will show up here.</p>'}`;
  },
  accounts() {
    return `<h1>Your <em>accounts</em></h1>${Object.keys(APPS).map(k => { // one card for each app, with all its accounts inside
      const l = me.accounts.filter(a => a.app === k), odd = a => !a.ok ? 'Needs connecting again' : a.again ? 'Sign in again soon' : k === 'pi' && !a.board ? 'Pick a board' : '', row = (a, solo) => `<button class="line" data-acc="${a.id}">${solo ? ap(k) : ''}<span class="g">${solo ? `<b>${APPS[k]}</b>` : `<b>${esc(a.name)}</b>`}${solo || odd(a) ? `<span class="s ${odd(a) ? 'bad' : 'mut'}">${odd(a) || esc(a.name)}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`;
      return !l.length ? '' : `<div class="box">${l.length === 1 ? row(l[0], true) : `<div class="line">${ap(k)}<span class="g"><b>${APPS[k]}</b><span class="s mut">${l.length} accounts</span></span></div><div class="in">${l.map(a => row(a)).join('')}</div>`}</div>`; }).join('')}<button class="plus" id="ac">+ Add an account</button>`;
  },
};
// TikTok's own choices. Its rules say nothing can be picked ahead of time, and this wording has to be used.
const SEE = { PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me' };
const opt = (o, i) => (o.opts ??= {})[i] ??= { privacy: '' };
const askTikTok = i => { tk[i] = { wait: 1 }; call(`accounts/${i}/tiktok`).then(d => tk[i] = d, e => tk[i] = { bad: e.again ? 'TikTok needs you to connect this account again. We’ll bring you right back here.' : e.message, again: e.again }).then(draw); };
const isTT = ids => ids.filter(i => acc(i)?.app === 'tt' && acc(i).ok);
const tooLong = (c, kind) => kind === 'video' && (sheet === 'look' ? seeing : shots[0])?.seconds > c.seconds, picks = () => sheet === 'look' ? seeing : make ?? add;
// The main button turns into the fix when TikTok can't be reached.
const ttEnd = (ids, ...a) => { const l = isTT(ids).map(i => tk[i]); return l.some(c => c?.again) ? '<div class="end"><a class="btn" href="/connect/tt" data-again>Connect TikTok again</a></div>' : l.some(c => c?.bad) ? end('tkagain', 'Try again', true) : end(...a); };
const tiktoksOk = (o, ids, kind) => isTT(ids).every(i => { const c = tk[i], x = opt(o, i); return c?.see?.includes(x.privacy) && !tooLong(c, kind) && (!x.promo || x.brand || x.branded) && !(x.promo && x.branded && x.privacy === 'SELF_ONLY'); });
// Says why something is gray, so it doesn't look missing. TikTok only leaves out "everyone" when the account is private.
const gray = (c, kind) => {
  const priv = !c.see.includes('PUBLIC_TO_EVERYONE'), both = kind === 'photos' ? [] : [!c.duet && 'Duet', !c.stitch && 'Stitch'].filter(Boolean), off = [!c.comment && 'Comment', ...(priv ? [] : both)].filter(Boolean), p = t => `<p class="s mut why">${t}</p>`;
  return (priv && both.length ? p(`${and(both)} ${both.length > 1 ? 'are' : 'is'} off because @${esc(c.user)} is private. Make it public on TikTok to use ${both.length > 1 ? 'them' : 'it'}.`) : '') + (off.length ? p(`${and(off)} ${off.length > 1 ? 'are' : 'is'} turned off in @${esc(c.user)}’s TikTok settings.`) : '');
};
function tiktoks(o, ids, kind) {
  return isTT(ids).map(i => {
    const c = tk[i] ?? (askTikTok(i), tk[i]), x = opt(o, i), own = x.privacy === 'SELF_ONLY', paid = x.promo && x.branded;
    if (!c.see) return `<div class="tk"><h3>${ap('tt', 'm')}${esc(acc(i).name)}</h3><p class="s ${c.bad ? 'bad' : 'mut'}">${esc(c.bad ?? 'Checking with TikTok')}</p></div>`;
    const box = (k, t, off, s) => `<button class="ck" id="${k}-${i}" role="checkbox" data-tk="${i}:${k}" aria-checked="${!!x[k] && !off}" ${off || busy ? 'disabled' : ''}><i></i><span>${t}${s ? `<small>${s}</small>` : ''}</span></button>`;
    return `<div class="tk"><h3>${ap('tt', 'm')}Posting to ${esc(c.name)} <span class="mut">@${esc(c.user)}</span></h3>
<label class="field" for="see-${i}">Who can see it on TikTok</label><select id="see-${i}" data-see="${i}" ${busy ? 'disabled' : ''}><option value="" ${c.see.includes(x.privacy) ? '' : 'selected'} disabled>Choose one</option>${c.see.map(k => `<option value="${k}" ${k === x.privacy ? 'selected' : ''} ${k === 'SELF_ONLY' && paid ? 'disabled' : ''}>${SEE[k] ?? k}</option>`).join('')}</select>${paid ? '<p class="s mut">Branded content visibility cannot be set to private.</p>' : ''}
<h4 class="field">Let people</h4><div class="cks">${box('comment', 'Comment', !c.comment)}${kind === 'photos' ? '' : box('duet', 'Duet', !c.duet) + box('stitch', 'Stitch', !c.stitch)}</div>${gray(c, kind)}
${kind === 'video' ? '' : box('music', kind === 'photos' ? 'Add a song' : 'Add a song to photo posts', false, kind === 'photos' ? 'TikTok picks the song.' : 'TikTok picks the song. Your videos keep their own sound.')}
${box('promo', 'This promotes a brand, product or service')}${x.promo ? `<div class="sub">${box('brand', 'Your brand', false, 'You’re promoting yourself or your own business')}${box('branded', 'Branded content', own, own ? 'Branded content visibility cannot be set to private.' : 'You’re promoting someone else’s business')}<p class="s mut">${x.brand || paid ? `Your photo/video will be labeled as '${paid ? 'Paid partnership' : 'Promotional content'}'` : 'You need to indicate if your content promotes yourself, a third party, or both.'}</p></div>` : ''}
${tooLong(c, kind) ? `<p class="bad s">This video is too long for your TikTok account. The most it takes is ${Math.floor(c.seconds / 60)} minutes.</p>` : ''}
<p class="s">By posting, you agree to TikTok's ${paid ? '<a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener">Branded Content Policy</a> and ' : ''}<a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.</p><p class="s mut">It can take a few minutes to show up on your profile.</p></div>`;
  }).join('');
}

// Signing in: Google, or a code sent to your email.
let way = '', mailTo = '';
const hello = () => {
  const off = busy ? 'disabled' : '', wrap = (h, p, x) => `<div class="enter"><h1>${h}</h1><p class="mut">${p}</p>${x}</div>`;
  if (way === 'mail') return wrap('What’s your <em>email?</em>', 'We’ll send you a code. No password needed.', `<form class="ways" id="fm"><input id="email" type="email" autocomplete="email" maxlength="254" placeholder="you@example.com" aria-label="Email" value="${esc(mailTo)}" required ${off}><button class="btn" ${off}>${busy ? 'Sending' : 'Send my code'}</button></form><button class="lk" id="toway">Back</button>`);
  if (way === 'code') return wrap('Check your <em>email</em>', TRY ? 'This is a sample, so any 6 numbers work.' : anyone ? `We sent a 6-digit code to ${esc(mailTo)}. Check spam too.` : `If ${esc(mailTo)} is invited, a 6-digit code is on its way. Check spam too.`, `<form class="ways" id="fc"><input id="code" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="24" placeholder="000000" aria-label="6-digit code" required ${off}><button class="btn" ${off}>${busy ? 'One moment' : 'Sign in'}</button></form><button class="lk" id="tomail">Use a different email</button>`);
  return wrap('Post once. <em>Acrosspost it everywhere.</em>', TRY ? 'This is how signing up will look. It won’t sign in to anything.' : anyone ? 'Sign in or make an account. It takes a minute.' : 'Acrosspost is invite-only for now. Sign in with the email we invited.', `<div class="ways"><a class="btn go" href="/connect/login">Continue with Google</a><button class="btn alt" id="tomail">Continue with email</button></div><p class="s mut legal">By continuing, you agree to our <a href="${link('/terms')}">Terms</a> and <a href="${link('/privacy')}">Privacy Policy</a>.</p>`);
};
async function tryIn(fn) { busy = 'in'; draw(); try { await fn(); busy = ''; } catch (e) { busy = ''; toast(e.message); } draw(); $('#code,#email')?.focus(); }
document.addEventListener('submit', e => { e.preventDefault(); if (busy) return;
  if (e.target.id === 'fm') { mailTo = $('#email').value.trim(); tryIn(async () => { await call('email', 'POST', { email: mailTo }); way = 'code'; }); }
  else if (e.target.id === 'fc') { const code = $('#code').value; tryIn(async () => { await call('code', 'POST', { code }); way = mailTo = ''; await load(); }); } });
document.addEventListener('input', e => { if (e.target.id === 'code' && !mailTo.startsWith('review@') && e.target.value.replace(/\D/g, '').length === 6) e.target.form.requestSubmit(); });

// Right after paying: a page for their plan. It stays until they tap Let's go.
let hail = '', yay; const cheer = async k => { yay ??= await import('./yay.js').catch(() => null); if (!yay) return toast('You’re in'); hail = k; page = 'home'; sheet = ''; $('#toast').hidden = true; draw(); scrollTo(0, 0); };
function draw() {
  const focus = document.activeElement?.id, first = me && setting(), dlg = $('#dlg');
  $('#tabs').hidden = $('#hd').hidden = !me || first || !!hail || tour !== null; $('#you').textContent = me ? me.email[0].toUpperCase() : '';
  for (const a of $('#tabs').children) a.hash === '#' + (page === 'flow' ? 'workflows' : page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (me && tour !== null && !hail) $('#view').innerHTML = tourJs.page(tour, tourFor());
  else if (me && hail) { if ($('.yay')?.dataset.k !== hail) $('#view').innerHTML = yay.page(hail, me.plans[hail].price, me.plan?.yearly && me.plans[hail].year, '<div class="end"><button class="btn" id="letsgo">Let’s go</button></div>'); }
  else $('#view').innerHTML = me === null ? '<p class="mut">Can’t reach Acrosspost. Trying again…</p>' : first ? setup() : me ? PAGES[page]()
    : hello();
  const s = me && sheet && SHEETS[sheet.split(':')[0]](); if (!s) sheet = '';
  if (s) {
    const old = $('#sheet').scrollTop; $('#sheet').innerHTML = `<div class="top"><h2 id="dt">${s[0]}</h2>${s[2] ? `<button class="x" ${s[2]} aria-label="Back" ${busy ? 'disabled' : ''}><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M16 10H4M9 5l-5 5 5 5" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg></button>` : ''}<button class="x" id="shut" aria-label="Close" ${busy ? 'disabled' : ''}>×</button></div>${s[1]}`;
    const shown = sheet === 'look' ? seeing.media ?? [] : media; $('#media')?.append(...shown); shown.forEach(m => m.play?.().catch(() => {})); // the same picture stays put while you tap around
    if (!dlg.open) { dlg.showModal(); dlg.append($('#toast')); } $('#sheet').scrollTop = old;
  } else if (dlg.open) { dlg.close(); document.body.append($('#toast')); }
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
async function doing(name, fn) { busy = name; draw(); try { await fn(); } catch (e) { toast(e.message); } busy = ''; await load(); }
const twice = (k, fn) => { if (sure === k) { sure = ''; return fn(); } sure = k; draw(); setTimeout(() => { if (sure === k) { sure = ''; draw(); } }, 4000); };
const said = r => toast(r.state === 'done' ? 'Posted' : r.note ?? 'On its way');

const turn = to => { at = to.startsWith('flow-') ? to.slice(5) : ''; page = at ? 'flow' : PAGES[to] && to !== 'flow' ? to : 'home'; if (busy) return; hail = ''; tour = null; make = null; sheet = ''; draw(); scrollTo(0, 0); }, top = () => { draw(); scrollTo(0, 0); };
// After an account is connected, pick up right where the person was.
function joined(b, i) {
  if (!b || !me) return; into = ''; if (b.make) { make = b.make; tidyMake(); }
  if (i && make && (b.at === 'src' || b.at === 'setup' && !make.src)) { if (me.starts.includes(acc(i).app)) make.src = i; } else if (i && make && !make.dests.includes(i) && i !== make.src) make.dests.push(i);
  if (b.at === 'look') { page = 'home'; void look(b.look.id, b.look); } else if (b.at === 'src' || b.at === 'flow') { page = 'workflows'; sheet = make?.src ? 'flow' : 'src'; } else if (b.at === 'tikflow') { page = 'workflows'; sheet = make && isTT(make.dests).length ? 'tikflow' : 'src'; make ??= fresh(); } else if (b.at === 'post' || b.at === 'tikpost') { page = 'home'; add ??= blankPost(); add.to = add.to.filter(x => acc(x)?.ok); if (i && b.at === 'tikpost' && !add.to.includes(i)) add.to.push(i); sheet = b.at === 'tikpost' && shots.length && isTT(add.to).length ? 'tikpost' : 'post'; } else if (b.at !== 'setup') page = !b.at && b.from === 'home' ? 'home' : 'accounts';
  if (i && b.at !== 'setup') toast(TRY ? 'Connected as a sample' : 'Connected');
}
// Shows a workflow's post before it goes to TikTok. `kept` is what they had typed before connecting again.
let seeing = null;
async function look(id, kept) {
  const j = me.jobs.find(x => x.id === id && x.state === 'ready'); if (!j) return;
  const s = seeing = { id, account: j.account, kind: j.kind, caption: '', opts: {} }; tk = {}; open('look');
  try {
    const d = await call(`jobs/${id}/look`), o = d.opts ?? {}; s.caption = kept?.caption ?? d.caption; s.opts = kept?.opts ?? { [j.account]: { ...o, privacy: o.privacy ?? '', promo: !!(o.promo || o.brand || o.branded) } };
    s.media = d.files.map(f => { const v = f.type === 'video', m = document.createElement(v ? 'video' : 'img'); if (v) Object.assign(m, { muted: true, loop: true, playsInline: true, controls: true, poster: web(j.thumb) ?? '', onloadedmetadata: () => { s.seconds = m.duration; if (seeing === s && !busy) draw(); } }); else m.alt = ''; m.src = f.url; return m; });
  } catch (e) { s.bad = e.message; if (seeing === s) await load(true); }
  if (seeing === s && sheet === 'look') draw();
}
const blankPost = () => ({ to: [], caption: '', opts: {} });
async function save() { // turns a workflow on, or keeps the changes to one
  const { id, ...f } = make, first = setting(); let ok;
  await doing('x', async () => { await call(id ? 'flows/' + id : 'flows', id ? 'PATCH' : 'POST', { ...f, auto: alone() }); ok = 1; sheet = ''; make = null; page = first ? 'home' : id && at ? 'flow' : 'workflows'; skipped = true; if (!TRY) mem.set('skip', '1'); });
  if (ok) { if (first) scrollTo(0, 0); if (first && !needs() && nobodyYet() && !toured) void guide(); else if (id || !needs()) toast(id ? 'Saved' : 'It’s on'); }
}
document.addEventListener('click', e => {
  if (e.target === $('#dlg')) return shut();
  const a = e.target.closest('a'), to = a?.getAttribute('href') ?? '';
  if (to[0] === '#') { e.preventDefault(); try { history.pushState(null, '', to); } catch {} return turn(to.slice(1)); }
  if (to.startsWith('/connect/') && me) {
    if (me.pay && full(to.slice(9)) && !('again' in a.dataset)) { e.preventDefault(); return open('more:' + to.slice(9)); }
    const b = { look: seeing && { id: seeing.id, caption: seeing.caption, opts: seeing.opts }, at: setting() ? 'setup' : sheet.startsWith('add:') ? sheet.slice(4) : sheet.split(':')[0], make: make && { ...make }, app: to.slice(9), from: page, had: me.accounts.filter(x => x.ok && !tk[x.id]?.again).map(x => x.id) };
    if (!TRY) { keepFor.set(b); if (!shots.length || !['post', 'tikpost'].includes(b.at)) return; e.preventDefault(); return void draft.set({ add, files: shots }).finally(() => { location.href = to; }); }
    e.preventDefault(); if (busy) return; a.classList.add('wait'); busy = 'join'; return void TRY('connect/' + b.app, 'POST').then(async i => { busy = ''; await load(); if (!['src', 'flow', 'post'].includes(b.at)) sheet = ''; joined(b, i); draw(); });
  }
  if (TRY && to.startsWith('/connect/')) { e.preventDefault(); return void TRY('connect/login', 'POST').then(() => load()); }
  if (TRY && a?.target) { e.preventDefault(); return toast('This one is a sample, so there’s nothing to open'); }
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, i = b.id, flip = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
  if (d.look) void look(d.look);
  else if (i === 'lookagain') void look(seeing.id);
  else if (i === 'lookgo') doing('look', async () => { const s = seeing, r = await call(`jobs/${s.id}/send`, 'POST', { caption: s.caption, opts: s.opts[s.account] }); sheet = ''; seeing = null; said(r); });
  else if (d.send) doing(d.send, async () => { let last; for (const x of same(me.jobs.find(x => x.id === d.send))) { const r = await call(`jobs/${x.id}/send`, 'POST'); if (!last || r.state !== 'done') last = r; } said(last); });
  else if (d.now) doing(d.now, async () => { let last; for (const x of me.jobs.filter(x => x.video === d.now && x.state === 'queued')) last = await call(`jobs/${x.id}/send`, 'POST'); if (last) said(last); });
  else if (d.skip) doing(d.skip, async () => { const j = me.jobs.find(x => x.id === d.skip); for (const x of same(j)) await call(`jobs/${x.id}/skip`, 'POST'); });
  else if (i.startsWith('w-')) doing('x', () => call('flows/' + i.slice(2), 'PATCH', { active: b.ariaChecked !== 'true' }));
  else if (i === 'shut') shut();
  else if (i === 'np' && needs()) { turn('home'); toast('Pick a plan first'); }
  else if (i === 'np') { add ??= blankPost(); open('post'); }
  else if (i === 'you') open('you');
  else if (d.back) open(d.back);
  else if (d.plan) { want = d.plan; draw(); }
  else if (d.term) { yearly = d.term === 'year'; if (sheet && want === me.plan?.id && yearly === me.plan.yearly && !me.plan.next) want = ''; draw(); }
  else if (i === 'pay') { const w = want; doing('pay', () => pays('plan', { to: w, year: yearly })).then(() => TRY && cheer(w)); } // really, Stripe's page opens here
  else if (i === 'plan' || i === 'swap' || i === 'quit') { want = ''; yearly = !!me.plan?.yearly; open(i); }
  else if (i === 'shut2') shut();
  else if (i === 'swapgo') { const w = want, p = me.plan, had = p.id, same = w === had && yearly === p.yearly, wait = waits(p); doing('pay', async () => { await pays('plan', { to: w, year: yearly }); want = ''; if (ORDER.indexOf(w) > ORDER.indexOf(had)) return cheer(w); sheet = 'plan'; toast(same ? 'You’re staying on this plan' : !wait ? 'You’re on the yearly plan' : p.yearly ? `You’ll switch on ${day(p.to)}` : 'Your price drops next month'); }); }
  else if (i === 'letsgo') { turn('home'); if (nobodyYet() && !toured) void guide(); }
  else if (i === 'how') void guide();
  else if (i === 'tnext') { if (++tour >= tourJs.STEPS) turn('home'); else top(); }
  else if (i === 'tskip') turn('home');
  else if (i === 'keep' || i === 'quitgo') doing('pay', async () => { await call(i === 'keep' ? 'plan/keep' : 'plan/stop', 'POST'); sheet = 'plan'; toast(i === 'keep' ? 'You’re keeping your plan' : 'Canceled. You won’t be charged again'); });
  else if (i === 'card') doing('pay', () => pays('plan/card'));
  else if (i === 'mk') { make = fresh(); open('src'); }
  else if (d.into) { into = d.into; if (sheet) { draw(); $('#sheet').scrollTop = 0; } else top(); }
  else if (i === 'up') { into = ''; sheet ? draw() : top(); }
  else if (i === 'more') open('add:' + sheet);
  else if (i === 'less') open(sheet.slice(4));
  else if (i === 'ac') open('add');
  else if (d.acc) open('acc:' + d.acc);
  else if (d.posts) { if (!sheet.startsWith('one:')) getPosts(d.posts); open('posts:' + d.posts); }
  else if (i === 'postsagain') { getPosts(sheet.slice(6)); draw(); }
  else if (d.post) { words = null; open(`one:${sheet.slice(6)}:${d.post}`); }
  else if (i === 'reopen') { const [, a, n] = sheet.split(':'); words = theirs[a].l.find(x => x.id === n).text; draw(); $('#reword').focus(); }
  else if (i === 'reback') { words = null; draw(); }
  // These show right away while Facebook catches up, and go back if it says no.
  else if (i === 'resave') { const at = sheet, [, a, n] = at.split(':'), x = theirs[a].l.find(x => x.id === n), had = x.text, now = words; x.text = now; words = null; draw();
    void call(`accounts/${a}/posts/${n}`, 'PATCH', { text: now }).then(() => toast('Saved on Facebook'), e => { x.text = had; if (sheet === at && words === null) words = now; draw(); toast(e.message); }); }
  else if (i === 'unpost') { const [, a, n] = sheet.split(':'); twice('unpost', () => { gone.add(n); open('posts:' + a);
    void call(`accounts/${a}/posts/${n}`, 'DELETE').then(() => { toast('Deleted from Facebook'); return load(); }, e => { gone.delete(n); draw(); toast(e.message); }); }); }
  else if (d.flow) { const f = me.flows.find(x => x.id === d.flow), o = {}; for (const [k, v] of Object.entries(f.opts ?? {})) if (v) o[k] = { ...v, promo: !!(v.promo || v.brand || v.branded) }; make = { id: f.id, src: f.src, dests: [...f.dests], old: f.old, perDay: f.perDay, opts: o }; open('flow'); }
  else if (d.src) { into = ''; make.src = d.src; make.dests = make.dests.filter(x => x !== d.src); sheet ? open('flow') : top(); }
  else if (d.dst) { make.dests = flip(make.dests, d.dst); draw(); }
  else if (d.to) { add.to = flip(add.to, d.to); draw(); }
  else if (i === 'old') { make.old = !make.old; draw(); }
  else if (i === 'tomail' || i === 'toway') { way = i === 'tomail' ? 'mail' : ''; $('#toast').hidden = true; top(); $('#email')?.focus(); }
  else if (i === 'to1') { make = fresh(); top(); }
  else if (i === 'go') { if (isTT(make.dests).length) open('tikflow'); else save(); }
  else if (i === 'on') save();
  else if (i === 'toflow') open('flow');
  else if (i === 'tonext') { tk = {}; open('tikpost'); }
  else if (d.pins) { getPins(d.pins); draw(); }
  else if (i === 'topost') open('post');
  else if (i === 'tkagain') { tk = {}; draw(); }
  else if (i === 'post') send();
  else if (d.tk) { const [x, k] = d.tk.split(':'), o = opt(picks(), x); o[k] = !o[k]; draw(); }
  else if (i === 'drop') twice('drop', () => { const f = make.id; doing('x', async () => { await call('flows/' + f, 'DELETE'); sheet = ''; make = null; toast('Deleted'); }); });
  else if (i === 'rm') { const x = sheet.slice(4); twice('rm', () => doing('x', async () => { await call('accounts/' + x, 'DELETE'); sheet = ''; toast('Removed'); })); }
  else if (i === 'skip') { skipped = true; if (!TRY) mem.set('skip', '1'); turn('home'); }
  else if (i === 'resume') { skipped = false; mem.set('skip'); make = null; top(); }
  else if (i === 'out') call('out', 'POST').then(() => { sheet = ''; return load(); }, x => toast(x.message));
  else if (i === 'wipe') twice('wipe', () => call('me', 'DELETE').then(() => { skipped = false; sheet = ''; make = null; mem.set('skip'); return load(); }, x => toast(x.message)));
});
// Photos are saved as JPEG, no bigger than TikTok takes.
async function jpeg(f) {
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('That photo can’t be opened. Try a JPEG or PNG.'); });
  const k = Math.min(1, 1080 / Math.min(b.width, b.height), 1920 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
async function picked(files, ready) {
  if (!files.length) return; // keep what was there when the picker is closed
  const pics = files.filter(f => f.type.startsWith('image/')), vids = files.filter(f => !f.type.startsWith('image/'));
  if (pics.length && vids.length || vids.length > 1) return toast('Pick one video, or only photos.');
  if (pics.length > 20) return toast('Pick up to 20 photos.');
  if (vids[0]?.size > 95e6) return toast('Videos can be up to 95 MB for now.');
  try { const next = pics.length && !ready ? await Promise.all(pics.map(jpeg)) : files; shots.forEach(f => URL.revokeObjectURL(f.url)); shots = next; } catch (e) { return toast(e.message); }
  for (const f of shots) f.url = URL.createObjectURL(f);
  if (vids.length) await new Promise(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => { shots[0].seconds = v.duration; r(); }; v.onerror = r; setTimeout(r, 4000); v.src = shots[0].url; });
  media = shots.map(f => { const m = document.createElement(pics.length ? 'img' : 'video'); if (!pics.length) Object.assign(m, { muted: true, loop: true, playsInline: true, controls: true }); else m.alt = ''; m.src = f.url; return m; });
  draw();
}
async function send() {
  const pics = shots[0].type.startsWith('image/');
  await doing('add', async () => {
    const to = add.to.filter(i => acc(i) && (!pics || acc(i).app !== 'yt')), v = await call('videos', 'POST', { ...add, to, kind: pics ? 'photos' : 'video' }), out = [];
    try {
      if (pics) for (const [n, f] of shots.entries()) await call(`videos/${v.video}/file${n < shots.length - 1 ? '?more' : ''}`, 'PUT', f, 'image/jpeg');
      else { const f = shots[0], type = f.type.startsWith('video/') ? f.type : 'video/mp4'; if (me.store) await call(`videos/${v.video}/file`, 'PUT', f, type); else for (const j of v.jobs) out.push(await call(`jobs/${j}/file`, 'PUT', f, type)); }
    } catch (e) { if (pics) for (const j of v.jobs) await call(`jobs/${j}/skip`, 'POST').catch(() => {}); throw e; }
    shots.forEach(f => URL.revokeObjectURL(f.url)); shots = []; media = []; add = null; sheet = ''; const bad = out.filter(r => r.state !== 'done').length; toast(bad ? 'Some posts need you' : me.store ? 'On its way' : 'Posted'); page = 'home'; try { history.pushState(null, '', '#home'); } catch {} scrollTo(0, 0);
  });
}
// Instagram's preview pictures run out after a while. Show a plain tile instead of a broken one.
document.addEventListener('error', e => { if (e.target.matches?.('img.pic')) { const t = document.createElement('span'); t.className = 'pic'; e.target.replaceWith(t); } }, true);
async function sendFile(job, f) { // sends one picked file to every app waiting for that video
  if (f.size > 95e6) return toast('Videos can be up to 95 MB for now.');
  await doing(job.id, async () => { let last; const type = f.type.startsWith('video/') ? f.type : 'video/mp4';
    if (me.store) { await call(`videos/${job.video}/file`, 'PUT', f, type); return toast('On its way'); }
    for (const j of same(job).filter(x => !stored(x.app))) { const r = await call(`jobs/${j.id}/file`, 'PUT', f, type); if (!last || r.state !== 'done') last = r; }
    said(last); });
}
document.addEventListener('input', e => { if (e.target.id === 'cap') add.caption = e.target.value; else if (e.target.id === 'words') seeing.caption = e.target.value; else if (e.target.id === 'reword') { words = e.target.value; $('#resave').disabled = !words.trim(); } });
document.addEventListener('change', e => { const t = e.target, f = t.files?.[0];
  if (t.id === 'vf') void picked([...t.files]); else if (t.dataset.see) { opt(picks(), t.dataset.see).privacy = t.value; draw(); }
  else if (t.dataset.board && t.value) { const x = t.dataset.board, v = t.value; doing('x', async () => { await call('accounts/' + x, 'PATCH', { board: v }); toast('Saved'); }); }
  else if (t.id === 'vis') { const x = sheet.slice(4), v = t.value; doing('x', async () => { await call('accounts/' + x, 'PATCH', { vis: v }); toast('Saved'); }); } else if (t.id === 'pd') make.perDay = +t.value;
  else if (t.dataset.file && f) sendFile(me.jobs.find(j => j.id === t.dataset.file), f); });
const note = () => { const m = /^#note=(.*)/.exec(location.hash); if (m) { toast(decodeURIComponent(m[1])); history.replaceState(null, '', '/app'); } };
addEventListener('pageshow', e => { if (e.persisted && busy === 'pay') { busy = ''; load(); } }); // came back from Stripe with the back button
addEventListener('hashchange', () => { note(); turn(location.hash.slice(1)); });
addEventListener('popstate', () => turn(location.hash.slice(1)));
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !busy && !make && !sheet) load().then(fresher); });
// New posts show up by themselves while Home is open.
const quiet = () => !TRY && !!me && !document.hidden && live() && !busy && !sheet && !sure && me.flows.some(f => f.active);
async function fresher() { if (quiet() && navigator.onLine) await call('check', 'POST').then(() => quiet() && load(true)).catch(() => {}); }
setInterval(fresher, 15e3);
// A page left open picks up our latest fixes by itself, but never in the middle of something.
let built; async function newest() {
  if (TRY || document.hidden) return;
  const t = await fetch('/app.js', { method: 'HEAD', cache: 'no-store' }).then(r => r.ok ? r.headers.get('etag')?.replace('W/', '') : null, () => null); if (!t) return;
  if (t !== (built ??= t) && !busy && !sheet && !make && !sure && !hail && tour === null && !shots.length && !(me === false && (way || mailTo))) location.reload();
}
void newest(); setInterval(newest, 3e5); document.addEventListener('visibilitychange', newest);
note(); { const h = location.hash.slice(1); if (h.startsWith('flow-')) { at = h.slice(5); page = 'flow'; } else if (PAGES[h] && h !== 'flow') page = h; }
const was = TRY ? null : keepFor.get(), back = !TRY && location.hash === '#paid'; await load();
if (back && me) { // Stripe can take a few seconds to tell us
  try { history.replaceState(null, '', '#home'); } catch {} busy = 'pay'; draw();
  for (let n = 0; n < 8 && (!me.plan || me.plan.id === 'free'); n++) { await new Promise(r => setTimeout(r, 2500)); await load(true); }
  busy = ''; if (me.plan && me.plan.id !== 'free') await cheer(me.plan.id); else { draw(); toast('Your payment is still going through. Check back in a minute.'); }
}
const had = TRY ? null : await draft.take(); if (was && me && had?.files?.length) { add = had.add; await picked(had.files, true); }
if (location.hash === '#plan' && me?.plan) { try { history.replaceState(null, '', '#home'); } catch {} open('plan'); } // from the renewal email
if (was && me) { joined(was, me.accounts.find(a => a.app === was.app && a.ok && !was.had.includes(a.id))?.id); try { history.replaceState(null, '', '#' + page); } catch {} draw(); }
void fresher();
