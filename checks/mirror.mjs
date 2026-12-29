// Does the page move as design/MOTION.md asks? check.mjs asks this at the end.
// It takes the page through the moments of expected.json and compares every piece with the place, size and
// opacity it must have there. The code may be organized in any way; what a visitor sees may not differ.
import fs from 'node:fs';
import { launch, serve } from './browser.mjs';

// A piece that is not on the page yet needs that class
export const PIECES = {
  'hero drawing': '.hero .art', 'hero title': '.hero h1', 'hero line': '.hero .copy p', 'flash': '.flash',
  'machine drawing': '.machine .art', 'machine title': '.machine .copy h2', 'machine text': '.machine-intro', 'machine buttons': '.flavor-buttons',
  ...Object.fromEntries([1, 2, 3].flatMap(n => Object.entries({ circle: '', drawing: '.art', can: '.big-can', title: '.copy h2', 'last word': '.copy h2 > :last-child', text: '.copy p' }).map(([what, at]) => [`brand ${n} ${what}`, `.scene-${n} ${at}`.trim()]))),
  'ingredients title': '.ingredients > h2',
  ...Object.fromEntries([1, 2, 3].flatMap(n => Object.entries({ drawing: '.ingredient-art > img', title: 'h3', text: 'p' }).map(([what, at]) => [`ingredient ${n} ${what}`, `.ingredient:nth-child(${n}) ${at}`]))),
  'cold drawing': '.cold .art', 'frost': '.frost', 'degrees': '.temperature', 'cold title': '.cold h2', 'cold text': '.cold h2 + p',
  'sip drawing': '.sip .art', 'sip name': '.sip-name', 'sip last letter': '.sip-name > :last-child', 'sip text': '.sip .copy p',
  'flavors title': '.flavors > h2', 'flavor can 1': '.flavor-pick:nth-child(1) img', 'flavor can 2': '.flavor-pick:nth-child(2) img', 'flavor can 3': '.flavor-pick:nth-child(3) img', 'flavor name': '.flavor-panel h3', 'flavor text': '.flavor-mix + p',
  'about drawing': '.about .art', 'about title': '.about h2', 'closing title': '.closing h2', 'closing button': '.closing .button',
  'can in window 1': '.can-slot[data-flavor=full-moon] img', 'can in window 2': '.can-slot[data-flavor=cat-eyes] img', 'can in tray': '.machine-tray .tray-can:not([hidden])', 'chosen name': '.machine-choice h3',
  'drop': '.sip-drop', 'eye': '.scene-2 .eye', 'smoke': '.ingredient-art .smoke',
  'press 1': '.flavor-button:nth-child(1)', 'press 2': '.flavor-button:nth-child(2)', 'pick 3': '.flavor-pick:nth-child(3)',
};
const SIZES = [[1440, 820], [390, 780]];
const LOOPS = ['drop', 'smoke', 'eye'], MACHINE = ['can in window 1', 'can in window 2', 'can in tray', 'chosen name', 'machine drawing'], FLAVOR = ['flavor can 3', 'flavor name', 'flavor text'];
const SCROLL = Object.keys(PIECES).filter(n => !LOOPS.includes(n) && !MACHINE.slice(0, 4).includes(n) && !/^(press|pick) /.test(n));

const HELP = pieces => `
  const P=${JSON.stringify(pieces)}, el=n=>document.querySelector(P[n]), frame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r)));
  // The clock of GSAP is moved by hand, so every run is at the same moment
  if(!window.hand){window.hand={t:gsap.ticker.time};gsap.ticker.remove(gsap.updateRoot)}
  const step=s=>{for(let i=0;i<s/.05;i++)gsap.updateRoot(hand.t+=.05)};
  const go=async y=>{scrollTo({top:y,behavior:'instant'});await frame();await frame();ScrollTrigger.update();step(2.5);await frame();step(.5)};
  const look=n=>{const e=el(n);if(!e)return null;let b=e.getBoundingClientRect(),c=getComputedStyle(e);
    // Of a text, the place of its letters: the box around them may be of any size
    if(/title|text|line|name|degrees/.test(n)){const g=document.createRange();g.selectNodeContents(e);b=g.getBoundingClientRect()}
    let cut=false;for(let x=e.parentElement;x&&x!==el('machine drawing');x=x.parentElement)cut||=getComputedStyle(x).overflow!=='visible';
    let o=1;for(let x=e;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);o*=s.opacity;if(s.visibility==='hidden'&&x===e)o=0}
    return {x:b.x+b.width/2,y:b.y+b.height/2,w:b.width,h:b.height,o,clip:c.clipPath==='none'?'':c.clipPath,cut:/window|tray/.test(n)&&cut,text:/degrees|name$/.test(n)?e.innerText.replace(/\\s+/g,''):''}};
  const all=l=>Object.fromEntries(l.map(n=>[n,look(n)]));`;

// Takes a page through every moment. `plan` says where to scroll; without it, the page's own places are used
export async function record(browser, url, [width, height], pieces = PIECES, plan) {
  const page = await browser.open(url, { width, height }), run = code => page.run(HELP(pieces) + code), moments = {}, loops = {};
  if (!await page.run('return !!(window.gsap && window.ScrollTrigger)')) return null;
  const length = await run('return document.documentElement.scrollHeight');
  plan ||= await run(`const top=n=>el(n).getBoundingClientRect().top+scrollY; return {length:${length}, drop:top('section sip'), smoke:top('section ingredients'), eye:top('section brand')+1.65*innerHeight, flavors:top('section flavors')}`);
  for (let y = 0; y < plan.length; y += height / 4) moments[`scroll ${(y / height).toFixed(2)}`] = await run(`await go(${y}); return all(${JSON.stringify(SCROLL)})`);
  // What plays by itself: how far each piece travels in 6 seconds
  for (const n of LOOPS) loops[n] = await run(`await go(${plan[n]}); if(!el('${n}'))return null; const v=[]; for(let i=0;i<120;i++){step(.05);v.push(look('${n}'))} const f=(k,l=v)=>l.length?Math.max(...l.map(q=>q[k]))-Math.min(...l.map(q=>q[k])):0; return {shown:Math.max(...v.map(q=>q.o)),travel:f('y',v.filter(q=>q.o>.5)),growth:f('w')}`);
  // Two cans of the machine and one of Flavors, tenth by tenth of a second
  await run('await go(innerHeight*2.3)');
  for (const can of [1, 2]) {
    await run(`el('press ${can}').click(); await frame(); await frame()`);
    for (let t = 1; t <= 14; t++) moments[`${(t / 10).toFixed(1)} s after choosing can ${can}`] = await run(`step(.1); return all(${JSON.stringify(MACHINE)})`);
  }
  await run(`await go(${plan.flavors}); el('pick 3').click(); await new Promise(r=>setTimeout(r,450))`);
  for (let t = 1; t <= 12; t++) moments[`${(t / 10).toFixed(1)} s after picking a flavor`] = await run(`step(.1); return all(${JSON.stringify(FLAVOR)})`);
  await page.close();
  return { length, plan, moments, loops };
}

const near = (a, b, d) => Math.abs(a - b) <= d;
export async function mirror(dir = 'site') {
  const expected = JSON.parse(fs.readFileSync('checks/expected.json', 'utf8')), out = [];
  // A browser for each size: a tab behind another one is put to sleep, and its animation with it
  const server = await serve(dir), browsers = await Promise.all(SIZES.map(launch));
  try {
    const pages = await Promise.all(SIZES.map((size, i) => record(browsers[i], `${server.url}/index.html`, size, PIECES, expected[size[0]].plan)));
    pages.forEach((have, i) => {
      const [width, height] = SIZES[i], want = expected[width], seen = new Map();
      if (!have) { out.push(`motion at ${width}px: GSAP or ScrollTrigger is not on the page`); return; }
      const say = (piece, where, what) => { const r = seen.get(piece) || { where, what, times: 0 }; r.times++; seen.set(piece, r); };
      if (!near(want.length, have.length, 8)) say('length of the page', '', `${(have.length / height).toFixed(2)} screens, must be ${(want.length / height).toFixed(2)}`);
      const inView = q => q && q.o > .02 && q.y + q.h / 2 > 0 && q.y - q.h / 2 < height;
      for (const [where, pieces] of Object.entries(have.moments)) for (const [n, s] of Object.entries(pieces)) {
        const v = want.moments[where][n], r = v && { x: v[0], y: v[1], w: v[2], h: v[3], o: v[4], clip: v[5] || '', cut: !!v[6], text: v[7] || '' }, d = [];
        if (!r) { if (inView(s)) say(n, where, 'can be seen, and must not'); continue; }
        if (!s) { say(n, where, `is not on the page (${PIECES[n]})`); continue; }
        if (!near(r.o, s.o, .06)) d.push(`opacity ${s.o.toFixed(2)}, must be ${r.o.toFixed(2)}`);
        else {
          for (const [k, word] of [['x', 'center x'], ['y', 'center y'], ['w', 'width'], ['h', 'height']]) if (!near(r[k], s[k], 4)) d.push(`${word} ${s[k].toFixed(0)}, must be ${r[k].toFixed(0)}`);
          if (n.includes('circle') && r.clip !== s.clip) d.push(`clip "${s.clip}", must be "${r.clip}"`);
          if (r.cut !== s.cut) d.push('has to be cut by the edges of its window, so it passes behind the front of the machine');
          if (r.text !== s.text) d.push(`says ${s.text}, must be ${r.text}`);
        }
        if (d.length) say(n, where, d.join(', '));
      }
      for (const [n, r] of Object.entries(want.loops)) {
        const s = have.loops[n];
        if (!s) say(n, '', `is not on the page (${PIECES[n]})`);
        else if (!near(r.shown, s.shown, .1) || !near(r.travel, s.travel, 12) || !near(r.growth, s.growth, 6)) say(n, 'on its own', `strongest ${s.shown.toFixed(2)}, travels ${s.travel.toFixed(0)} px and grows ${s.growth.toFixed(0)} px; must be ${r.shown.toFixed(2)}, ${r.travel.toFixed(0)} and ${r.growth.toFixed(0)}`);
      }
      for (const [n, r] of seen) out.push(`motion at ${width}px, ${n}: ${r.what}${r.where ? ` (${r.where}${r.times > 1 ? `, and ${r.times - 1} more moments` : ''})` : ''}`);
    });
  } finally { await Promise.all(browsers.map(b => b.close())); server.close(); }
  return out;
}
