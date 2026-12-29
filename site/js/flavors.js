const FLAVORS = [
  { id: 'full-moon', name: 'Full Moon', use: 'For falling asleep', mix: 'Black grape and a pinch of salt', line: 'Dark, soft and in no hurry.',
    text: 'The one that sends you to bed. Black grape, a little salt and the quietest bubbles of the three. Drink it slowly, turn off the lamp and let the moon finish the job.',
    meters: { Sweet: 2, Sour: 1, Fizz: 1 }, hour: 'Half an hour before bed', goes: 'A heavy blanket' },
  { id: 'cat-eyes', name: 'Cat Eyes', use: 'For staying focused', mix: 'Blackberry and lime', line: 'Sharp, sour and right on target.',
    text: 'The one for when it has to get done tonight. Lime cuts through first, with the hardest bubbles of the three. Then the blackberry settles, and so do you.',
    meters: { Sweet: 2, Sour: 5, Fizz: 5 }, hour: '11 pm, with the work half done', goes: 'One open tab' },
  { id: 'stray-light', name: 'Stray Light', use: 'For more energy', mix: 'Plum and smoked black tea', line: 'Ripe fruit with a smoky kick.',
    text: 'The one that gets you moving. Ripe plum up front, strong black tea underneath, and a thread of smoke that stays after the can is empty.',
    meters: { Sweet: 3, Sour: 3, Fizz: 4 }, hour: '2 am, when the night is just starting', goes: 'Loud music' },
];

const $ = selector => document.querySelector(selector);

function add(parent, tag, props) {
  const element = Object.assign(document.createElement(tag), props);
  parent.append(element);
  return element;
}

const meters = flavor => Object.entries(flavor.meters).map(([label, value]) =>
  `<li><span>${label}</span><span class="meter" role="img" aria-label="${value} of 5">${[1, 2, 3, 4, 5].map(n => `<i${n <= value ? ' class="on"' : ''}></i>`).join('')}</span></li>`).join('');

const reading = flavor => `<h3>${flavor.name}</h3>
  <p class="flavor-use">${flavor.use}</p>
  <p class="flavor-mix">${flavor.mix}</p>
  <p>${flavor.text}</p>
  <ul class="meters">${meters(flavor)}</ul>
  <dl><dt>Best hour</dt><dd>${flavor.hour}</dd><dt>Goes with</dt><dd>${flavor.goes}</dd></dl>`;

function choose(flavor) {
  $('.flavor-panel').innerHTML = reading(flavor);
  document.querySelectorAll('.flavor-pick').forEach(b => b.setAttribute('aria-pressed', b.dataset.flavor === flavor.id));
}

// The panel keeps the height of the longest flavor, so the page does not jump. A throwaway copy measures them.
function reserve() {
  const panel = $('.flavor-panel'), copy = panel.cloneNode();
  copy.removeAttribute('aria-live');
  copy.style.cssText = `position:absolute;visibility:hidden;width:${panel.offsetWidth}px`;
  panel.after(copy);
  panel.style.minHeight = `${Math.ceil(Math.max(...FLAVORS.map(flavor => { copy.innerHTML = reading(flavor); return copy.getBoundingClientRect().height; })))}px`;
  copy.remove();
}

FLAVORS.forEach(flavor => {
  const pick = add($('.flavor-picker'), 'button', { type: 'button', className: 'flavor-pick' });
  add(pick, 'img', { src: `img/can-${flavor.id}.webp`, width: 377, height: 899, alt: '', loading: 'lazy' });
  add(pick, 'span', { textContent: flavor.name });
  pick.dataset.flavor = flavor.id;
  // Every choice of the visitor sends "flavorchosen" with { chosen, previous }. The first one, below, does not
  pick.onclick = () => {
    const previous = $('.flavor-pick[aria-pressed=true]').dataset.flavor;
    if (previous === flavor.id) return;
    choose(flavor);
    $('.flavors').dispatchEvent(new CustomEvent('flavorchosen', { detail: { chosen: flavor.id, previous } }));
  };
});

choose(FLAVORS[1]);
reserve();
document.fonts.ready.then(reserve);
addEventListener('resize', reserve);
