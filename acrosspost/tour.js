// The short walkthrough people get once they're set up, and anytime from "How it works".
// It talks about their own apps, so what it says is true for them.
const arrow = '<svg viewBox="0 0 34 20" aria-hidden="true"><path d="M2 10h28M22 3l8 7-8 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export const STEPS = 3;
// src and dests are app keys. from, to and taps are their names, already joined up.
export function page(n, { ap, src, dests, from, to, taps, names }) {
  const shot = `<div class="ph"><img src="flow/bag.jpg" alt=""><i>${ap(src)}</i></div>`;
  const s = [
    { art: shot, h: 'Post like you <em>always do.</em>', p: `Open ${from} and post. That’s your whole job. You don’t even have to open Acrosspost.` },
    { art: `<div class="fan2">${shot}${arrow}<ul>${dests.slice(0, 4).map(k => `<li>${ap(k)}<b>${taps.includes(names[k]) ? 'Ready' : 'Posted'}</b></li>`).join('')}</ul></div>`, h: 'It shows up <em>everywhere else.</em>',
      p: `Each new post goes to ${to}, caption and hashtags too.${taps ? ` ${taps} ${taps.includes(' and ') ? 'need' : 'needs'} a quick tap from you for now. It’ll be waiting on Home.` : ' All by itself.'}` },
    { art: `<dl><div><dt>Home</dt><dd>See every post and where it went.</dd></div><div><dt>Workflows</dt><dd>Add more apps, or send another account’s posts somewhere.</dd></div><div><dt>Accounts</dt><dd>Connect your other accounts.</dd></div><div><dt>New post</dt><dd>Post from here when you feel like it.</dd></div></dl>`, h: 'Want more? <em>It’s all here.</em>', p: '', cls: 'list' },
  ][n];
  const last = n === STEPS - 1;
  return `<div class="tour ${s.cls ?? ''}"><p class="dots" role="img" aria-label="${n + 1} of ${STEPS}">${Array.from({ length: STEPS }, (_, i) => `<i ${i === n ? 'class="on"' : ''}></i>`).join('')}</p>
<div class="art">${s.art}</div><h1>${s.h}</h1>${s.p ? `<p class="p">${s.p}</p>` : ''}<div class="end"><button class="btn" id="tnext">${last ? 'Got it' : 'Next'}</button></div>${last ? '' : '<button class="lk" id="tskip">Skip</button>'}</div>`;
}
