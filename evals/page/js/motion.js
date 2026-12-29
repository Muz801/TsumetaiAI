// Motion. The page is complete without this file: it only runs with GSAP and when motion is welcome.
(() => {
  if (!window.gsap) return;
  const motion = gsap.matchMedia();
  const NO_PREFERENCE = '(prefers-reduced-motion: no-preference)';

  // ---- The flight into the moon ----
  // Every picture of the flight is a function of the scroll position alone (p, from 0 to 1),
  // so it plays the same backwards and a jump lands exactly where a slow scroll would.
  // Moments, in p:
  const FULL_ZOOM = .52;   // 0 to here: the camera goes into the moon
  const SWAP = .52;        // under full light, the hero gives way to the machine
  // The camera draws back from the window, and the text of the machine comes in when it is nearly
  // there. Sooner upright, where the drawing has to be back before the text under it can show
  const PULL = { wide: [.53, .8], upright: [.53, .76] };
  const ARRIVE = { wide: .76, upright: .72 };
  // After p = 1 the machine stays in place for --hold (motion.css). From the arrival to the end of
  // that stay is about one screen, so a jump of Page Down, Page Up or Space cannot pass it by

  // Points of the drawings (design/DESIGN.md), as fractions of each drawing
  const MOON = { x: .662, y: .313, r: .103 };
  const WINDOW = { x: .72877, y: .4118, w: .16806, h: .25824 };
  const HERO_ZOOM = 6;
  const HALF_WAY = Math.log(2.6) / Math.log(HERO_ZOOM); // screen 02: the moon 2.6 times larger

  const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const ease = (from, to, p) => { const x = clamp((p - from) / (to - from)); return x * x * (3 - 2 * x); };
  const mix = (a, b, x) => a + (b - a) * x;

  let seen = false; // true after the first run, when a change of setting has to keep the visitor's place

  motion.add(NO_PREFERENCE, () => {
    const root = document.documentElement;
    const hero = document.querySelector('.hero'), machine = document.querySelector('.machine');
    const header = document.querySelector('.site-header');
    if (!hero || !machine || !header) return;
    const heroScene = hero.querySelector('.scene'), heroArt = hero.querySelector('.art');
    const scene = machine.querySelector('.scene'), art = machine.querySelector('.art');

    const anchor = document.createElement('div');
    anchor.className = 'flight-anchor';
    // The room before the machine is a block of its own: as a margin of the section it would
    // count against how far sticky positioning may lift it, and it would hang low during the flight
    const space = document.createElement('div');
    space.className = 'flight-space';
    machine.before(anchor, space);
    machine.removeAttribute('id');
    anchor.id = 'machine';

    const light = document.createElement('div');
    light.className = 'flight-light';
    light.setAttribute('aria-hidden', 'true');
    light.innerHTML = '<i class="flight-fill"></i><i class="flight-halo"></i>';
    document.body.append(light);
    const [fill, halo] = light.children;

    const place = scrollY;
    root.classList.add('flight');

    let g, arrived = false, gone = false, lastScroll = scrollY;

    // Positions are read from the page: the crop changes with the size of the screen
    function measure() {
      root.style.setProperty('--hh', `${hero.offsetHeight}px`);
      root.style.setProperty('--mh', `${machine.offsetHeight}px`);
      const vw = root.clientWidth, vh = innerHeight;
      const h = { left: heroArt.offsetLeft, top: heroArt.offsetTop, w: heroArt.offsetWidth, h: heroArt.offsetHeight, sw: heroScene.offsetWidth, sh: heroScene.offsetHeight };
      h.x = h.left + MOON.x * h.w;
      h.y = h.top + MOON.y * h.h;
      h.r = MOON.r * h.w;
      const w = art.offsetWidth, ht = art.offsetHeight;
      const m = { x: art.offsetLeft + WINDOW.x * w, y: art.offsetTop + WINDOW.y * ht };
      // Close enough that the window is the screen; on upright screens, that it spans the width
      const across = vw / (WINDOW.w * w);
      m.zoom = Math.max(1.5, Math.min(Math.max(across, vh / (WINDOW.h * ht)), across * 1.3, 6));
      m.dx = clamp(vw / 2 - m.x, -(vw - m.x) * (m.zoom - 1), m.x * (m.zoom - 1));
      m.dy = Math.min(vh / 2 - m.y, m.y * (m.zoom - 1));
      const shape = matchMedia('(max-aspect-ratio: 1/1)').matches ? 'upright' : 'wide';
      g = { vw, vh, h, m, pull: PULL[shape], arrive: ARRIVE[shape], length: anchor.offsetTop, hold: anchor.offsetHeight };
    }

    // Where the moon is on the screen, and how large, at p
    function moonAt(p) {
      const { vw, vh, h } = g;
      const t = clamp(p / FULL_ZOOM) ** 1.25;
      const s = HERO_ZOOM ** t;
      // A smooth path through three places: where it starts, screen 02, the middle of the screen
      const a = (t - HALF_WAY) * (t - 1) / HALF_WAY;
      const b = t * (t - 1) / (HALF_WAY * (HALF_WAY - 1));
      const c = t * (t - HALF_WAY) / (1 - HALF_WAY);
      const half = vw < vh ? { x: .67, y: .28 } : { x: .69, y: .36 };
      // Held so that the edges of the drawing never come into the screen
      const x = clamp(a * h.x + b * half.x * vw + c * .5 * vw, h.sw - s * (h.left + h.w - h.x), s * (h.x - h.left));
      const y = clamp(a * h.y + b * half.y * vh + c * .5 * vh, h.sh - s * (h.top + h.h - h.y), s * (h.y - h.top));
      return { x, y, s };
    }

    function render() {
      const { vw, vh, h, m, pull, arrive, length } = g;
      const p = clamp(scrollY / length);

      // A control that is about to vanish cannot keep the focus
      const focused = document.activeElement;
      if ((!gone && scrollY > 8 && header.contains(focused)) || (arrived && p < arrive && machine.contains(focused))) focused.blur();
      gone = scrollY > 8;
      arrived = p >= arrive;
      root.classList.toggle('flight-gone', gone);
      root.classList.toggle('flight-arrived', arrived);

      const after = p >= SWAP;
      hero.style.visibility = after ? 'hidden' : '';
      machine.style.opacity = after ? '' : '0';
      machine.style.setProperty('--tint', ease(.66, .76, p));

      const moon = moonAt(p);
      heroArt.style.transform = p > 0 && !after ? `translate(${moon.x - h.x}px, ${moon.y - h.y}px) scale(${moon.s})` : '';

      const back = ease(...pull, p);
      const s = m.zoom ** (1 - back);
      const near = (s - 1) / (m.zoom - 1); // moving in step with the scale keeps one fixed focal point
      scene.style.transformOrigin = `${m.x}px ${m.y}px`;
      scene.style.transform = s > 1.0005 ? `translate(${m.dx * near}px, ${m.dy * near}px) scale(${s})` : '';

      // The light grows out of the moon, fills the screen, then draws back into the window.
      // It is never solid: the moon, and then the window, can always be made out through it
      const cover = Math.hypot(vw, vh) / 2 * .7 / 200; // at this size the corners are thinner than the middle
      let x, y, size, glow, wash;
      if (!after) {
        ({ x, y } = moon);
        size = mix(h.r * moon.s * .8 / 200, cover, ease(.4, SWAP, p));
        glow = ease(.36, SWAP, p);
        wash = ease(.46, SWAP, p);
      } else {
        x = m.x + m.dx * near;
        y = m.y + m.dy * near;
        size = cover * s / m.zoom;
        glow = 1 - ease(SWAP, .66, p);
        wash = 1 - ease(SWAP, .59, p);
      }
      glow *= .76;
      wash *= .2;
      light.style.visibility = glow || wash ? 'visible' : 'hidden';
      halo.style.opacity = glow;
      halo.style.transform = `translate(${x - 500}px, ${y - 500}px) scale(${size})`;
      fill.style.opacity = wash;
    }

    // ---- Keeping the visitor oriented ----

    // Focus that lands on something out of sight takes the page to where it can be seen
    function reveal(event) {
      const control = event.target;
      const inHeader = header.contains(control);
      if (inHeader ? scrollY <= 8 : !machine.contains(control) || scrollY >= g.arrive * g.length) return;
      setTimeout(() => {
        scrollTo(0, inHeader ? 0 : g.length);
        render(); // first put the camera back: only then is the control where it will be seen
        if (!inHeader) control.scrollIntoView({ block: 'nearest' });
      });
    }

    // Turning the phone changes the length of the flight: stay at the same moment of it
    function resize() {
      const { length, hold } = g, was = lastScroll, end = length + hold;
      measure();
      if ((g.length !== length || g.hold !== hold) && was > 0 && was < end + innerHeight) {
        scrollTo(0, was <= length + 2 ? was / length * g.length
          : was <= end ? g.length + (was - length) / hold * g.hold
          : was + g.length + g.hold - end);
        lastScroll = scrollY;
      }
      render();
    }

    // Drawn in the same frame as the scroll, so the camera never trails behind the page
    const follow = () => { lastScroll = scrollY; render(); };
    // The machine grows on small screens when a can is chosen
    const watcher = new ResizeObserver(() => { measure(); render(); });

    measure();
    if (seen && place >= hero.offsetHeight) scrollTo(0, place > hero.offsetHeight + 2 ? place + g.length + g.hold - hero.offsetHeight : g.length);
    follow();
    // Texts only start to fade once the first picture is in place: a reload must not show them leaving
    let ready = requestAnimationFrame(() => { ready = requestAnimationFrame(() => root.classList.add('flight-ready')); });
    watcher.observe(machine);
    addEventListener('resize', resize);
    addEventListener('scroll', follow, { passive: true });
    document.addEventListener('focusin', reveal);

    // Opening the page at #machine: the browser may have scrolled before the flight existed
    const entry = performance.getEntriesByType('navigation')[0];
    const landOnMachine = () => { if (location.hash === '#machine') { scrollTo(0, g.length); render(); } };
    if (!seen && entry?.type === 'navigate') {
      if (document.readyState === 'complete') landOnMachine();
      else addEventListener('load', landOnMachine, { once: true });
    }
    seen = true;

    // Motion turned off while the page is open: give back the page of before, at the same place
    return () => {
      const at = scrollY, length = g.length, end = g.length + g.hold;
      cancelAnimationFrame(ready);
      watcher.disconnect();
      removeEventListener('resize', resize);
      removeEventListener('scroll', follow);
      removeEventListener('load', landOnMachine);
      document.removeEventListener('focusin', reveal);
      root.classList.remove('flight', 'flight-ready', 'flight-gone', 'flight-arrived');
      root.style.removeProperty('--hh');
      root.style.removeProperty('--mh');
      [hero, machine, heroArt, scene].forEach(element => element.removeAttribute('style'));
      light.remove();
      anchor.remove();
      space.remove();
      machine.id = 'machine';
      scrollTo(0, at >= end ? at - end + hero.offsetHeight : at > length / 2 ? hero.offsetHeight : 0);
    };
  });

  // A pointed leaf with its stem and middle vein, so that the outline ones do not read as rings
  const BLADE = '<i><svg viewBox="0 0 26 12"><path d="M4 6C8 0 16 1 25 6C16 11 8 12 4 6Z"/><path d="M0 8L4 6L18 6"/></svg></i>';

  // ---- The life of the machine ----
  // machine.js has already made every change when "canchosen" arrives. What happens here is only
  // seen on the way there: once it is over, or cut short, the page is the one without motion.

  motion.add(NO_PREFERENCE, () => {
    const machine = document.querySelector('.machine');
    const art = machine?.querySelector('.art');
    const tray = art?.querySelector('.machine-tray'), picture = art?.querySelector('img');
    const slots = art ? [...art.querySelectorAll('.can-slot')] : [];
    if (!tray || !slots.length) return;

    const make = (tag, className, props) => Object.assign(document.createElement(tag), { className, ariaHidden: 'true', ...props });

    // The air, all inside the drawing so it stays on the ink: a copy of the machine that only
    // shows while it shakes, a shade behind the cans for the old tube, mist and leaves
    const body = make('img', 'machine-body', { src: picture.getAttribute('src'), alt: '' });
    const air = [make('i', 'machine-dim'), ...[1, 2, 3].map(n => make('i', `mist mist-${n}`))];
    const leaves = [1, 2, 3, 4].map(n => make('i', `leaf leaf-${n}`, { innerHTML: BLADE }));
    picture.after(body, ...air);
    art.append(...leaves);
    tray.querySelectorAll('.tray-can').forEach(can => can.decode().catch(() => {}));

    let fall = null;    // the can on its way down: { can, timeline }
    let leaving = null; // the one before, fading where it was while it goes back to its place
    let onScreen = false;

    const visible = () => onScreen && !document.hidden && machine.style.opacity !== '0'; // 0: the flight hides it

    function shake() {
      art.classList.remove('is-hit');
      void art.offsetWidth; // so that a second hit starts from the beginning
      art.classList.add('is-hit');
    }

    function land() {
      fall?.timeline.kill();
      fall?.can.remove();
      fall = null;
      machine.classList.remove('is-falling');
    }

    // Everything where it belongs, at once
    function rest() {
      land();
      leaving?.remove();
      leaving = null;
      art.classList.remove('is-hit');
      slots.forEach(slot => slot.classList.remove('is-returning'));
    }

    function drop(flavor) {
      const slot = slots.find(element => element.dataset.flavor === flavor);
      const fallen = tray.querySelector(`.tray-can[data-flavor="${flavor}"]`);
      const box = art.getBoundingClientRect(), from = slot.getBoundingClientRect(), to = tray.getBoundingClientRect();

      // Placed and moved in proportions of the drawing and of itself: a resize changes nothing
      const can = make('div', 'fall-can');
      can.style.cssText = `left:${(from.left - box.left) / box.width * 100}%;top:${(from.top - box.top) / box.height * 100}%;width:${from.width / box.width * 100}%;height:${from.height / box.height * 100}%`;
      const plain = make('img', 'fall-plain', { src: slot.querySelector('img').getAttribute('src'), alt: '' });
      const detail = make('img', 'fall-detail', { src: fallen.getAttribute('src'), alt: '' });
      detail.style.filter = getComputedStyle(fallen).filter; // the same light as in the tray
      can.append(plain, detail);
      art.append(can);
      machine.classList.add('is-falling');

      const x = (to.left + to.width / 2 - from.left - from.width / 2) / from.width * 100;
      const y = (to.top + to.height / 2 - from.top - from.height / 2) / from.height * 100;
      const size = to.width * .72 / from.height; // .tray-can is 72cqw long

      const timeline = gsap.timeline({ onComplete: land })
        // It tips forward off its place
        .to(can, { yPercent: 4, rotation: 7, duration: .13, ease: 'power1.in' })
        // and falls: down as gravity pulls, across more gently, turning onto its side
        .addLabel('drop')
        .to(can, { xPercent: x, duration: .36, ease: 'power1.inOut' }, 'drop')
        .to(can, { yPercent: y, duration: .36, ease: 'power2.in' }, 'drop')
        .to(can, { rotation: 97, duration: .36, ease: 'power1.in' }, 'drop')
        .to(can, { scale: size, duration: .36, ease: 'none' }, 'drop')
        // The detailed can takes over while it moves fastest
        .to(detail, { opacity: 1, duration: .1, ease: 'none' }, 'drop+=.14')
        .to(plain, { opacity: 0, duration: .08, ease: 'none' }, 'drop+=.24')
        // The hit, two bounces that die out, one end after the other
        .addLabel('hit', 'drop+=.36')
        .call(shake, null, 'hit')
        .to(can, { yPercent: y - 13, duration: .13, ease: 'power2.out' }, 'hit')
        .to(can, { yPercent: y, duration: .13, ease: 'power2.in' }, 'hit+=.13')
        .to(can, { rotation: 83, duration: .26, ease: 'sine.inOut' }, 'hit')
        .to(can, { yPercent: y - 4, duration: .08, ease: 'power2.out' }, 'hit+=.26')
        .to(can, { yPercent: y, duration: .08, ease: 'power2.in' }, 'hit+=.34')
        .to(can, { rotation: 93, duration: .16, ease: 'sine.inOut' }, 'hit+=.26')
        .to(can, { rotation: 90, duration: .14, ease: 'sine.out' }, 'hit+=.42');
      fall = { can, timeline };
    }

    function chosen({ detail }) {
      // Whatever can is out, in the air or in the tray, is now the one going back
      let old = null;
      if (fall) {
        fall.timeline.kill();
        old = fall.can;
        fall = null;
      }
      rest();
      if (!visible()) return;
      const before = slots.find(element => element.dataset.flavor === detail.previous);
      if (before) {
        if (!old) {
          const lying = tray.querySelector(`.tray-can[data-flavor="${detail.previous}"]`);
          old = lying.cloneNode();
          old.style.filter = getComputedStyle(lying).filter;
          old.removeAttribute('data-flavor'); // machine.js must not take it for a real one
          old.hidden = false;
          tray.append(old);
        } else art.append(old);
        old.classList.add('is-leaving');
        leaving = old;
        before.classList.add('is-returning');
      }
      drop(detail.chosen);
    }

    function ended({ animationName, target }) {
      if (animationName === 'machine-hit') art.classList.remove('is-hit');
      if (animationName === 'can-return') target.parentElement.classList.remove('is-returning');
      if (animationName === 'can-leave') target.remove();
    }

    // The loops only run while the machine can be seen, and a fall nobody sees is already over
    function watch() {
      const still = !visible();
      machine.classList.toggle('is-still', still);
      if (still) rest();
    }

    const sight = new IntersectionObserver(entries => { onScreen = entries.at(-1).isIntersecting; watch(); });
    sight.observe(machine);
    machine.addEventListener('canchosen', chosen);
    art.addEventListener('animationend', ended);
    addEventListener('scroll', watch, { passive: true }); // added after the flight's own, so it reads the new frame
    document.addEventListener('visibilitychange', watch);
    watch();

    return () => {
      rest();
      sight.disconnect();
      machine.removeEventListener('canchosen', chosen);
      art.removeEventListener('animationend', ended);
      removeEventListener('scroll', watch);
      document.removeEventListener('visibilitychange', watch);
      machine.classList.remove('is-still');
      [body, ...air, ...leaves].forEach(element => element.remove());
    };
  });

  // ---- The brand: one screen that changes three times ----
  // The three scenes are stacked and stay in place (motion.css) while the page scrolls under them.
  // Each drawing opens in a circle from its cat, over the one before. The circle follows the scroll;
  // texts and cans come and go on their own time, so they are never left half shown.
  // Moments are in screens of scroll, u, counted from where the stage stops.

  // The cat in walk-1, walk-2 and walk-3, as fractions of each drawing
  const CATS = [{ x: .501, y: .68 }, { x: .5, y: .66 }, { x: .508, y: .7 }];
  // Where each circle starts and ends to open. The first one does it as the section comes into view
  const OPENS = [[-.4, .15], [1.25, 1.75], [2.85, 3.35]];
  // Where each scene is whole. A whole screen each: no jump of Page Down or Space can pass one by.
  // The stage lets go at u = 4.38 (motion.css: the section is 5.38 screens long)
  const WHOLE = [[.18, 1.18], [1.78, 2.78], [3.38, Infinity]];

  let told = false; // true after the first run of the brand, when the visitor's place has to be kept

  motion.add(NO_PREFERENCE, () => {
    const root = document.documentElement;
    const story = document.querySelector('.brand-story');
    const scenes = story ? [...story.querySelectorAll('.brand-scene')] : [];
    if (scenes.length !== CATS.length) return;
    const drawings = scenes.map(scene => scene.querySelector('.scene'));

    // A few leaves in each drawing. They are part of it, so the circle brings them along
    const leaves = drawings.flatMap(drawing => [[21, -4], [27, -19], [24, -11], [33, -1]].map(([seconds, delay], n) => {
      const leaf = Object.assign(document.createElement('i'), { className: `leaf brand-leaf brand-leaf-${n + 1}`, ariaHidden: 'true', innerHTML: BLADE });
      leaf.style.cssText = `animation-duration:${seconds}s;animation-delay:${delay}s`;
      drawing.append(leaf);
      return leaf;
    }));

    // Motion turned on again while reading one of the still scenes: which one is read before the
    // section grows, because the browser moves the scroll while it does
    const still = -story.getBoundingClientRect().top / scenes[0].offsetHeight;
    const reading = told && still > -.2 && still < 2.2 ? Math.round(Math.max(0, still)) : -1;
    told = true;

    root.classList.add('brand-live');

    // Where the visitor was at the last scroll: in u, and how far the next section was from the top
    let g, last = 0, ahead = 0, width = innerWidth;
    const next = story.nextElementSibling;

    const where = () => -story.getBoundingClientRect().top / g.h;

    // The place of each cat is read from the box of its drawing: the crop changes with the screen
    function measure() {
      const h = scenes[0].offsetHeight;
      const cats = scenes.map((scene, i) => {
        const drawing = drawings[i], art = drawing.querySelector('.art');
        const x = art.offsetLeft + CATS[i].x * art.offsetWidth;
        const y = art.offsetTop + CATS[i].y * art.offsetHeight;
        const full = Math.hypot(Math.max(x, drawing.offsetWidth - x), Math.max(y, drawing.offsetHeight - y)) + 2;
        // The first circle is already large when the section shows up: its crown all but touches the
        // machine, so that no band of black opens between the two
        const from = i ? 0 : Math.min(y - .02 * h, full);
        // Leaves stop above the words
        scene.style.setProperty('--fall', `${Math.max(0, scene.querySelector('.copy').offsetTop - 34)}px`);
        return { x, y, from, full };
      });
      g = { h, cats };
    }

    function render() {
      const u = where();
      g.cats.forEach(({ x, y, from, full }, i) => {
        const [start, end] = OPENS[i];
        const open = Math.min(1, Math.max(0, (u - start) / (end - start)));
        drawings[i].style.clipPath = open === 1 ? 'none' : `circle(${from + (full - from) * open}px at ${x}px ${y}px)`;
        scenes[i].classList.toggle('is-told', u >= WHOLE[i][0] && u <= WHOLE[i][1]);
      });
    }

    const follow = () => { last = where(); ahead = next.getBoundingClientRect().top; render(); };

    // A turned phone or a resized window: the same moment of the story stays on the screen
    function resize() {
      const was = last, h = g.h, across = width;
      measure();
      width = innerWidth;
      // Not for the bar of a phone browser, which changes neither the width nor the screen (svh)
      if ((g.h !== h || width !== across) && was > -.75 && was < 5.38) {
        scrollTo(0, scrollY + story.getBoundingClientRect().top + was * g.h);
        last = where();
      }
      render();
    }

    const sight = new IntersectionObserver(entries => story.classList.toggle('is-still', !entries.at(-1).isIntersecting));

    measure();
    follow();
    let ready = requestAnimationFrame(() => { ready = requestAnimationFrame(() => root.classList.add('brand-ready')); });
    sight.observe(story);
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', resize); // after the flight's own, so it has the last word here
    // The words may move when their fonts arrive, and the leaves with them
    let alive = true;
    document.fonts.ready.then(() => { if (alive) { measure(); render(); } });
    if (reading >= 0) scrollTo(0, scrollY + story.getBoundingClientRect().top + WHOLE[reading][0] * g.h);

    // Motion turned off, or off and on at once, while reading this part or further down. It waits
    // for the flight to have moved the page its own way, and then has the last word
    function keep(at, top) {
      if (at < -.2) return;
      if (at >= 4.9) { scrollBy(0, next.getBoundingClientRect().top - top); return; }
      const k = at < 1.5 ? 0 : at < 3.1 ? 1 : 2;
      if (root.classList.contains('brand-live')) scrollTo(0, scrollY + story.getBoundingClientRect().top + WHOLE[k][0] * scenes[0].offsetHeight);
      else scenes[k].scrollIntoView();
    }

    return () => {
      const at = last, top = ahead;
      setTimeout(() => keep(at, top));
      alive = false;
      cancelAnimationFrame(ready);
      sight.disconnect();
      removeEventListener('scroll', follow);
      removeEventListener('resize', resize);
      root.classList.remove('brand-live', 'brand-ready');
      story.classList.remove('is-still');
      leaves.forEach(leaf => leaf.remove());
      scenes.forEach(scene => { scene.classList.remove('is-told'); scene.removeAttribute('style'); });
      drawings.forEach(drawing => drawing.removeAttribute('style'));
    };
  });

  // ---- Ingredients, Cold and The sip ----
  // Each section goes into a track of its own, taller than itself (motion.css), and stays in place
  // while the track passes. The holds are at least a screen long, so Page Down cannot miss them.

  // In screens from where Cold stops: it rests at 3, drops to -4 between these two, and rests again.
  // Cold is 3.7 screens long (motion.css)
  const COOLING = [.85, 1.75];
  // The stream is drawn back to this size from the one style.css gives it (screens 09 and 10)
  const EASED = { wide: 1, upright: 1.05 };

  motion.add(NO_PREFERENCE, () => {
    const sections = ['ingredients', 'cold', 'sip'].map(name => document.querySelector(`main .${name}`));
    if (sections.includes(null)) return;
    const [ingredients, cold, sip] = sections;
    const tracks = sections.map(section => {
      const track = document.createElement('div');
      track.className = `${section.classList.contains('screen') ? section.classList[1] : section.classList[0]}-track`;
      section.before(track);
      track.append(section);
      return track;
    });
    const [ingredientsTrack, coldTrack, sipTrack] = tracks;
    const make = (tag, className, props) => Object.assign(document.createElement(tag), { className, ariaHidden: 'true', ...props });

    // Ingredients: each drawing waits in the dark, and smoke rises from the tea. The rising copies
    // are cut to the smoke alone: the file also holds the top of the plums
    const items = [...ingredients.querySelectorAll('.ingredient')];
    const smoke = ingredients.querySelector('.smoke');
    const rising = make('div', 'smoke-rise');
    if (smoke) {
      for (let i = 0; i < 2; i++) rising.append(make('img', '', { src: smoke.getAttribute('src'), alt: '' }));
      smoke.after(rising);
    }

    // Cold: the number follows the scroll, the frost closes in and the stream eases back
    const value = cold.querySelector('.temperature-value'), minus = cold.querySelector('.temperature-minus');
    const stream = cold.querySelector('.art');
    const frost = make('div', 'frost');
    stream.after(frost);

    // The sip: the name arrives letter by letter and a drop falls from the lip
    const name = sip.querySelector('.sip-name'), lip = sip.querySelector('.lip');
    const drop = make('i', 'point sip-drop', { innerHTML: '<svg viewBox="0 0 10 16"><path d="M5 0C6 5 10 8 10 11a5 5 0 0 1-10 0C0 8 4 5 5 0Z"/></svg>' });
    drop.style.cssText = lip.getAttribute('style');
    lip.after(drop);

    let size = { base: 1, end: 1 }, shown = 3;
    let spot = null; // the section in the middle of the screen, and where its top is
    let place = null; // what the visitor was looking at when they last scrolled, to give it back after a resize
    let put = -9; // the scroll position this code set itself: it says nothing new about the visitor
    let view = { w: innerWidth, h: innerHeight, svh: cold.offsetHeight };
    const others = [...document.querySelectorAll('.flavors, .about, .closing, .site-footer')];
    // What a place is remembered by. The flavor panel is rewritten on every choice, so by its number
    const MARKS = 'h2, h3, p, .ingredient-art, .flavor-picker, .meters, dl';

    function measure() {
      const tall = cold.offsetHeight; // one screen (svh): the bar of a phone browser does not change it
      // Wide screens: Ingredients stops when the three drawings and their words are all in view.
      // Among the places that allow it, one that cuts no line of the heading: all of it in view,
      // only its last line, or none
      const top = ingredients.getBoundingClientRect().top;
      const bottom = Math.max(...items.map(item => item.getBoundingClientRect().bottom - top));
      const title = ingredients.querySelector('h2').getBoundingClientRect();
      const line = parseFloat(getComputedStyle(ingredients.querySelector('h2')).lineHeight) || title.height;
      const least = bottom + 16 - tall, most = Math.max(least, ingredients.offsetHeight - tall);
      const stop = [title.top - top - 8, title.bottom - top - line, title.bottom - top + 2].find(at => at >= least && at <= most) ?? least;
      ingredientsTrack.style.setProperty('--ing-h', `${ingredients.offsetHeight}px`);
      ingredientsTrack.style.setProperty('--ing-top', `${Math.min(0, -stop)}px`);

      stream.style.scale = '';
      size = { base: parseFloat(getComputedStyle(stream).scale) || 1, end: matchMedia('(max-aspect-ratio: 1/1)').matches ? EASED.upright : EASED.wide };

      // The drop falls a little way, and stops short of any words under the lip
      const from = lip.getBoundingClientRect(), art = lip.parentElement;
      let floor = sip.getBoundingClientRect().bottom;
      sip.querySelectorAll('.copy > *').forEach(words => {
        const box = words.getBoundingClientRect();
        if (box.left < from.left + 20 && box.right > from.left - 20) floor = Math.min(floor, box.top);
      });
      const fall = Math.min(art.offsetHeight * .11, floor - from.top - art.offsetWidth * .03 - 8);
      drop.style.setProperty('--fall', `${Math.max(0, fall)}px`);
      drop.style.display = fall > 12 ? '' : 'none';
    }

    // Always a function of the scroll position alone
    function chill() {
      const u = -coldTrack.getBoundingClientRect().top / (cold.offsetHeight || 1);
      const x = Math.min(1, Math.max(0, (u - COOLING[0]) / (COOLING[1] - COOLING[0]))) || 0;
      const settle = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .15) / .6)));
      const degrees = Math.round(3 + 2 * settle - 7 * x);
      if (degrees !== shown) {
        shown = degrees;
        value.textContent = Math.abs(degrees);
        minus.hidden = !(degrees < 0);
      }
      stream.style.scale = size.base + (size.end - size.base) * x;
      frost.style.opacity = x;
      frost.style.transform = `scale(${1.35 - .35 * x})`;
    }

    // A drawing lights up when enough of it is in; it goes dark again only once it is out of sight below.
    // Side by side, the row waits until half of the drawings is in, so that their turns (the delays in
    // motion.css) are seen. Their ink fills the box from a bit over a quarter down, hence the .6
    function light() {
      const enough = matchMedia('(min-aspect-ratio: 101/100)').matches ? .6 : .35;
      items.forEach(item => {
        const box = item.firstElementChild.getBoundingClientRect();
        if (box.top + box.height * enough < innerHeight) item.classList.add('is-lit');
        else if (box.top > innerHeight) item.classList.remove('is-lit');
      });
    }

    // ---- Keeping the place, from Ingredients to the footer (above, the flight and the brand do it) ----

    // Where Ingredients sticks and for how long, on the wide screens where it does
    function stick(section) {
      if (section !== ingredients || getComputedStyle(ingredients).position !== 'sticky') return null;
      return { top: parseFloat(getComputedStyle(ingredients).top) || 0, track: ingredientsTrack.getBoundingClientRect().top, length: ingredientsTrack.offsetHeight - ingredients.offsetHeight };
    }

    // The section in the middle of the screen and, in it, the heading nearest the middle; with no
    // heading in sight the first line that starts on the screen; with neither, the point in the middle
    function find() {
      if (!spot) return null;
      const { section, top } = spot, middle = innerHeight / 2;
      // Cold and The sip: the moment of their hold
      if (section === cold || section === sip) return { section, u: -section.parentElement.getBoundingClientRect().top / (section.offsetHeight || 1) };
      const inSight = [...section.querySelectorAll(MARKS)]
        .map((element, n) => ({ element, n, top: element.getBoundingClientRect().top }))
        .filter(mark => mark.top >= 0 && mark.top < innerHeight * .8);
      const off = mark => Math.abs(mark.top - middle);
      const mark = inSight.filter(({ element }) => element.matches('h2, h3')).sort((a, b) => off(a) - off(b))[0]
        ?? inSight.sort((a, b) => a.top - b.top)[0];
      const found = mark ? { section, n: mark.n, at: mark.top / innerHeight } : { section, n: -1, at: (middle - top) / section.offsetHeight };
      const held = stick(section);
      if (held && Math.abs(top - held.top) < 1) found.stuck = (held.top - held.track) / held.length;
      return found;
    }

    // The same thing, at the same height of the screen
    function back({ section, u, n, at, stuck }) {
      if (u !== undefined) { scrollTo(0, scrollY + section.parentElement.getBoundingClientRect().top + u * section.offsetHeight); return; }
      const box = section.getBoundingClientRect(), mark = section.querySelectorAll(MARKS)[n];
      // Where the top of the section has to be
      const top = mark ? at * innerHeight - (mark.getBoundingClientRect().top - box.top) : innerHeight / 2 - at * box.height;
      const held = stick(section);
      if (!held) { scrollBy(0, box.top - top); return; }
      // A sticking section: a held moment stays held; otherwise, past its stop the hold has to be added
      const start = scrollY + held.track;
      scrollTo(0, stuck !== undefined ? start - held.top + stuck * held.length : start - top + (top < held.top ? held.length : 0));
    }

    function follow() {
      const middle = innerHeight / 2;
      spot = null;
      [...sections, ...others].forEach(section => {
        const box = section.getBoundingClientRect();
        if (box.top <= middle && box.bottom > middle) spot = { section, top: box.top };
      });
      // A new place only when the visitor moves, never from a window that is changing size. So a
      // phone turned and turned back returns to the very same spot
      if (innerWidth === view.w && innerHeight === view.h && Math.abs(scrollY - put) > 2) {
        put = -9;
        place = find();
      }
      chill();
      light();
    }

    // A turned phone or a resized window: the same part of the page stays on the screen
    function resize() {
      // The bar of a phone browser changes the height of the window and nothing else: leave the page be
      const bar = innerWidth === view.w && cold.offsetHeight === view.svh;
      measure();
      view = { w: innerWidth, h: innerHeight, svh: cold.offsetHeight };
      if (!bar) {
        if (place) back(place);
        put = scrollY;
      }
      follow();
    }

    // The letters run on their own time once any of the name is in sight, so they are never left
    // half way; out of sight it waits to arrive again. The split is undone as soon as they land
    let split = null, arriving = null;
    function wait() {
      arriving?.kill();
      split?.revert();
      arriving = split = null;
      name.classList.add('is-waiting');
    }
    function arrive() {
      if (!name.classList.contains('is-waiting')) return;
      name.classList.remove('is-waiting');
      if (!window.SplitText) return;
      split = new SplitText(name, { type: 'chars' }); // keeps the whole word for screen readers
      arriving = gsap.from(split.chars, { opacity: 0, yPercent: 30, duration: .35, stagger: .09, delay: .1, ease: 'power2.out', onComplete: () => { split.revert(); split = null; } });
    }

    const reader = new IntersectionObserver(entries => entries.at(-1).isIntersecting ? arrive() : wait());
    // Loops only run while their section can be seen
    const sight = new IntersectionObserver(entries => entries.forEach(entry => entry.target.classList.toggle('is-still', !entry.isIntersecting)));

    wait();
    measure();
    follow();
    let ready = requestAnimationFrame(() => { ready = requestAnimationFrame(() => ingredients.classList.add('is-ready')); });
    ingredients.classList.add('is-dimmed');
    reader.observe(name);
    [ingredients, sip].forEach(section => sight.observe(section));
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', resize); // after the flight's and the brand's, so it has the last word here
    let alive = true;
    document.fonts.ready.then(() => { if (alive) { measure(); follow(); } });

    return () => {
      // Motion turned off: whatever section was being read stays under the eyes. After the others
      const was = spot;
      if (was) setTimeout(() => scrollBy(0, was.section.getBoundingClientRect().top - was.top));
      alive = false;
      cancelAnimationFrame(ready);
      reader.disconnect();
      sight.disconnect();
      removeEventListener('scroll', follow);
      removeEventListener('resize', resize);
      wait();
      name.classList.remove('is-waiting');
      ingredients.classList.remove('is-dimmed', 'is-ready', 'is-still');
      sip.classList.remove('is-still');
      items.forEach(item => item.classList.remove('is-lit'));
      [rising, frost, drop].forEach(element => element.remove());
      stream.removeAttribute('style');
      value.textContent = 3;
      minus.hidden = true;
      tracks.forEach(track => track.replaceWith(track.firstElementChild));
    };
  });
})();
