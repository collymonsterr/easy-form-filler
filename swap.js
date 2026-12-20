// With more than one email, phone or address saved, a small icon appears on the corner of
// that box. Clicking the icon lists the others. Nothing opens until then, so it stays
// out of the way of the browser's own suggestions.

const LISTS = { email: 'emails', phone: 'phones' };
for (const part of ['street', ...ADDRESS_PARTS]) LISTS[part] = 'addresses';

let swapper = null; // { el, host, open, stop }

function closeSwapper() {
  if (!swapper) return;
  const { host, stop } = swapper;
  swapper = null;
  stop.abort();
  host.remove();
}

const simplify = (s) => (s || '').toLowerCase().replace(/[^a-z0-9@]/g, '');

// The boxes that make up one address. A form can hold two (delivery and billing),
// so a new address starts whenever a part comes round again.
function addressBlock(el, found) {
  let block = [];
  let seen = new Set();
  for (const [field, kind] of found) {
    if (LISTS[kind] !== 'addresses') continue;
    const part = kind === 'street' ? 'line1' : kind;
    if (seen.has(part)) {
      if (block.some(([f]) => f === el)) return block;
      block = [];
      seen = new Set();
    }
    seen.add(part);
    block.push([field, kind]);
  }
  return block;
}

function swap(el, list, index, profile, found) {
  const kindsPresent = new Set(found.map(([, kind]) => kind));
  const details = detailsFor(profile, { ...chosen, [list]: index });
  let targets = [[el, identify(el)]];
  if (list === 'addresses') targets = addressBlock(el, found);
  // A "confirm email" box has to match, so it changes too.
  if (list === 'emails') {
    const before = el.value;
    targets = found.filter(([f, kind]) => f === el || (kind === 'email' && before && f.value === before));
  }
  chosen[list] = index;
  for (const [field, kind] of targets) {
    const value = valueFor(kind, field, details, kindsPresent);
    if (!value && kind === 'country') continue;
    editedByMe.delete(field);
    // Clear anything that doesn't fit, so two addresses never get mixed.
    if (!value || !setValue(field, value)) clearValue(field);
  }
}

const SWAPPER_STYLE = `
  .icon { display: block; width: 20px; height: 20px; padding: 0; border: 0; background: none; cursor: pointer; }
  .icon svg { display: block; width: 20px; height: 20px; }
  .list { box-sizing: border-box; width: 100%; max-height: 240px; overflow: auto; padding: 4px; background: #fff;
          border: 1px solid #999; border-radius: 8px; box-shadow: 0 4px 14px rgba(0,0,0,.2); }
  .list button { display: flex; justify-content: space-between; gap: 12px; width: 100%; padding: 8px; border: 0;
          border-radius: 5px; background: none; color: #222; font: 14px system-ui; text-align: left; cursor: pointer; }
  .list button:hover, .list button:focus { background: #e6eefb; outline: none; }
  .list span { color: #555; font-size: 12px; white-space: nowrap; }`;
const SWAPPER_ICON = `<svg viewBox="0 0 128 128" aria-hidden="true"><rect x="4" y="4" width="120" height="120" rx="28"
  fill="#1a5fd0" stroke="#fff" stroke-width="8"/><path d="M30 50 64 84 98 50" fill="none" stroke="#fff"
  stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const NOUNS = { emails: 'email', phones: 'phone', addresses: 'address' };

async function showSwapper(el, fields) {
  const kind = identify(el);
  const list = LISTS[kind];
  if (!list || el.tagName === 'SELECT') return;
  const profile = await loadProfile();
  const options = profile ? filledEntries(profile[list]) : [];
  if (options.length < 2) return;
  if (swapper?.el === el || el.getRootNode().activeElement !== el) return;
  closeSwapper();

  const host = document.createElement('form-filler-menu');
  host.style.cssText = 'all:initial !important;display:block !important;position:fixed !important;margin:0 !important;z-index:2147483647 !important';
  host.popover = 'manual';
  // Closed, so the website can't read the choices that aren't picked.
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = SWAPPER_STYLE;
  const icon = document.createElement('button');
  icon.type = 'button';
  icon.className = 'icon';
  icon.title = `Use a different ${NOUNS[list]}`;
  icon.setAttribute('aria-label', icon.title);
  icon.innerHTML = SWAPPER_ICON;
  shadow.append(style, icon);
  // Keep the cursor in the box, and don't let the page think I clicked away.
  host.addEventListener('mousedown', (event) => event.preventDefault());
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
    host.addEventListener(type, (event) => event.stopPropagation());
  }
  (el.closest('dialog[open]') || document.documentElement).append(host);
  host.showPopover();

  const stop = new AbortController();
  const on = { capture: true, signal: stop.signal };
  const mine = { el, host, open: false, stop };
  swapper = mine;

  const place = () => {
    const rect = el.getBoundingClientRect();
    if (!el.isConnected || rect.bottom < 0 || rect.top > innerHeight) return closeSwapper();
    const set = (name, px) => host.style.setProperty(name, `${px}px`, 'important');
    if (!mine.open) { // on the box's top right corner
      set('left', Math.min(rect.right - 10, innerWidth - 20));
      set('top', Math.max(0, rect.top - 10));
      return;
    }
    const width = Math.min(Math.max(rect.width, 260), innerWidth - 8);
    set('width', width);
    const below = rect.bottom + 4 + host.offsetHeight <= innerHeight || rect.top < host.offsetHeight + 4;
    set('left', Math.max(4, Math.min(rect.left, innerWidth - width - 4)));
    set('top', below ? rect.bottom + 4 : rect.top - host.offsetHeight - 4);
  };

  const pick = (index) => {
    const found = identifyAll(fields);
    closeSwapper();
    swap(el, list, index, profile, found);
    el.focus();
  };

  const openList = () => {
    const kindsPresent = new Set(identifyAll(fields).map(([, k]) => k));
    const box = document.createElement('div');
    box.className = 'list';
    let current = null;
    const buttons = options.map((entry, i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = list === 'addresses'
        ? [entry.line1, entry.city, entry.postcode].filter(Boolean).join(', ') || entry.country
        : entry.value;
      const value = valueFor(kind, el, detailsFor(profile, { [list]: i }), kindsPresent);
      const inUse = el.value && simplify(value) === simplify(el.value);
      if (inUse) current ??= button;
      const tag = document.createElement('span');
      tag.textContent = (i === 0 ? 'Main' : '') + (inUse ? ' ✓' : '');
      button.append(tag);
      button.addEventListener('click', (event) => event.isTrusted && pick(i));
      return button;
    });
    box.append(...buttons);
    box.addEventListener('keydown', (event) => {
      const move = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!move) return;
      event.preventDefault();
      const from = buttons.indexOf(shadow.activeElement);
      buttons[(from + move + buttons.length) % buttons.length].focus();
    });
    mine.open = true;
    icon.remove();
    shadow.append(box);
    place();
    // Moving the cursor here also closes the browser's own suggestions.
    (current || buttons[0]).focus({ preventScroll: true });
  };

  icon.addEventListener('click', (event) => event.isTrusted && openList());
  place();
  addEventListener('scroll', place, on);
  addEventListener('resize', place, on);
  el.addEventListener('blur', () => mine.open || closeSwapper(), on);
  addEventListener('pointerdown', (event) => event.composedPath().includes(host) || closeSwapper(), on);
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !mine.open) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeSwapper();
    el.focus();
  }, on);
}
