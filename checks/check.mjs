// node checks/check.mjs [folder]   → opens the real page and answers PASS or FAIL.
// It covers what a machine can decide. Taste and odd behaviour are for the reviewer and the critic.
import fs from 'node:fs';
import { launch, serve } from './browser.mjs';
import { mirror } from './mirror.mjs';

const dir = process.argv[2] || 'site';
if (!fs.existsSync(`${dir}/index.html`)) { console.log(`FAIL  ${dir}/index.html does not exist yet`); process.exit(1); }
const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html')), fails = [], fail = (where, what) => fails.push(`${where}: ${what}`);
const server = await serve(dir), browser = await launch();

// Scrolls the whole page so lazy images and scroll effects really run
const WALK = `for(let y=0;y<document.documentElement.scrollHeight;y+=innerHeight*.8){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))} await new Promise(r=>setTimeout(r,900));`;
try {
  await Promise.all(pages.flatMap(page => [320, 375, 768, 1024, 1440, 1920].map(async width => {
    const at = `${page} at ${width}px`, t = await browser.open(`${server.url}/${page}`, { width, height: width < 768 ? 720 : 860 });
    const r = await t.run(`${WALK} const d=document.documentElement;
      return {over:Math.max(d.scrollWidth,document.body.scrollWidth,innerWidth)-${width}, broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),
      small:[...document.querySelectorAll('p,a,button,li,dd,dt,label,span')].filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&e.checkVisibility()&&parseFloat(getComputedStyle(e).fontSize)<14).length,
      taps:[...document.querySelectorAll('a[href],button,input,summary')].filter(e=>e.tabIndex>=0&&e.checkVisibility()).filter(e=>{const b=(e.closest('label')||e).getBoundingClientRect();return b.width&&(b.height<24||b.width<24)}).map(e=>(e.textContent||e.ariaLabel||e.tagName).trim().slice(0,30))}`);
    if (r.over > 0) fail(at, `the page is ${r.over}px wider than the screen`);
    r.broken.forEach(b => fail(at, `broken image ${b.replace(server.url, '')}`));
    if (r.small) fail(at, `${r.small} texts smaller than 14px`);
    if (width < 768) r.taps.forEach(x => fail(at, `touch target under 24px: "${x}"`));
    t.problems.forEach(p => fail(at, p.replace(server.url, '')));
    if (width === 1440) {
      const s = await t.run(`const $=q=>[...document.querySelectorAll(q)], name=e=>(e.ariaLabel||e.textContent.trim()||e.title||e.querySelector('img')?.alt||'').trim(), out=[];
        if(!document.documentElement.lang)out.push('the page has no language'); if(!document.title)out.push('the page has no title');
        if($('h1').length!==1)out.push($('h1').length+' h1 headings, there must be 1');
        let last=0; $('h1,h2,h3,h4').forEach(h=>{const n=+h.tagName[1]; if(n>last+1)out.push('heading jumps from h'+last+' to h'+n+': '+h.textContent.trim().slice(0,30)); last=n});
        $('img:not([alt])').forEach(i=>out.push('image without alt: '+i.getAttribute('src')));
        $('a[href],button').filter(e=>!e.closest('[aria-hidden=true]')&&!name(e)).forEach(e=>out.push('link or button without a name: '+e.outerHTML.slice(0,60)));
        $('a[href^="#"]').filter(a=>a.getAttribute('href').length>1&&!document.getElementById(a.getAttribute('href').slice(1))).forEach(a=>out.push('link to nowhere: '+a.getAttribute('href')));
        $('a[href="#"],a[href=""]').forEach(a=>out.push('empty link: '+a.textContent.trim()));
        const ids=$('[id]').map(e=>e.id); ids.filter((x,i)=>ids.indexOf(x)!==i).forEach(x=>out.push('repeated id: '+x)); return out`);
      s.forEach(x => fail(page, x));
      const extra = [...t.hosts].filter(h => h && !h.startsWith('127.0.0.1') && !/^fonts\.(googleapis|gstatic)\.com$/.test(h));
      if (extra.length) fail(page, `loads things from ${extra.join(', ')}`);
      if (t.bytes() > 5e6) fail(page, `weighs ${(t.bytes() / 1e6).toFixed(1)} MB, the limit is 5`);
    }
    await t.close();
  })).concat(pages.map(async page => {
    // With animations turned off, every text must still be there
    const t = await browser.open(`${server.url}/${page}`, { calm: true });
    const hidden = await t.run(`${WALK} return [...document.querySelectorAll('h1,h2,h3,p')].filter(e=>e.textContent.trim()&&!e.closest('[aria-hidden=true]')&&!e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>e.textContent.trim().slice(0,40))`);
    hidden.forEach(h => fail(`${page} without animations`, `text never shows: "${h}"`));
    t.problems.forEach(p => fail(`${page} without animations`, p)); await t.close();
  })));
} finally { await browser.close(); server.close(); }
// The main page has to move as design/MOTION.md asks
if (dir === 'site') fails.push(...await mirror());
console.log(fails.length ? `FAIL  ${fails.length} problems\n` + [...new Set(fails)].map(f => '- ' + f).join('\n') : `PASS  ${pages.length} page(s), 6 screen sizes, with and without animations`);
process.exit(fails.length ? 1 : 0);
