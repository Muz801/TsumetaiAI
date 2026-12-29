// Motion. The page is complete without this file: it only runs with GSAP and when motion is welcome.
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  // Hidden starts are written at once. By default they wait for the next frame, and ScrollTrigger measures
  // the page before it: the words of the last section lost theirs
  gsap.defaults({ lazy: false });
  const motion = gsap.matchMedia();
  const NO_PREFERENCE = '(prefers-reduced-motion: no-preference)';

  // ---- The air ----
  // Pieces and loops for any section. The loops start paused: each section runs its own on screen.

  const piece = (className, html = '') => Object.assign(document.createElement('i'), { className, ariaHidden: 'true', innerHTML: html });
  // A pointed leaf, fuller on one side, with its stem and middle vein
  const BLADE = '<i><svg viewBox="0 0 26 14"><path d="M3 8C5 3 12 -1 25 4C22 11 11 16 3 8Z"/><path d="M0 11C5 7 12 6 20 5"/></svg></i>';

  // A run of random steps that ends where it began, so that it can repeat without a jump
  function flicker(light) {
    const { random } = gsap.utils, first = random(.55, 1), loop = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'none' } });
    loop.fromTo(light, { opacity: first }, { opacity: random(.55, 1), duration: random(.18, .8) });
    for (let i = 0; i < 30; i++) loop.to(light, { opacity: i < 29 ? random(.55, 1) : first, duration: random(.18, .8) });
    return loop;
  }

  // Back and forth, `percent` of its width to each side; a negative one starts the other way
  const drift = (layer, percent, seconds) => gsap.fromTo(layer, { xPercent: -percent }, { xPercent: percent, duration: seconds, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true });

  // Falls all the height of its box while it drifts left the width of it (motion.css), turning.
  // The first takes 9 seconds and each next one 1.7 more. They start spread along the way.
  // `leaf` may be several, falling as one; `fades` is for those that end in the middle of the air
  function falling(leaf, n, fades) {
    const duration = 9 + 1.7 * n, turn = n % 2 ? -1 : 1, all = [leaf].flat();
    const loop = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'none', duration } })
      .fromTo(all, { xPercent: 0, yPercent: -5 }, { xPercent: -100, yPercent: 102 }, 0)
      .fromTo(all.map(one => one.firstElementChild), { rotation: 40 * n }, { rotation: 40 * n + turn * 500 }, 0);
    if (fades) loop.fromTo(all, { opacity: 1 }, { opacity: 0, duration: duration * .18 }, duration * .82);
    return loop.progress((.15 + n * .37) % 1);
  }

  // Lit eyes. GSAP takes over the "translate" that centers them, so its -50% are said here too
  const pulse = eye => gsap.fromTo(eye, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 1, opacity: .7 }, { scale: 1.45, opacity: 1, duration: 1.1, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true });

  const whileSeen = (section, loops, start = 'top bottom') => ScrollTrigger.create({
    trigger: section, start, end: 'bottom top',
    onToggle: self => loops.forEach(loop => loop.paused(!self.isActive)),
  });

  // ---- Shared by the sections ----

  // The scrub takes half a second to catch up. After a jump made here it has to be there at once
  function settle() {
    ScrollTrigger.update();
    ScrollTrigger.getAll().filter(trigger => trigger.vars.scrub).forEach(trigger => trigger.getTween()?.progress(1));
  }

  // The inline styles of before, to give them back when motion is turned off
  function keepStyles(elements) {
    const before = elements.map(element => element.getAttribute('style'));
    return () => elements.forEach((element, i) => before[i] === null ? element.removeAttribute('style') : element.setAttribute('style', before[i]));
  }

  // The drawing of a section, larger while it comes in (its point of origin is in motion.css)
  const easeBack = (section, scale, end) => gsap.fromTo(section.querySelectorAll('.art'), { scale }, { scale: 1, ease: 'none', scrollTrigger: { trigger: section, start: 'top bottom', end, scrub: .5 } });

  // ---- The sticky sections ----
  // Lengths in screens. Moments of a section go from 0 to 1 while its screen is in place.

  const SCREENS = 2.3;  // of scroll in the opening with the screen in place. It is one more: 3.3
  const SWAP = .42;     // under full light the hero gives way to the machine
  const USABLE = .66;   // the words of the machine can be read, so its controls answer
  const STOP = .85;     // in the rest at the end, where #machine lands (.machine-stop in motion.css)
  const BRAND = 3.3;    // the same for the brand, 4.3 long
  const SCENES = [0, .34, .67, 1]; // where each of its scenes starts, and the end
  const COLD = 1.3;     // and for Cold, 2.3 long

  // ---- The place of the visitor, for the whole page ----
  // It survives a turned phone, a resized window, and motion turned off or on with the page open.

  const find = name => document.querySelector(name);
  const live = () => find('.opening').classList.contains('is-live');

  // Parts on a sticky screen: the section they are in, the screens of it from which each is the one
  // seen (-.5 is half a screen before it), and those where it is whole, with its words
  const HOLDS = [
    ['.hero', '.opening', -.5, 0], ['.machine', '.opening', SWAP * SCREENS, STOP * SCREENS],
    ['.scene-1', '.brand-story', -.5, .12 * BRAND], ['.scene-2', '.brand-story', SCENES[1] * BRAND, .52 * BRAND], ['.scene-3', '.brand-story', SCENES[2] * BRAND, .88 * BRAND],
    ['.cold', '.cold-track', -.5, 0],
  ];
  const PARTS = ['.hero', '.machine', '.scene-1', '.scene-2', '.scene-3', '.ingredients', '.cold', '.sip', '.flavors', '.about', '.closing', '.site-footer'];
  // Longer parts change shape with the window, so in them the place is the piece nearest the middle
  const MARKS = 'h2, h3, p, li, .ingredient-art, .flavor-picker';

  let seen = false; // true after the first run
  let tall;         // the height of a screen in svh: the bar of a phone browser does not change it
  let place;        // where the visitor last went
  let put = -9;     // the scroll set by back(), which says nothing new about the visitor
  let view;         // the window that `place` was seen in

  // The machine may be taller than a small screen, and grow there when a can is chosen
  function fit() {
    tall = find('.hero').offsetHeight;
    find('.opening').style.setProperty('--mh', `${find('.machine').offsetHeight}px`);
  }

  function look() {
    const middle = innerHeight / 2, box = name => find(name).getBoundingClientRect();
    const held = live() && HOLDS.findLast(([, block, start]) => box(block).bottom > middle && -box(block).top / tall >= start);
    const wide = innerWidth;
    if (held) return { wide, name: held[0], screens: -box(held[1]).top / tall };
    const name = PARTS.findLast(part => box(part).top <= middle) ?? '.hero', { top, height } = box(name);
    if (find(name).matches('.screen')) return { wide, name, at: (middle - top) / height };
    // At its very start, where its link lands, the piece is the part itself: no mark has the number -1
    if (Math.abs(top) < innerHeight * .1) return { wide, name, n: -1, at: top / innerHeight };
    // By their place in the layout: some may be on their way up
    const tops = [...find(name).querySelectorAll(MARKS)].map(mark => mark.offsetTop - scrollY);
    const n = tops.reduce((best, top, i) => Math.abs(top - middle) < Math.abs(tops[best] - middle) ? i : best, 0);
    return { wide, name, n, at: tops[n] / innerHeight, inside: top <= 0 };
  }

  function back({ name, screens, n, at, inside }) {
    const part = find(name), hold = live() && HOLDS.find(([held]) => held === name), box = part.getBoundingClientRect();
    if (hold) scrollBy(0, find(hold[1]).getBoundingClientRect().top + (screens ?? hold[3]) * tall);
    else if (screens !== undefined) part.scrollIntoView();
    else if (n === undefined) scrollBy(0, box.top + at * box.height - innerHeight / 2);
    else scrollTo(0, (part.querySelectorAll(MARKS)[n] ?? part).offsetTop - at * innerHeight);
    // Shorter now, it could leave the one before on the screen
    if (inside && part.getBoundingClientRect().top > 0) part.scrollIntoView();
    put = scrollY;
  }

  // The place is only taken from the visitor's own scroll, never from a window that is changing
  // size. So a phone turned and turned back returns to the very same spot, also after a small nudge
  // in between: in the turned window it takes a quarter of a screen to be somewhere else
  function follow() {
    if (innerWidth !== view.w || innerHeight !== view.h || Math.abs(scrollY - put) <= (place.wide === innerWidth ? 2 : tall / 4)) return;
    put = -9;
    place = look();
  }

  function resize() {
    const bar = innerWidth === view.w && find('.hero').offsetHeight === tall;
    view = { w: innerWidth, h: innerHeight };
    if (bar) return;
    fit();
    back(place);
    ScrollTrigger.refresh();
    settle();
  }

  // To the target of a link
  function land(id) {
    document.getElementById(id)?.scrollIntoView();
    settle();
  }

  // Added before the sections, so that it looks before any of them changes, both ways
  motion.add(NO_PREFERENCE, () => {
    // In a timeout: ScrollTrigger puts back the scroll it knew right after the change
    const keep = () => { const was = look(); setTimeout(() => { back(was); settle(); }); };
    if (seen) keep();
    // Opened at a link: the browser may have scrolled before the sections had their length
    else if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'navigate') addEventListener('load', () => land(location.hash.slice(1)), { once: true });
    seen = true;
    fit();
    view = { w: innerWidth, h: innerHeight };
    place = look();
    // The page changes its length when the fonts arrive, or a can makes the machine taller: measure again
    let long = 0;
    const watcher = new ResizeObserver(() => {
      fit();
      if (Math.abs(document.body.offsetHeight - long) <= 1) return;
      long = document.body.offsetHeight;
      ScrollTrigger.refresh();
    });
    [document.body, find('.machine')].forEach(element => watcher.observe(element));
    addEventListener('scroll', follow, { passive: true });
    addEventListener('resize', resize);
    return () => {
      watcher.disconnect();
      removeEventListener('scroll', follow);
      removeEventListener('resize', resize);
      keep();
    };
  });

  // ---- The opening: into the moon and out at the machine ----
  // Hero, machine and light share one sticky screen (motion.css).

  motion.add(NO_PREFERENCE, () => {
    const opening = document.querySelector('.opening');
    const [hero, machine, flash] = ['.hero', '.machine', '.flash'].map(name => opening?.querySelector(name));
    if (!hero || !machine || !flash) return;
    const heroArt = hero.querySelector('.art'), heroCopy = hero.querySelector('.copy');
    const art = machine.querySelector('.art'), copy = machine.querySelector('.copy');
    const picture = art.querySelector('img'), glow = art.querySelector('.window-glow'), glowStyle = glow.style.cssText;
    const slots = [...art.querySelectorAll('.can-slot')], cans = [...art.querySelectorAll('.tray-can')];

    // A sticky section cannot be the target of a link: this stands where the machine is whole
    const stop = piece('machine-stop');
    machine.before(stop);
    machine.removeAttribute('id');
    stop.id = 'machine';

    const ground = piece('ground-light'), mists = piece('mists', '<i></i><i></i>');
    const leaves = Array.from({ length: 5 }, () => piece('fall', BLADE));
    picture.after(ground);
    art.append(...leaves);
    machine.querySelector('.scene').after(mists);
    const shaken = [picture, glow, ground, art.querySelector('.machine-window'), art.querySelector('.machine-tray')];

    opening.classList.add('is-live');

    // How far the moon is from the window of the machine: each drawing has its own crop. It is the
    // middle of the window, not of its light, which is centered at 73% 42%
    const from = { x: .662, y: .313 }, to = { x: .727, y: .41 };
    const moveX = () => art.offsetLeft + to.x * art.offsetWidth - heroArt.offsetLeft - from.x * heroArt.offsetWidth;
    const moveY = () => art.offsetTop + to.y * art.offsetHeight - heroArt.offsetTop - from.y * heroArt.offsetHeight;

    const trip = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: opening, start: 0, end: () => SCREENS * tall, scrub: .5, invalidateOnRefresh: true,
        // A control that is about to vanish cannot keep the focus
        onUpdate: self => { if (self.progress < USABLE && machine.contains(document.activeElement)) document.activeElement.blur(); },
      },
    })
      .fromTo(heroCopy, { y: 0, opacity: 1 }, { y: -70, opacity: 0, duration: .16 }, .02)
      .fromTo(heroArt, { x: 0, y: 0, scale: 1 }, { x: moveX, y: moveY, scale: 4.2, duration: SWAP, ease: 'power2.in' }, 0)
      .fromTo(flash, { opacity: 0 }, { opacity: 1, duration: .13, ease: 'power1.in' }, .29)
      .set(hero, { opacity: 0 }, SWAP)
      .set(machine, { opacity: 1 }, SWAP)
      .fromTo(art, { scale: 3 }, { scale: 1, duration: .3, ease: 'power2.out' }, SWAP)
      .fromTo(flash, { opacity: 1 }, { opacity: 0, duration: .17, immediateRender: false }, .43)
      .fromTo(copy, { opacity: 0 }, { opacity: 1, duration: .1 }, .58)
      .set(machine, { pointerEvents: 'auto' }, USABLE)
      .set({}, {}, 1);
    const trigger = trip.scrollTrigger;

    const loops = [flicker(glow), flicker(ground), drift(mists.firstElementChild, 9, 17), drift(mists.lastElementChild, -7, 23), ...leaves.map(falling)];
    whileSeen(opening, loops, () => SWAP * SCREENS * tall);

    // ---- Choosing a can ----
    // machine.js has already made every change when "canchosen" arrives. This only plays the way
    // there: once it is over, or cut short by another choice, the page is the one without motion.

    let fall = null;

    function rest() {
      fall?.kill();
      fall = null;
      gsap.set([...slots, ...cans, ...slots.map(slot => slot.firstElementChild)], { clearProps: 'transform,opacity,visibility' });
      gsap.set(shaken, { clearProps: 'transform' }); // the lights keep their opacity: they are flickering
    }

    function chosen({ detail }) {
      rest();
      const of = (list, flavor) => list.find(element => element.dataset.flavor === flavor);
      const slot = of(slots, detail.chosen), before = of(slots, detail.previous), can = of(cans, detail.chosen);
      const image = slot.firstElementChild, choice = machine.querySelector('.machine-choice');

      gsap.set(image, { visibility: 'visible' }); // .is-out hides it, and it has yet to fall
      gsap.set(can, { opacity: 0 });
      fall = gsap.timeline({ defaults: { ease: 'none' }, onComplete: rest })
        .to(image, { yPercent: 125, rotation: [-9, 6, 9][slots.indexOf(slot)], duration: .42, ease: 'power2.in' }, 0)
        // GSAP takes over the "translate" that centers the light, so its -50% are said here too
        .fromTo(glow, { xPercent: -50, yPercent: -50, x: 0, y: 0, scale: 1 }, { scale: 1.25, duration: .12, repeat: 1, yoyo: true }, 0)
        .fromTo([...choice.children], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .07, ease: 'power3.out' }, .3)
        .set(image, { visibility: 'hidden' }, .42)
        .fromTo(shaken, { x: 0 }, { x: 5, duration: .05, repeat: 5, yoyo: true }, .42)
        .set(can, { opacity: 1 }, .5)
        // -50 is lying in the middle of the tray: it enters from 80% of its length above
        .fromTo(can, { xPercent: -50, yPercent: -130, x: 0, y: 0, rotation: 40 }, { yPercent: -50, rotation: 90, duration: .55, ease: 'bounce.out' }, .5)
        .fromTo(choice.querySelectorAll('.on'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: .25, stagger: .03, ease: 'power2.out' }, .6);
      if (before) fall.fromTo(before, { opacity: 0, scale: .86 }, { opacity: 1, scale: 1, duration: .45, ease: 'power2.out' }, .1);
    }

    // ---- Keeping the visitor oriented ----

    // Tab reaches the controls of the machine while it cannot be seen yet: go to where it can
    function reveal({ target }) {
      if (!machine.contains(target) || trigger.progress >= USABLE) return;
      setTimeout(() => { land('machine'); target.scrollIntoView({ block: 'nearest' }); });
    }

    machine.addEventListener('canchosen', chosen);
    document.addEventListener('focusin', reveal);

    // Motion turned off while the page is open: give back the still page
    return () => {
      rest();
      [...loops, trip].forEach(loop => loop.kill());
      machine.removeEventListener('canchosen', chosen);
      document.removeEventListener('focusin', reveal);
      [stop, ground, mists, ...leaves].forEach(element => element.remove());
      [opening, hero, machine, flash, heroArt, art, heroCopy, copy, glow].forEach(element => { element.style.cssText = element === glow ? glowStyle : ''; });
      opening.classList.remove('is-live');
      machine.id = 'machine';
    };
  });

  // ---- The brand: one screen that changes three times ----
  // The three scenes share one sticky screen (motion.css), each over the one before. All that
  // changes with the scroll is here, from 0 to 1. Only the first scene arrives by itself.

  const SHUT = 'circle(0% at 52% 58%)', OPEN = 'circle(130% at 52% 58%)';

  motion.add(NO_PREFERENCE, () => {
    const story = document.querySelector('.brand-story');
    const scenes = story ? [...story.querySelectorAll('.brand-scene')] : [];
    if (scenes.length !== 3) return;
    const each = name => scenes.map(scene => scene.querySelector(name));
    const drawings = each('.art'), cans = each('.big-can'), copies = each('.copy'), headings = each('h2'), texts = each('.copy p');
    const eyes = [...story.querySelectorAll('.eye')], lanterns = [...story.querySelectorAll('.lantern')];
    const restore = keepStyles([...scenes, ...drawings, ...cans, ...copies, ...headings, ...texts, ...eyes, ...lanterns]);

    // SplitText gives the title the whole sentence as its label, and hides the words from screen readers
    const splits = window.SplitText ? headings.map(heading => SplitText.create(heading, { type: 'words' })) : [];
    const words = headings.map((heading, i) => splits[i]?.words ?? [heading]);

    // The same air in the three scenes, moved as one, so it does not jump when the drawing changes
    const mists = scenes.map(() => piece('mists', '<i></i><i></i>'));
    const leaves = scenes.map(() => Array.from({ length: 7 }, () => piece('fall', BLADE)));
    drawings.forEach((drawing, i) => { drawing.after(...leaves[i]); cans[i].after(mists[i]); });

    story.classList.add('is-live');

    // The drawings under a closed circle would load when it opens: they are asked for before
    const pictures = [...story.querySelectorAll('img')];
    ScrollTrigger.create({
      trigger: story, start: () => `top bottom+=${2 * tall}`, once: true,
      onEnter: () => pictures.forEach(picture => { picture.loading = 'eager'; picture.decode().catch(() => {}); }),
    });

    const trip = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: story, start: 'top top', end: () => `+=${BRAND * tall}`, scrub: .5 },
    });

    scenes.forEach((scene, i) => {
      const S = SCENES[i], E = SCENES[i + 1], lean = i === 1 ? -1 : 1; // the second can leans left
      if (i) {
        trip.fromTo(scene, { clipPath: SHUT }, { clipPath: OPEN, duration: .13, ease: 'power2.in' }, S - .06)
          .fromTo(drawings[i], { scale: 1.16 }, { scale: 1, duration: .16, ease: 'power2.out' }, S - .06)
          .fromTo(drawings[i], { scale: 1 }, { scale: 1.16, duration: E - S - (i === 1 ? .02 : .1), immediateRender: false }, S + .1)
          .fromTo(words[i], { y: 60, rotation: 6, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: .05, stagger: .008, ease: 'power3.out' }, S + .05)
          .fromTo(texts[i], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: i === 1 ? .02 : .05 }, S + .1)
          .fromTo(cans[i], { yPercent: 135, rotation: 26 * lean }, { yPercent: 0, rotation: 7 * lean, duration: .11, ease: 'power3.out' }, S + .03);
      } else trip.fromTo(drawings[i], { scale: 1 }, { scale: 1.16, duration: .42 }, 0);
      const settled = i ? S + .14 : 0;
      trip.fromTo(cans[i], { yPercent: 0, rotation: 7 * lean }, { yPercent: -7, rotation: 2 * lean, duration: E - settled, immediateRender: !i }, settled);
      // The second scene is the shortest: its text arrives sooner (above) and its copy leaves later and
      // faster, so that there is time to read it. It is gone before the next circle opens, at E - .06
      const [before, lasts] = i ? [.1, .0246] : [.13, .06];
      if (i < 2) trip.fromTo(copies[i], { y: 0, opacity: 1 }, { y: -60, opacity: 0, duration: lasts }, E - before);
    });
    trip.set({}, {}, 1);

    // The first scene arrives once, on its own time. Passed by quickly, it ends out of sight
    gsap.timeline({ scrollTrigger: { trigger: story, start: 'top 45%' } })
      .fromTo(cans[0], { y: 420 }, { y: 0, duration: 1, ease: 'back.out(1.2)' }, 0)
      .fromTo([...words[0], texts[0]], { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .07, ease: 'power3.out' }, 0);

    whileSeen(story, [
      ...eyes.map(pulse), ...lanterns.map(flicker),
      drift(mists.map(layers => layers.firstElementChild), 10, 15), drift(mists.map(layers => layers.lastElementChild), -8, 21),
      ...leaves[0].map((_, n) => falling(leaves.map(group => group[n]), n, true)),
    ]);

    return () => {
      splits.forEach(split => split.revert());
      [...mists, ...leaves.flat()].forEach(element => element.remove());
      story.classList.remove('is-live');
      restore();
    };
  });

  // ---- Ingredients: not pinned ----
  // Everything arrives once, on its own time, and stays.

  motion.add(NO_PREFERENCE, () => {
    const section = document.querySelector('.ingredients');
    if (!section) return;
    const title = section.querySelector('h2'), smoke = section.querySelector('.smoke'), items = [...section.querySelectorAll('.ingredient')];
    const parts = items.map(item => ({ drawing: item.querySelector('.ingredient-art > img'), words: [...item.querySelectorAll('h3, p')] }));
    const restore = keepStyles([title, smoke, ...parts.flatMap(({ drawing, words }) => [drawing, ...words])]);
    section.classList.add('is-live');

    gsap.fromTo(title, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: section, start: 'top 70%' } });

    // Side by side the three reach the line together, and each waits for the one before
    const waits = [];
    items.forEach((item, n) => {
      const { drawing, words } = parts[n];
      const light = gsap.timeline({ paused: true })
        .fromTo(drawing, { opacity: .12 }, { opacity: 1, duration: .9, ease: 'power2.inOut' }, 0)
        .fromTo(words, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .1, ease: 'power3.out' }, .3);
      ScrollTrigger.create({
        trigger: item, start: 'top 62%', once: true,
        onEnter: () => waits.push(gsap.delayedCall(items[1].offsetTop === items[0].offsetTop ? n * .45 : 0, () => light.play())),
      });
    });

    whileSeen(section, [gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'none' } })
      .fromTo(smoke, { xPercent: -2, yPercent: 7, scale: .94 }, { xPercent: 4, yPercent: -9, scale: 1.12, duration: 6 }, 0)
      .fromTo(smoke, { opacity: 0 }, { opacity: .85, duration: 2.4, ease: 'sine.out' }, 0)
      .to(smoke, { opacity: 0, duration: 2.6, ease: 'sine.in' }, 3.4)]);

    return () => {
      waits.forEach(wait => wait.kill());
      section.classList.remove('is-live');
      restore();
    };
  });

  // ---- Cold: the number drops while the frost closes in ----
  // The section stays in place inside a track taller than itself (motion.css), made here.

  motion.add(NO_PREFERENCE, () => {
    const cold = document.querySelector('.cold');
    if (!cold) return;
    const value = cold.querySelector('.temperature-value'), minus = cold.querySelector('.temperature-minus');
    const water = cold.querySelector('.water'), eyes = [...cold.querySelectorAll('.eye')], lantern = cold.querySelector('.lantern');
    const restore = keepStyles([water, lantern, ...eyes]);
    const track = Object.assign(document.createElement('div'), { className: 'cold-track' }), frost = piece('frost');
    cold.before(track);
    track.append(cold);
    cold.querySelector('.scene').after(frost);

    const sky = { degrees: 3 };
    function read() {
      const degrees = Math.round(sky.degrees);
      value.textContent = Math.abs(degrees);
      minus.hidden = degrees >= 0;
    }
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: track, start: 'top top', end: () => `+=${COLD * tall}`, scrub: .5 } })
      .fromTo(cold.querySelector('.art'), { scale: 1.2 }, { scale: 1, duration: .9 }, 0)
      .fromTo(frost, { opacity: 0 }, { opacity: 1, duration: .8 }, 0)
      .fromTo(sky, { degrees: 3 }, { degrees: -4, duration: .7, onUpdate: read }, .1)
      .set({}, {}, 1);

    whileSeen(track, [
      ...eyes.map(pulse), flicker(lantern),
      gsap.fromTo(water, { xPercent: -.7, opacity: .15 }, { xPercent: .7, opacity: .6, duration: 1.7, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true }),
    ]);

    return () => {
      frost.remove();
      track.replaceWith(cold);
      value.textContent = 3;
      minus.hidden = true;
      restore();
    };
  });

  // ---- The sip: not pinned ----

  motion.add(NO_PREFERENCE, () => {
    const sip = document.querySelector('.sip');
    if (!sip) return;
    const name = sip.querySelector('.sip-name'), text = sip.querySelector('.copy p'), lip = sip.querySelector('.lip');

    // The way down is a box of its own, as tall as the fall (motion.css): the drop goes with it. The dark
    // fade of the scene covers the drawing, so the drop has a layer over it: an empty box like the one of
    // the drawing, with the same zoom, that keeps it on the lip
    const layer = piece('art drop-layer'), way = piece('point drop-way', '<i class="sip-drop"><svg viewBox="0 0 10 17"><path d="M5 0C6 5.500 10 8.500 10 12a5 5 0 0 1-10 0C0 8.500 4 5.500 5 0Z"/></svg></i>'), drop = way.firstElementChild;
    way.style.cssText = lip.getAttribute('style');
    layer.append(way);
    lip.parentElement.after(layer);
    easeBack(sip, 1.14, 'top top');

    // The name keeps its letters, with the whole word as its label. A paragraph cannot have a label,
    // so the text is joined again as soon as it has arrived
    const letters = window.SplitText?.create(name, { type: 'chars' }), words = window.SplitText?.create(text, { type: 'words', aria: 'none' });
    gsap.timeline({ scrollTrigger: { trigger: sip, start: 'top 35%' }, onComplete: () => words?.revert() })
      .fromTo(letters?.chars ?? name, { yPercent: 70, rotation: 10, opacity: 0 }, { yPercent: 0, rotation: 0, opacity: 1, duration: .7, stagger: .05, ease: 'back.out(1.7)' }, 0)
      .fromTo(words?.words ?? text, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: .35, stagger: .035 }, .5);

    whileSeen(sip, [gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.4 })
      .fromTo(drop, { scale: .3, opacity: 1 }, { scale: 1, opacity: 1, duration: .9 }, 0)
      .fromTo(way, { yPercent: 0 }, { yPercent: 100, duration: .75, ease: 'power2.in' }, .9)
      .to(drop, { opacity: 0, duration: .1, ease: 'none' }, 1.55)]);

    return () => {
      [letters, words].forEach(split => split?.revert());
      layer.remove();
    };
  });

  // ---- Flavors ----
  // The cans grow with the CSS "scale" and its transition, which GSAP would take over with any
  // transform. So here it moves two variables, and motion.css turns them into "translate" and "rotate".

  motion.add(NO_PREFERENCE, () => {
    const section = document.querySelector('.flavors');
    if (!section) return;
    const picker = section.querySelector('.flavor-picker'), panel = section.querySelector('.flavor-panel'), cans = [...picker.querySelectorAll('img')];
    const restore = keepStyles(cans);

    const arrival = gsap.timeline({ scrollTrigger: { trigger: picker, start: 'top 78%' } })
      .fromTo(cans, { '--rise': '130px', '--tilt': n => `${[-8, 0, 8][n]}deg` }, { '--rise': '0px', '--tilt': '0deg', duration: .9, stagger: .1, ease: 'back.out(1.4)' });

    // flavors.js has already made the change. A new choice finishes at once what was moving
    let reply = null;
    const finish = () => reply?.progress(1).kill();
    function chosen({ detail }) {
      arrival.progress(1);
      finish();
      reply = gsap.timeline()
        .fromTo(picker.querySelector(`[data-flavor='${detail.chosen}'] img`), { '--tilt': '-5deg' }, { '--tilt': '0deg', duration: .9, ease: 'elastic.out(1.1, .3)' }, 0)
        .fromTo([...panel.children], { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .05, ease: 'power3.out' }, 0)
        .fromTo(panel.querySelectorAll('.on'), { scaleX: 0, transformOrigin: '0 50%' }, { scaleX: 1, duration: .3, stagger: .04, ease: 'power2.out' }, .2);
    }
    section.addEventListener('flavorchosen', chosen);

    return () => {
      section.removeEventListener('flavorchosen', chosen);
      finish();
      restore();
    };
  });

  // ---- About us and the closing ----

  motion.add(NO_PREFERENCE, () => {
    const about = document.querySelector('.about'), closing = document.querySelector('.closing');
    if (!about || !closing) return;
    const lanterns = [...about.querySelectorAll('.lantern')], words = [...about.querySelector('.copy').children];
    const restore = keepStyles([...lanterns, ...words]);

    easeBack(about, 1.12, 'top top');
    easeBack(closing, 1.15, 'bottom bottom');
    gsap.fromTo(words, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: .7, stagger: .12, ease: 'power3.out', scrollTrigger: { trigger: about, start: 'top 45%' } });

    // The eyes of this cat stay as they are: lit and still
    const mists = piece('mists', '<i></i>');
    about.querySelector('.scene').after(mists);
    whileSeen(about, [drift(mists.firstElementChild, 9, 18), ...lanterns.map(flicker)]);

    return () => {
      mists.remove();
      restore();
    };
  });
})();
