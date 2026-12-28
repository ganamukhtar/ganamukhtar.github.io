// On the sample page (try.html) this same code runs with made-up posts, and nothing is sent anywhere.
const TRY = window.TRY, $ = q => document.querySelector(q), APPS = { tt: 'TikTok', ig: 'Instagram', yt: 'YouTube', fb: 'Facebook' };
const NEXT = { th: 'Threads', x: 'X', pi: 'Pinterest', li: 'LinkedIn', gd: 'Google Drive', sn: 'Snapchat', bs: 'Bluesky', db: 'Dropbox' };
if (TRY) for (const k in NEXT) { APPS[k] = NEXT[k]; delete NEXT[k]; }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), web = u => /^https:\/\//.test(u ?? '') || TRY && u ? esc(u) : '', link = p => TRY ? p.slice(1) + '.html' : p;
const ap = (k, m = '') => `<span class="ap ${m}"><svg aria-hidden="true"><use href="#i-${k}"/></svg></span>`;
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), many = (n, w) => `${n.toLocaleString()} ${w}${n === 1 ? '' : 's'}`;
let me = null, busy = '', make = null, add = null, sure = '', shots = [], tk = {}, page = 'home', step = 0, fin = false; const from = /^#from-(\w+)/.exec(location.hash)?.[1];
const mem = { get: k => { try { return localStorage.getItem(k); } catch {} }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} } };
let skipped = !TRY && mem.get('skip');

let tm; const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(tm); tm = setTimeout(() => e.hidden = true, 4500); };
async function call(path, method = 'GET', body, type) {
  if (TRY) return TRY(path, method, body);
  const file = body instanceof Blob;
  const r = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': file ? type : 'application/json' } : {}, body: file ? body : body && JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => ({})) ?? {};
  if (!r?.ok) throw Object.assign(new Error(d.error ?? 'Can’t reach Acrosspost right now.'), { code: r?.status });
  return d;
}
async function load(quiet) {
  const was = quiet && JSON.stringify(me);
  try { me = await call('me'); } catch (e) { if (e.code !== 401 && !quiet) toast(e.message); me = e.code === 401 ? false : me; }
  if (!quiet || JSON.stringify(me) !== was) draw();
  watch();
}
// While posts are on their way, keep them moving and show how they're doing.
let soon, quick = 0; function watch() {
  clearTimeout(soon); if (TRY || !me) return;
  const next = !TRY && me.jobs.some(leaving); if (!next) quick = 0; if (!next && !me.jobs.some(j => ['getting', 'sending'].includes(j.state))) return;
  soon = setTimeout(async () => { if (document.hidden || page !== 'home' || busy || sure) return watch(); await call('go', 'POST').catch(() => {}); if (page === 'home' && !busy && !sure) await load(true); else watch(); }, next && quick++ < 3 ? 500 : 3000);
}
const acc = i => me.accounts.find(a => a.id === i), src = () => me.accounts.filter(a => me.starts.includes(a.app) && a.ok), dst = () => me.accounts.filter(a => a.ok), stored = a => a === 'ig' || a === 'tt', byHand = () => dst().filter(a => me.store || !stored(a.app));
// The app's name is enough until someone has two accounts on it.
const label = a => me.accounts.filter(x => x.app === a.app).length > 1 ? `${APPS[a.app]} (${a.name})` : APPS[a.app];
const when = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? many(Math.round(m / 60), 'hour') + ' ago' : new Date(t).toLocaleDateString([], { month: 'short', day: 'numeric' }); };
const sw = (id, on, l) => `<button class="sw" id="${id}" role="switch" aria-checked="${on}" aria-label="${esc(l)}"></button>`;

const same = j => me.jobs.filter(x => x.state === 'file' && x.video === j.video);
const STATE = { queued: 'In line', sending: 'Sending now', getting: 'Getting ready', done: 'Posted', skipped: 'Skipped' };
const pic = j => web(j.thumb) ? `<img class="pic" src="${web(j.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : '<span class="pic"></span>', title = j => esc(j.caption.split('\n').find(x => x.trim()) ?? 'No caption');
function job(j) {
  const app = j.app, off = busy === j.id ? 'disabled' : '', b = (d, t, alt) => `<button class="btn sm ${alt ? 'alt' : ''}" data-${d}="${j.id}" ${off}>${t}</button>`;
  const act = j.state === 'check' ? b('send', 'Send it') + b('skip', 'Skip', 1) : j.state === 'failed' ? b('send', 'Try again') + b('skip', 'Skip', 1)
    : j.state === 'file' ? (j.kind === 'photos' || (same(j).every(x => stored(x.app)) && !me.store) ? '' : `<label class="btn sm" ${off}>${off ? 'Sending' : 'Add video'}<input type="file" accept="video/*" data-file="${j.id}" hidden ${off}></label>`) + b('skip', 'Skip', 1)
    : j.state === 'done' && web(j.link) ? `<a class="btn sm alt" href="${web(j.link)}" target="_blank" rel="noopener">See it</a>` : j.state === 'queued' ? b('send', off ? 'Sending' : 'Send now', 1) : '';
  const line = j.note && j.state !== 'done' ? j.note : j.state === 'done' ? 'Posted ' + when(j.done).replace('Just', 'just') : STATE[j.state];
  return `<div class="job">${pic(j)}<div><h3>${title(j)}</h3><div class="to">${(j.state === 'file' ? same(j) : [j]).map(x => ap(x.app)).join('')}<span class="s mut">${esc(line)}</span></div></div><div class="act">${act}</div></div>`;
}

const leaving = j => j.state === 'queued' && stored(j.app) && j.due <= Date.now() && !!acc(j.account)?.ok; // goes by itself in a moment
function post(all) { // one row for each post, with every app it went to
  const j = all[0], due = all.filter(x => x.state === 'queued' && !leaving(x)), done = all.filter(x => x.state === 'done'), off = busy === j.video ? 'disabled' : '';
  const line = done.length ? 'Posted ' + when(Math.max(...done.map(x => x.done))).replace('Just', 'just') : '';
  return `<div class="job">${pic(j)}<div><h3>${title(j)}</h3>${line ? `<span class="s mut">${esc(line)}</span>` : ''}<div class="went">${all.map(x => { const t = `${ap(x.app)}<span>${x.state === 'done' ? web(x.link) ? 'See it' : 'Posted' : STATE[x.state]}</span>`; return x.state === 'done' && web(x.link) ? `<a href="${web(x.link)}" target="_blank" rel="noopener" aria-label="See it on ${APPS[x.app]}">${t}</a>` : `<span title="${esc(x.note ?? '')}">${t}</span>`; }).join('')}</div></div>${due.length ? `<div class="act"><button class="btn sm alt" data-now="${j.video}" ${off}>${off ? 'Sending' : 'Send now'}</button></div>` : ''}</div>`;
}

// The first few minutes: one question on each screen.
const ICON = { 1: '<path d="M9.500 14.500l5-5M8 11l-2.500 2.500a3.900 3.900 0 0 0 5.500 5.500L13.500 16.500M10.500 7.500L13 5a3.900 3.900 0 0 1 5.500 5.500L16 13"/>', 2: '<circle cx="5.500" cy="12" r="2.500"/><circle cx="18.500" cy="6" r="2.500"/><circle cx="18.500" cy="18" r="2.500"/><path d="M8 12h3c3 0 2-6 5-6M11 12c3 0 2 6 5 6"/>', 3: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300M19.500 3.500v4h-4M12 8v4l2.500 2"/>', 4: '<path d="M5 12.500l4.500 4.500L19 7.500"/>' };
const NOTE = { ig: 'Business or creator account, in a Meta business portfolio', yt: 'Takes videos only', fb: 'Posts to a Page you run', tt: 'You choose who can see each post' };
const setting = () => fin || !skipped && !me.flows.length && !me.jobs.length;
const fresh = () => ({ src: src()[0]?.id, dests: [], old: false, perDay: 2, vis: 'public', opts: {} });
function setup() {
  if (!make) { make = fresh(); make.dests = dst().filter(a => a.id !== make.src).map(a => a.id); }
  if (!acc(make.src)) make.src = src()[0]?.id;
  make.dests = make.dests.filter(i => acc(i) && i !== make.src);
  const s = acc(make.src), n = fin ? 4 : !s ? 1 : step || 2, to = make.dests.map(acc), slot = '<i class="slot"></i>', tile = (attr, app, name, sub, tag = 'button') => `<${tag} class="tile" ${attr}>${ap(app)}<span><b>${esc(name)}</b><small>${esc(sub)}</small></span></${tag}>`;
  const join = k => me.ready[k] ? tile(`href="/connect/${k}"`, k, APPS[k], TRY ? 'Tap to connect' : NOTE[k], 'a') : tile('disabled', k, APPS[k], 'Coming soon');
  const names = and(to.map(label)), first = s ? label(s) : '', next = (id, t, ok = true) => `<button class="btn go" id="${id}" ${ok ? '' : 'disabled'}>${t}</button>`;
  const show = `<div class="route"><span class="n"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg></span><div aria-hidden="true">${s ? ap(s.app) : slot}<b>→</b>${to.length ? to.slice(0, 4).map(a => ap(a.app)).join('') + (to.length > 4 ? `<em>+${to.length - 4}</em>` : '') : slot + slot + slot}</div></div>`;
  const body = {
    1: () => `<h1>Where do you <em>post first?</em></h1><p class="mut lead">Keep posting there like you do now. We’ll take it from there.</p><div class="tiles ${TRY ? 'many' : ''}">${[...me.starts].sort((a, b) => (b === from) - (a === from)).map(k => { const a = src().find(x => x.app === k); return a ? tile(`data-start="${a.id}"`, k, APPS[k], a.name) : join(k); }).join('')}</div>${TRY ? '' : '<p class="s mut">More apps to start from are coming.</p>'}`,
    2: () => `<h1>Where should <em>it go?</em></h1><p class="mut lead">Pick every app you want to grow on. You can add more later.</p><div class="tiles ${TRY ? 'many' : ''}">${Object.keys(APPS).flatMap(k => { const mine = dst().filter(a => a.app === k && a.id !== make.src); return mine.length ? mine.map(a => tile(`id="d-${a.id}" data-dst="${a.id}" aria-pressed="${make.dests.includes(a.id)}"`, k, APPS[k], a.name)) : k === s.app ? [] : [join(k)]; }).join('')}</div><div class="nav">${next('to3', 'Next', to.length > 0)}<button class="lk" id="to1">Back</button></div>`,
    3: () => `<h1>Send your <em>old posts too?</em></h1><p class="mut lead">We can fill your other apps with what you already have, a few every day.</p><div class="tiles two2">${[[false, 'Only new posts', 'Starting now'], [true, 'Old ones too', 'Skips anything already there']].map(([v, t, d]) => `<button class="tile" data-old="${v ? 1 : 0}" id="o-${+v}" aria-pressed="${make.old === v}"><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>${details()}<div class="nav"><button class="btn go" id="on" ${ready() ? '' : 'disabled'}>Turn it on</button><button class="lk" id="to2">Back</button></div>`,
    4: () => `<h1>You’re <em>all set</em></h1><p class="mut lead">Now go create. Post on ${esc(first)} like you always do, and we’ll send it to ${esc(names)}.</p><div class="nav">${next('done', 'See my posts')}</div>`,
  }[n]();
  return `<div class="setup">${show}${fin ? '' : `<p class="s mut at">Step ${n} of 3</p>`}${body}${fin ? '' : `<p class="s mut safe">You sign in on each app’s own page, so we never see your password. <button class="lk" id="skip">Skip for now</button></p>`}</div>`;
}

const PAGES = {
  home() {
    if (!me.flows.length && !me.jobs.length) return `<h1>Let’s get you <em>set up</em></h1><p class="mut lead">Three quick questions, then your posts send themselves.</p><button class="btn go" style="margin-top:26px" id="resume">Start</button>`;
    const waits = me.jobs.filter(j => ['check', 'file', 'failed'].includes(j.state)), rest = me.jobs.filter(j => !waits.includes(j)),
      need = waits.filter((j, n) => j.state !== 'file' || waits.findIndex(x => x.state === 'file' && x.video === j.video) === n), on = me.flows.filter(f => f.active);
    const n = need.length, posts = [...new Set(rest.map(j => j.video))].map(v => rest.filter(j => j.video === v)), line = rest.filter(j => ['queued', 'getting', 'sending'].includes(j.state)).length;
    return `<h1>${on.length ? 'Go create. <em>We’re on it.</em>' : 'Nothing is <em>running yet</em>'}</h1><p class="mut lead">${n ? `${many(n, 'post')} ${n === 1 ? 'needs' : 'need'} you.` : on.length ? 'Nothing needs you right now. New posts are picked up every 5 minutes.' : 'Turn on a workflow and new posts will send themselves.'}</p>
${on.length ? '' : '<a class="btn go" style="margin-top:22px" href="#workflows">Go to workflows</a>'}
${n ? `<h2 class="sec">Needs you</h2>${need.map(job).join('')}` : ''}
<div class="panel" style="margin-top:26px"><div class="bar-row"><b>${me.used.toLocaleString()} of ${me.limit.toLocaleString()} posts this month</b><span class="mut">${line ? many(line, 'post') + ' in line' : ''}</span></div><div class="meter"><i style="width:${Math.min(100, me.used / me.limit * 100)}%"></i></div></div>
<h2 class="sec">Posts</h2>${posts.map(post).join('') || '<p class="mut">Your next post will show up here.</p>'}`;
  },
  new() {
    const all = byHand(), pics = shots.length && shots[0].type.startsWith('image/'), d = all.filter(a => !pics || a.app !== 'yt'); add ??= { to: [], vis: 'public', caption: '', opts: {} };
    if (!all.length) return `<h1>Add a <em>post</em></h1><p class="mut lead">Connect an app to send to first.</p><a class="btn go" style="margin-top:26px" href="#accounts">Connect your apps</a>`;
    const to = d.filter(a => add.to.includes(a.id)).map(a => a.id), off = busy ? 'disabled' : '';
    return `<h1>Add a <em>post</em></h1><p class="mut lead">Pick it once and it goes everywhere you choose.</p>
<div class="drop"><b>${shots.length ? pics ? many(shots.length, 'photo') + ' picked' : 'Video picked' : me.store ? 'Choose a video or photos' : 'Choose a video'}</b><small>${shots.length ? 'Tap to change' : me.store ? 'One video up to 95 MB, or up to 20 photos' : 'Up to 95 MB'}</small><input type="file" id="vf" aria-label="${me.store ? 'Choose a video or photos' : 'Choose a video'}" accept="${me.store ? 'video/*,image/*' : 'video/*'}" ${me.store ? 'multiple' : ''} ${off}></div>
${shots.length ? `<div class="look">${shots.map(f => pics ? `<img src="${f.url}" alt="">` : `<video src="${f.url}" controls playsinline muted></video>`).join('')}</div>` : ''}<label class="field" for="cap">Caption</label><textarea id="cap" maxlength="5000" ${off}>${esc(add.caption)}</textarea>
<h3 class="field">Send it to</h3><div class="pick">${d.map(a => `<button data-to="${a.id}" id="to-${a.id}" aria-pressed="${add.to.includes(a.id)}" ${off}>${ap(a.app, 'm')}${esc(label(a))}</button>`).join('')}</div>${pics ? '<p class="s mut">YouTube only takes videos.</p>' : ''}${to.some(i => acc(i).app === 'yt') ? vis('avis', add.vis) : ''}${tiktoks(add, to, pics ? 'photos' : 'video')}
<button class="btn" id="post" style="margin-top:24px" ${busy || !shots.length || !to.length || !tiktoksOk(add, to, pics ? 'photos' : 'video') ? 'disabled' : ''}>${busy ? 'Sending. Keep this page open' : 'Post it'}</button>`;
  },
  workflows() {
    if (make) return maker();
    return `<div class="row wrap"><h1 class="g" style="flex-basis:260px">Your <em>workflows</em></h1><button class="btn sm" id="mk">New workflow</button></div><div style="margin-top:26px">${me.flows.map(f => {
      const s = acc(f.src), to = f.dests.map(acc).filter(Boolean), n = `${s ? label(s) : 'Instagram'} to ${and(to.map(label))}`;
      const t = !f.active ? 'Paused' : f.old ? (f.reading ? 'New posts, and reading your old ones' : f.left ? `New posts, and ${many(f.left, 'old one')} at ${f.perDay} a day` : 'New posts. Old ones are all in') : 'New posts';
      return `<div class="wf">${ap(s?.app ?? 'ig')}<span class="arr" aria-hidden="true">→</span><span class="row" style="gap:6px">${to.map(a => ap(a.app)).join('')}</span><div class="d"><h3>${esc(n)}</h3><span class="s mut">${t}</span></div><button class="lk s" data-del="${f.id}">${sure === f.id ? 'Tap again to delete' : 'Delete'}</button>${sw('w-' + f.id, f.active, n)}</div>`; }).join('') || '<div class="panel mut">No workflows yet. Make one to start reposting.</div>'}</div>`;
  },
  accounts() {
    const rm = a => `<button class="lk s" data-rm="${a.id}" aria-label="Remove ${esc(label(a))}">${sure === a.id ? 'Tap again to remove' : 'Remove'}</button>`, again = a => a.ok ? '' : `<a class="btn sm" href="/connect/${a.app}">Connect again</a>`;
    const on = Object.keys(APPS).filter(k => me.accounts.some(a => a.app === k)), off = Object.keys(APPS).filter(k => !on.includes(k));
    const had = k => { const mine = me.accounts.filter(a => a.app === k), one = mine.length === 1 && mine[0], bad = '<span class="s bad">Needs connecting again</span>';
      return `<div class="con">${ap(k)}<div class="g"><h3>${APPS[k]}</h3><span class="s mut">${one ? esc(one.name) : many(mine.length, 'account')}</span>${one && !one.ok ? '<br>' + bad : ''}</div>${one ? again(one) + rm(one) : ''}${one && !one.ok || !me.ready[k] ? '' : `<a class="btn sm alt" href="/connect/${k}" aria-label="Add another ${APPS[k]} account">Add</a>`}</div>${one ? '' : mine.map(a => `<div class="con in2nd"><div class="g"><b>${esc(a.name)}</b>${a.ok ? '' : ' ' + bad}</div>${again(a)}${rm(a)}</div>`).join('')}`; };
    return `<h1>Your <em>accounts</em></h1><p class="mut lead">You sign in on each app’s own page. We never see your password.</p>
${on.length ? `<h2 class="sec">Connected</h2>${on.map(had).join('')}` : ''}${off.length ? `<h2 class="sec">${on.length ? 'Add more' : 'Connect'}</h2>${off.map(k => `<div class="con">${ap(k)}<div class="g"><h3>${APPS[k]}</h3><span class="s mut">${NOTE[k] ?? ''}</span></div>${me.ready[k] ? `<a class="btn sm" href="/connect/${k}" aria-label="Connect ${APPS[k]}">Connect</a>` : '<span class="s mut">Coming soon</span>'}</div>`).join('')}` : ''}
${Object.keys(NEXT).length ? `<h3 class="field" style="margin-top:36px">Coming next</h3><div class="soon">${Object.keys(NEXT).map(k => `<span>${ap(k, 'm')}${NEXT[k]}</span>`).join('')}</div>` : ''}
<div class="foot s"><button class="lk" id="out">Sign out</button><a class="lk" href="mailto:hello@acrosspost.com">Get help</a><a class="lk" href="${link('/terms')}">Terms</a><a class="lk" href="${link('/privacy')}">Privacy</a><button class="lk bad" id="wipe">${sure === 'wipe' ? 'Tap again to delete everything' : 'Delete my account and data'}</button></div>`;
  },
};
const vis = (id, v) => `<label class="field" for="${id}">Who can see it on YouTube</label><select id="${id}">${[['public', 'Everyone'], ['unlisted', 'Anyone with the link'], ['private', 'Only me']].map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
// TikTok's own choices. Its rules say nothing can be picked ahead of time, and this wording has to be used.
const SEE = { PUBLIC_TO_EVERYONE: 'Everyone', MUTUAL_FOLLOW_FRIENDS: 'Friends', FOLLOWER_OF_CREATOR: 'Followers', SELF_ONLY: 'Only me' };
const opt = (o, i) => (o.opts ??= {})[i] ??= { privacy: '' };
const askTikTok = i => { tk[i] = { wait: 1 }; call(`accounts/${i}/tiktok`).then(d => tk[i] = d, e => tk[i] = { bad: e.message }).then(draw); };
const isTT = ids => ids.filter(i => acc(i)?.app === 'tt');
const tooLong = (c, kind) => kind === 'video' && shots[0]?.seconds > c.seconds;
const tiktoksOk = (o, ids, kind) => isTT(ids).every(i => { const c = tk[i], x = opt(o, i); return c?.see?.includes(x.privacy) && !tooLong(c, kind) && (!x.promo || x.brand || x.branded) && !(x.promo && x.branded && x.privacy === 'SELF_ONLY'); });
function tiktoks(o, ids, kind) {
  return isTT(ids).map(i => {
    const c = tk[i] ?? (askTikTok(i), tk[i]), x = opt(o, i), own = x.privacy === 'SELF_ONLY', paid = x.promo && x.branded;
    if (!c.see) return `<div class="panel tk"><h3>${ap('tt', 'm')}${esc(acc(i).name)}</h3><p class="s ${c.bad ? 'bad' : 'mut'}">${esc(c.bad ?? 'Checking with TikTok')}</p></div>`;
    const box = (k, t, off, s) => `<button class="ck" id="${k}-${i}" role="checkbox" data-tk="${i}:${k}" aria-checked="${!!x[k] && !off}" ${off || busy ? 'disabled' : ''}><i></i><span>${t}${s ? `<small>${s}</small>` : ''}</span></button>`;
    return `<div class="panel tk"><h3>${ap('tt', 'm')}Posting to ${esc(c.name)} <span class="mut">@${esc(c.user)}</span></h3>
<label class="field" for="see-${i}">Who can see it on TikTok</label><select id="see-${i}" data-see="${i}" ${busy ? 'disabled' : ''}><option value="" ${x.privacy ? '' : 'selected'} disabled>Choose one</option>${c.see.map(k => `<option value="${k}" ${k === x.privacy ? 'selected' : ''} ${k === 'SELF_ONLY' && paid ? 'disabled' : ''}>${SEE[k] ?? k}</option>`).join('')}</select>${paid ? '<p class="s mut">Branded content visibility cannot be set to private.</p>' : ''}
<h4 class="field">Let people</h4><div class="cks">${box('comment', 'Comment', !c.comment)}${kind === 'photos' ? '' : box('duet', 'Duet', !c.duet) + box('stitch', 'Stitch', !c.stitch)}</div>
${kind === 'video' ? '' : box('music', 'Let TikTok add music to photo posts')}
${box('promo', 'This promotes a brand, product or service')}${x.promo ? `<div class="sub">${box('brand', 'Your brand', false, 'You’re promoting yourself or your own business')}${box('branded', 'Branded content', own, own ? 'Branded content visibility cannot be set to private.' : 'You’re promoting someone else’s business')}<p class="s mut">${x.brand || paid ? `Your photo/video will be labeled as '${paid ? 'Paid partnership' : 'Promotional content'}'` : 'You need to indicate if your content promotes yourself, a third party, or both.'}</p></div>` : ''}
${tooLong(c, kind) ? `<p class="bad s">This video is too long for your TikTok account. The most it takes is ${Math.floor(c.seconds / 60)} minutes.</p>` : ''}
<p class="s">By posting, you agree to TikTok's ${paid ? '<a href="https://www.tiktok.com/legal/page/global/bc-policy/en" target="_blank" rel="noopener">Branded Content Policy</a> and ' : ''}<a href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en" target="_blank" rel="noopener">Music Usage Confirmation</a>.</p><p class="s mut">It can take a few minutes to show up on your profile.</p></div>`;
  }).join('');
}

// The last choices, the same in setup and in a new workflow.
const details = () => `${make.old ? `<label for="pd" class="field" id="pdl">${make.perDay} a day to each app</label><input type="range" id="pd" min="1" max="5" value="${make.perDay}">` : ''}${make.dests.some(i => acc(i)?.app === 'yt') ? vis('mvis', make.vis) : ''}${tiktoks(make, make.dests)}`;
const ready = () => make.src && make.dests.length && !busy && tiktoksOk(make, make.dests);
function maker() {
  const s = src(), d = dst().filter(a => a.id !== make.src);
  if (!s.length) return `<h1>New <em>workflow</em></h1><p class="mut lead">Connect the app you post on first.</p><a class="btn go" style="margin-top:26px" href="#accounts">Connect an app</a>`;
  return `<h1>New <em>workflow</em></h1><h3 style="margin-top:28px">When I post on</h3><div class="pick">${s.map(a => `<button id="s-${a.id}" data-src="${a.id}" aria-pressed="${make.src === a.id}">${ap(a.app, 'm')}${esc(label(a))}</button>`).join('')}</div>
<h3>Send it to</h3><div class="pick">${d.map(a => `<button id="d-${a.id}" data-dst="${a.id}" aria-pressed="${make.dests.includes(a.id)}">${ap(a.app, 'm')}${esc(label(a))}</button>`).join('') || '<span class="mut">Connect an app to send to first.</span>'}</div>
<div class="wf"><div class="d"><h3>Send my old posts too</h3><span class="s mut">Fills a new channel a little every day, and skips anything already there</span></div>${sw('old', make.old, 'Send old posts too')}</div>
${details()}
<div class="row wrap" style="margin-top:26px"><button class="btn" id="on" ${ready() ? '' : 'disabled'}>Turn it on</button><button class="btn alt" id="cx">Cancel</button></div>`;
}

function draw() {
  const focus = document.activeElement?.id, first = me && setting();
  $('#tabs').hidden = !me || first; $('#mail').textContent = me ? me.email : '';
  for (const a of $('#tabs').children) a.hash === '#' + page ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  $('#view').innerHTML = me === null ? '<p class="mut">Can’t reach Acrosspost. Refresh to try again.</p>' : first ? setup() : me ? PAGES[page]()
    : `<div class="enter"><h1>Post once. <em>Acrosspost it everywhere.</em></h1><p class="mut">${TRY ? 'This is how signing up will look. It won’t sign in to anything.' : 'Acrosspost is invite-only for now. Sign in with the email we invited.'}</p><a class="btn go" href="/connect/login">Continue with Google</a><p class="s mut legal">By continuing, you agree to our <a href="${link('/terms')}">Terms</a> and <a href="${link('/privacy')}">Privacy Policy</a>.</p></div>`;
  if (focus) document.getElementById(focus)?.focus();
}
async function doing(name, fn) { busy = name; draw(); try { await fn(); } catch (e) { toast(e.message); } busy = ''; await load(); }
const twice = (k, fn) => { if (sure === k) { sure = ''; return fn(); } sure = k; draw(); setTimeout(() => { if (sure === k) { sure = ''; draw(); } }, 4000); };
const said = r => toast(r.state === 'done' ? 'Posted' : r.note ?? 'On its way');

const turn = to => { page = PAGES[to] ? to : 'home'; make = null; draw(); scrollTo(0, 0); }, top = () => { draw(); scrollTo(0, 0); };
document.addEventListener('click', e => {
  const a = e.target.closest('a'), to = a?.getAttribute('href') ?? '';
  if (to[0] === '#') { e.preventDefault(); try { history.pushState(null, '', to); } catch {} return turn(to.slice(1)); }
  if (TRY && to.startsWith('/connect/')) { e.preventDefault(); return void TRY('connect/' + to.slice(9), 'POST').then(async i => { if (i && make) { if (acc(make.src) && step !== 1) make.dests.push(i); else { make.src = i; step = 2; } } await load(); if (!$('#tabs').hidden) toast('Connected as a sample'); else scrollTo(0, 0); }); }
  if (TRY && a?.target) { e.preventDefault(); return toast('This one is a sample, so there’s nothing to open'); }
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset, i = b.id, flip = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
  if (d.send) doing(d.send, async () => said(await call(`jobs/${d.send}/send`, 'POST')));
  else if (d.now) doing(d.now, async () => { let last; for (const x of me.jobs.filter(x => x.video === d.now && x.state === 'queued')) last = await call(`jobs/${x.id}/send`, 'POST'); if (last) said(last); });
  else if (d.skip) doing(d.skip, async () => { const j = me.jobs.find(x => x.id === d.skip); for (const x of j.state === 'file' ? same(j) : [j]) await call(`jobs/${x.id}/skip`, 'POST'); });
  else if (d.rm) twice(d.rm, () => doing('x', () => call('accounts/' + d.rm, 'DELETE')));
  else if (d.del) twice(d.del, () => doing('x', () => call('flows/' + d.del, 'DELETE')));
  else if (i.startsWith('w-')) doing('x', () => call('flows/' + i.slice(2), 'PATCH', { active: b.ariaChecked !== 'true' }));
  else if (i === 'mk') { make = fresh(); draw(); }
  else if (i === 'to3') { step = 3; top(); }
  else if (i === 'to2') { step = 2; top(); }
  else if (i === 'to1') { step = 1; top(); }
  else if (d.start) { make.src = d.start; step = 2; top(); }
  else if (i === 'skip') { skipped = true; if (!TRY) mem.set('skip', '1'); turn('home'); }
  else if (i === 'resume') { skipped = false; mem.set('skip'); step = 0; make = null; top(); }
  else if (i === 'done') { fin = false; skipped = true; if (!TRY) mem.set('skip', '1'); turn('home'); }
  else if (d.old) { make.old = d.old === '1'; draw(); }
  else if (i === 'cx') { make = null; draw(); }
  else if (d.src) { make.src = d.src; make.dests = make.dests.filter(x => x !== d.src); draw(); }
  else if (d.dst) { make.dests = flip(make.dests, d.dst); draw(); }
  else if (i === 'old') { make.old = !make.old; draw(); }
  else if (i === 'on') doing('x', async () => { await call('flows', 'POST', make); if (setting()) { fin = true; scrollTo(0, 0); } else { make = null; toast('Workflow is on'); } });
  else if (d.tk) { const [i, k] = d.tk.split(':'), o = opt(make ?? add, i); o[k] = !o[k]; draw(); }
  else if (d.to) { add.to = flip(add.to, d.to); draw(); }
  else if (i === 'post') send();
  else if (i === 'out') call('out', 'POST').then(load, x => toast(x.message));
  else if (i === 'wipe') twice('wipe', () => call('me', 'DELETE').then(() => { skipped = false; step = 0; make = null; mem.set('skip'); return load(); }, x => toast(x.message)));
});
// Photos are saved as JPEG, no bigger than TikTok takes.
async function jpeg(f) {
  const b = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => { throw new Error('That photo can’t be opened. Try a JPEG or PNG.'); });
  const k = Math.min(1, 1080 / Math.min(b.width, b.height), 1920 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .92));
}
async function picked(files) {
  if (!files.length) return; // keep what was there when the picker is closed
  const pics = files.filter(f => f.type.startsWith('image/')), vids = files.filter(f => !f.type.startsWith('image/'));
  if (pics.length && vids.length || vids.length > 1) return toast('Pick one video, or only photos.');
  if (pics.length > 20) return toast('Pick up to 20 photos.');
  if (vids[0]?.size > 95e6) return toast('Videos can be up to 95 MB for now.');
  try { const next = pics.length ? await Promise.all(pics.map(jpeg)) : vids; shots.forEach(f => URL.revokeObjectURL(f.url)); shots = next; } catch (e) { return toast(e.message); }
  for (const f of shots) f.url = URL.createObjectURL(f);
  if (vids.length) await new Promise(r => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => { shots[0].seconds = v.duration; r(); }; v.onerror = r; setTimeout(r, 4000); v.src = shots[0].url; });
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
    shots.forEach(f => URL.revokeObjectURL(f.url)); shots = []; add = null; const bad = out.filter(r => r.state !== 'done').length; toast(bad ? 'Some posts need you' : me.store ? 'On its way' : 'Posted'); page = 'home'; try { history.pushState(null, '', '#home'); } catch {}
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
document.addEventListener('input', e => { const t = e.target; if (t.id === 'cap') add.caption = t.value; else if (t.id === 'pd') { make.perDay = +t.value; $('#pdl').textContent = t.value + ' a day to each app'; } });
document.addEventListener('change', e => { const t = e.target, f = t.files?.[0];
  if (t.id === 'vf') return void picked([...t.files]); if (t.dataset.see) { opt(make ?? add, t.dataset.see).privacy = t.value; draw(); }
  if (t.id === 'avis') add.vis = t.value; else if (t.id === 'mvis') make.vis = t.value;
  else if (t.dataset.file && f) sendFile(me.jobs.find(j => j.id === t.dataset.file), f); });
const note = () => { const m = /^#note=(.*)/.exec(location.hash); if (m) { toast(decodeURIComponent(m[1])); history.replaceState(null, '', '/app'); } };
addEventListener('hashchange', () => { note(); turn(location.hash.slice(1)); });
addEventListener('popstate', () => turn(location.hash.slice(1)));
document.addEventListener('visibilitychange', () => { if (!document.hidden && me && !busy && !make && page !== 'new') load(); });
note(); if (PAGES[location.hash.slice(1)]) page = location.hash.slice(1); await load();
