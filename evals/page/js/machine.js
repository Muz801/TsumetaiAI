// The only state is .machine[data-chosen]. Every change also sends "canchosen" with { chosen, previous }.
const machine = $('.machine');

function dispense(flavor) {
  const previous = machine.dataset.chosen || '';
  if (previous === flavor.id) return;
  machine.dataset.chosen = flavor.id;
  machine.dataset.previous = previous;
  machine.querySelectorAll('[data-flavor]').forEach(element => {
    const chosen = element.dataset.flavor === flavor.id;
    if (element.matches('.tray-can')) element.hidden = !chosen;
    else element.ariaPressed = chosen;
    if (element.matches('.can-slot') && (chosen || flavor !== FLAVORS[0])) element.classList.toggle('is-out', chosen);
  });
  $('.machine-choice').innerHTML = `<h3>${flavor.name}</h3>
    <p class="flavor-use">${flavor.use}</p>
    <p>${flavor.mix}. ${flavor.line.replace(/ (?=\S+$)/, '&nbsp;')}</p>
    <ul class="meters">${meters(flavor)}</ul>`;
  machine.dispatchEvent(new CustomEvent('canchosen', { detail: { chosen: flavor.id, previous } }));
}

// Once the machine is off screen its controls let go too: Space would press one and jump back
new IntersectionObserver(entries => {
  if (!entries.at(-1).isIntersecting && machine.contains(document.activeElement)) document.activeElement.blur();
}, { rootMargin: '-1px' }).observe(machine);

FLAVORS.forEach((flavor, i) => {
  const can = add($('.machine-window'), 'button', { type: 'button', className: `can-slot slot-${i}`, ariaLabel: flavor.name });
  add(can, 'img', { src: `img/slot-${i}.webp`, alt: '' });
  const button = add($('.flavor-buttons'), 'button', { type: 'button', className: 'flavor-button', textContent: flavor.name });
  const fallen = add($('.machine-tray'), 'img', { className: 'tray-can', src: `img/can-${flavor.id}.webp`, alt: '', hidden: true });
  [can, button, fallen].forEach(element => element.dataset.flavor = flavor.id);
  [can, button].forEach(element => {
    element.ariaPressed = false;
    element.onclick = event => {
      dispense(flavor);
      // A mouse press keeps no focus, so Space goes on scrolling. Tab still continues from here
      if (event.detail) return element.blur();
      // From the keyboard the focus may have left the machine half on screen
      scrollBy(0, machine.getBoundingClientRect().top);
      $('.machine-choice').scrollIntoView({ block: 'nearest' });
    };
  });
});
