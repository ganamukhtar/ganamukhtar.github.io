// A pretend Acrosspost for the sample page. It lives in this tab only: no sign-in, no network, nothing sent.
{
  const H = 36e5, D = 24 * H, KEYS = ['tt', 'ig', 'yt', 'fb', 'th', 'x', 'pi', 'li', 'gd', 'sn', 'bs', 'db'];
  const NAMES = { yt: 'Your channel', fb: 'Your Page', gd: 'Your Drive', db: 'Your Dropbox' };
  const BOARDS = ['Good finds', 'Home', 'Travel'].map((name, n) => ({ id: 'b' + n, name }));
  const POSTS = [['all the things you need as a content creator', 1], ['NYC bottomless brunch for $39.95', 2], ['4 things to do before 2027 to get your money together', 3], ['hotel room tour in Cancun', 7], ['$135 coffee table, honest review', 6], ['5 travel purchases that are worth the money', 8], ['5 things I stopped buying to save more money', 4], ['2 pm in Cancun', 5]];
  const MORE = [['5 underrated things to check for when choosing your next apartment', 1], ['banjee beach in Dubrovnik, Croatia', 2], ['why I chose the YSL Le 5 à 7 as my first designer bag', 3], ['things I regret buying in my new apartment', 5], ['things I didn’t splurge on in my apartment', 6], ['hearing that song for the first time', 7], ['sunset kayaking in Dubrovnik, Croatia', 8], ['4 apartment hacks that will save you time & money', 9], ['ranking the movies I’ve seen in 2026 so far', 10], ['Amazon apartment finds on an actual budget', 12], ['5 things you need to do before moving to a new apartment', 13], ['full cost breakdown: 10 days in Dubrovnik', 14], ['how much money you actually need before moving', 18], ['travel with me to Dubrovnik, Croatia', 19], ['how to make a good hot coffee from Panera', 20], ['what fits in the YSL 5 à 7 bag', 23]];
  const NEW = window.NEWBIE, PLANS = { me: { name: 'Just me', price: 5, year: 55, per: 1 }, few: { name: 'A few accounts', price: 15, year: 165, per: 3 }, agency: { name: 'Agency', price: 50, year: 550, per: 1e6 } };
  const blank = () => ({ ...(NEW && { pay: true, plans: PLANS, plan: null }), email: '', used: 0, store: true, starts: KEYS, ready: Object.fromEntries(KEYS.map(k => [k, 1])), accounts: [], flows: [], jobs: [] });
  let S, n = 0;
  try { S = JSON.parse(sessionStorage.getItem('try')); } catch {}
  S ??= blank(); n = S.n ?? 0;
  const id = () => 's' + ++n, save = () => { S.n = n; try { sessionStorage.setItem('try', JSON.stringify(S)); } catch {} }, say = (m, code) => { throw Object.assign(new Error(m), { code }); };
  const add = (video, caption, thumb, to, state, at, kind = 'video', src = null) => { for (const i of to) S.jobs.push({ id: id(), video, kind, caption, thumb, at, src, account: i, app: S.accounts.find(a => a.id === i).app, state: state === 'waits' ? ['tt', 'yt', 'li', 'pi'].includes(S.accounts.find(a => a.id === i).app) ? 'ready' : 'queued' : state, due: at, done: state === 'done' ? at : null, link: state === 'done' ? 'sample' : null }); };
  const sent = j => { j.state = 'done'; j.done = Date.now(); j.link = 'sample'; };
  const go = {
    me(m) { if (m === 'DELETE') { S = blank(); return {}; } if (!S.email) say('Sign in first.', 401); return { ...S, used: S.jobs.filter(j => j.state === 'done').length, jobs: [...S.jobs].sort((a, b) => (b.done ?? b.due) - (a.done ?? a.due)) }; },
    connect(m, app) { if (app === 'login') { S.email = 'you@example.com'; return ''; } const i = id(), c = S.accounts.filter(a => a.app === app).length; S.accounts.push({ id: i, app, name: (NAMES[app] ?? '@yourname') + (c ? ' ' + (c + 1) : ''), ok: 1, ...(app === 'pi' ? { board: 'Good finds' } : {}) }); return i; },
    accounts(m, i, act, d, which) { if (act === 'boards') return BOARDS;
      if (act === 'posts') { const app = S.accounts.find(a => a.id === i).app, l = S.mine ??= {};
        l[i] ??= [...POSTS.map(([t, p]) => [t, 'p' + p, `try/${p}.jpg`]), ...MORE.map(([t, p]) => [t, 'm' + p, `covers/${p}.jpg`])].map(([text, id, pic], k) => ({ id, text, pic, link: 'sample', at: Date.now() - (k + 1) * D, ours: app === 'fb' && k < 4 }));
        if (m === 'PATCH') l[i].find(x => x.id === which).text = d.text; if (m === 'DELETE') l[i] = l[i].filter(x => x.id !== which); return m === 'GET' ? l[i] : {}; }
      if (act === 'tiktok') return { name: 'Your name', user: 'yourname', see: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'], comment: true, duet: true, stitch: true, seconds: 600 };
      if (m === 'PATCH') { const a = S.accounts.find(a => a.id === i); if (d.board) a.board = BOARDS.find(b => b.id === d.board).name; else a.vis = d.vis; return; }
      S.accounts = S.accounts.filter(a => a.id !== i); S.jobs = S.jobs.filter(j => j.account !== i); S.flows = S.flows.filter(f => f.src !== i).map(f => ({ ...f, dests: f.dests.filter(x => x !== i) })).filter(f => f.dests.length); },
    flows(m, i, act, d) {
      if (m === 'DELETE') { S.flows = S.flows.filter(f => f.id !== i); return; }
      if (m === 'PATCH') { const f = S.flows.find(f => f.id === i); if (d.dests) Object.assign(f, { dests: d.dests, old: d.old, perDay: d.perDay, opts: d.opts, left: d.old ? 86 : 0 }); else f.active = d.active; return; }
      const first = !S.flows.length && !S.jobs.length, to = d.dests.filter(x => S.accounts.some(a => a.id === x)); S.flows.unshift({ id: id(), src: d.src, dests: to, active: true, old: d.old, perDay: d.perDay, opts: d.opts, left: d.old ? 86 : 0 });
      if (first && !NEW) POSTS.slice(0, d.old ? 8 : 5).forEach(([c, p], k) => add('v' + p, c, `try/${p}.jpg`, to, k ? 'done' : 'waits', Date.now() - [0, 2 * H, D, 2 * D, 3 * D, 4 * D, 5 * D, 6 * D][k], 'video', d.src));
    },
    videos(m, i, act, d) { if (act === 'file') { S.jobs.filter(j => j.video === i).forEach(sent); return; } const v = id(); add(v, d.caption, null, d.to, 'queued', Date.now(), d.kind); return { video: v, jobs: S.jobs.filter(j => j.video === v).map(j => j.id) }; },
    jobs(m, i, act) { const j = S.jobs.find(x => x.id === i); if (act === 'look') return { caption: j.caption, opts: S.flows.find(f => f.opts?.[j.account])?.opts[j.account], files: [{ type: 'photo', url: j.thumb }] }; if (act === 'skip') j.state = 'skipped'; else sent(j); return { state: j.state }; },
    plan(m, i, act, d) { if (!d) return {}; const p = PLANS[d.to]; S.plan = { id: d.to, name: p.name, price: d.year ? p.year : p.price, yearly: !!d.year, per: p.per, to: Date.now() + (d.year ? 365 : 30) * D }; return {}; },
    go() { S.jobs.filter(j => j.state === 'queued').forEach(sent); }, out() { S.email = ''; }, email() {}, code() { S.email = 'you@example.com'; },
  };
  window.TRY = async (path, method = 'GET', body) => { const [w, i, act, which] = path.split('?')[0].split('/'); await new Promise(r => setTimeout(r, w === 'me' ? 0 : 220)); const out = JSON.parse(JSON.stringify(go[w](method, i, act, body, which) ?? null)); save(); return out ?? {}; };
}
