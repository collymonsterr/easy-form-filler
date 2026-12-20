// Click into any box and the empty boxes I have details for in that form get filled.
// Nothing is filled until I click, and hidden boxes are never filled.

const AUTOCOMPLETE = {
  'name': 'full', 'given-name': 'first', 'family-name': 'last', 'email': 'email',
  'tel': 'phone', 'tel-national': 'phone', 'street-address': 'street',
  'address-line1': 'line1', 'address-line2': 'line2', 'address-level2': 'city',
  'address-level1': 'county', 'postal-code': 'postcode',
  'country': 'country', 'country-name': 'country',
};

// Boxes that look similar but must be left alone.
const SKIP = /\b(card|cc|cvv|cvc|iban|sort code|account (number|name)|password|passcode|otp|verification|search|coupon|promo|voucher|gift|friend|referr?al|company|business|organi[sz]ation|employer|user ?name|nick ?name|display name|middle|maiden|pet|event|file|project|product|domain|ip address|web ?(site|address)|url|subject|message|comments?|captcha|fax|ext(ension)?|birth|dob)\b/;

// Checked in order, so the specific ones come first.
const RULES = [
  ['email', /\be ?mails?\b/],
  ['postcode', /\b(eir ?code|post(al)? ?code|zip( ?code)?|postal)\b/],
  ['phone', /\b(tele?phone|phone|mobile|cell|tel)\b/],
  ['first', /\b(first ?name|given ?name|fore ?name|f ?name)\b/],
  ['last', /\b(last ?name|family ?name|sur ?name|l ?name)\b/],
  ['line2', /\b(address ?(line ?)?(2|two)|line ?(2|two)|street ?2|apartment|apt|suite|flat)\b/],
  ['line1', /\b(address ?(line ?)?(1|one)|line ?(1|one)|street ?1|street( address)?)\b/],
  ['city', /\b(city|town|locality|suburb)\b/],
  ['county', /\b(county|state|province|region)\b/],
  ['country', /\bcountry\b/],
  ['street', /\baddress\b/],
  ['full', /\b(full ?name|your name|contact name|customer name|name)\b/],
];

const COUNTRY_ALIASES = [
  ['united kingdom', 'uk', 'gb', 'gbr', 'great britain', 'england', 'scotland', 'wales', 'northern ireland'],
  ['united states', 'united states of america', 'usa', 'us'],
  ['ireland', 'republic of ireland', 'ie', 'irl'],
];

const FIELDS = 'input, select, textarea';

const editedByMe = new WeakSet(); // I typed here, so leave it alone

// "shippingFirst_name" -> "shipping first name"
const words = (s) => (s || '')
  .replace(/([a-z])([A-Z])/g, '$1 $2')
  .replace(/([a-zA-Z])(\d)/g, '$1 $2')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function labelText(el) {
  const root = el.getRootNode();
  const byId = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean)
    .map((id) => root.getElementById?.(id)?.textContent);
  const labels = [...(el.labels || [])].map((label) => {
    const copy = label.cloneNode(true);
    copy.querySelectorAll('select, textarea, script, style').forEach((n) => n.remove());
    return copy.textContent;
  });
  return [...labels, ...byId].join(' ');
}

// Many older forms never connect the label to the box, so read the words just before it.
function nearbyText(el) {
  let node = el;
  for (let level = 0; level < 4; level++) {
    for (let before = node.previousSibling; before; before = before.previousSibling) {
      if (/^(SCRIPT|STYLE|BR)$/.test(before.nodeName) || before.nodeType === Node.COMMENT_NODE) continue;
      const text = before.textContent.trim();
      const isElement = before.nodeType === Node.ELEMENT_NODE;
      if (isElement && (before.matches(FIELDS) || before.querySelector(FIELDS))) return '';
      if (isElement && before.control && before.control !== el) return '';
      if (text) return text.length <= 40 ? text : '';
    }
    node = node.parentElement;
    // Stop once this part of the page holds other boxes too.
    if (!node || node.matches('tr, form, fieldset, body') || node.querySelectorAll(FIELDS).length > 1) return '';
  }
  return '';
}

// Birth dates come as one box, or as separate day, month and year boxes or drop-downs.
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september',
  'october', 'november', 'december'];
const BIRTH_WORDS = /\b(birth ?date|birth ?day|birth|dob|born)\b/;
const NOT_MY_BIRTH = /\b(place|country|city|town|certificate|child|children|baby|spouse|partner|pet)\b/;

function identifyBirth(el) {
  if (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !['text', 'tel', 'number', 'date'].includes(el.type))) return null;
  const auto = /\bbday(-day|-month|-year)?\b/.exec((el.getAttribute('autocomplete') || '').toLowerCase());
  if (auto) return { '-day': 'birthDay', '-month': 'birthMonth', '-year': 'birthYear' }[auto[1]] || 'birth';

  const own = words([labelText(el) || nearbyText(el), el.getAttribute('aria-label'), el.placeholder, el.name, el.id].join(' '));
  if (NOT_MY_BIRTH.test(own)) return null;
  let aboutBirth = BIRTH_WORDS.test(own);
  // "Date of birth" is often written once, above a set of up to three boxes.
  let node = el.parentElement;
  for (let level = 0; !aboutBirth && node && level < 5; level++, node = node.parentElement) {
    if (node.matches('form, body') || [...node.querySelectorAll(FIELDS)].filter((f) => f.type !== 'hidden').length > 3) break;
    const text = words(node.textContent.slice(0, 2000));
    if (NOT_MY_BIRTH.test(text)) return null;
    aboutBirth = BIRTH_WORDS.test(text);
  }
  if (!aboutBirth) return null;
  if (el.type === 'date') return 'birth';

  if (el.tagName === 'SELECT') {
    const texts = [...el.options].map((o) => words(o.text));
    if (texts.filter((t) => /^(19|20)\d\d$/.test(t)).length > 15) return 'birthYear';
    if (texts.some((t) => t === '31')) return 'birthDay';
    if (texts.some((t) => /^(dec|december|12)\b/.test(t))) return 'birthMonth';
    return null;
  }
  const parts = [['birthDay', /\b(day|dd)\b/], ['birthMonth', /\b(month|mm)\b/], ['birthYear', /\b(year|yy|yyyy)\b/]]
    .filter(([, pattern]) => pattern.test(own));
  if (parts.length === 1) return parts[0][0];
  return BIRTH_WORDS.test(own) ? 'birth' : null;
}

function birthValue(kind, el, birth) {
  const two = (n) => String(n).padStart(2, '0');
  const { day, month, year } = birth;
  if (el.tagName === 'SELECT') {
    const name = MONTHS[month - 1];
    const wanted = { birthDay: [day], birthMonth: [name, name.slice(0, 3), month], birthYear: [year] }[kind].map(String);
    const same = (text) => wanted.includes(words(text).replace(/^0/, ''));
    const options = [...el.options].filter((o) => !o.disabled);
    // Go by what's shown; the hidden values sometimes count months from 0.
    return (options.find((o) => same(o.text)) || options.find((o) => words(o.text).split(' ').some(same)))?.value;
  }
  if (kind === 'birthDay') return two(day);
  if (kind === 'birthMonth') return two(month);
  if (kind === 'birthYear') return el.maxLength === 2 ? two(year % 100) : String(year);
  if (el.type === 'date') return `${year}-${two(month)}-${two(day)}`;
  // Day first, unless the box says otherwise.
  const hint = [el.placeholder, labelText(el) || nearbyText(el), el.title].join(' ').toLowerCase();
  const format = /\b(dd?|mm?|yyyy|yy)([\/.\- ]+)(dd?|mm?)\2(dd?|yyyy|yy)\b/.exec(hint);
  if (!format) return `${two(day)}/${two(month)}/${year}`;
  const piece = (code) => ({ d: two(day), m: two(month), y: code === 'yy' ? two(year % 100) : String(year) }[code[0]]);
  return [format[1], format[3], format[4]].map(piece).join(format[2]);
}

function identify(el) {
  if (!el.matches?.('input, select, textarea')) return null;
  if (el.disabled || el.readOnly) return null;
  const birth = identifyBirth(el);
  if (birth) return birth;
  if (el.tagName === 'INPUT' && !['text', 'email', 'tel'].includes(el.type)) return null;

  const tokens = (el.getAttribute('autocomplete') || '').toLowerCase().split(/\s+/);
  const known = tokens.map((t) => AUTOCOMPLETE[t]).find(Boolean);
  if (known) return known;
  if (tokens.some((t) => /^(cc-|tel-|honorific-|additional-name|nickname|address-line3|address-level[34]|one-time-code|new-password|current-password|bday|organization)/.test(t))) return null;

  // What a person would read first, then the code names behind the box.
  // An example like "name@example.com" means email, not name.
  const hint = el.placeholder?.includes('@') ? 'email' : el.placeholder;
  const label = words(labelText(el)) || words(el.getAttribute('aria-label')) || words(hint);
  const clues = [label || nearbyText(el), el.getAttribute('aria-label'), hint, el.name, el.id]
    .map(words).filter(Boolean);
  for (const clue of clues) {
    if (/\be ?mail\b.*\buser ?name\b|\buser ?name\b.*\be ?mail\b/.test(clue)) return 'email';
    if (SKIP.test(clue)) return null;
    if (el.type === 'email') return 'email';
    if (clue.length > 80) continue;
    const rule = RULES.find(([, pattern]) => pattern.test(clue));
    if (rule) return rule[0];
  }
  if (el.type === 'email') return 'email';
  return el.type === 'tel' ? 'phone' : null;
}

function isVisible(el) {
  const box = el.getBoundingClientRect();
  if (box.width < 8 || box.height < 8) return false;
  if (box.right + scrollX <= 0 || box.bottom + scrollY <= 0) return false;
  return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}

function valueFor(kind, el, details, kindsPresent) {
  const join = (parts, sep) => parts.filter(Boolean).join(sep);
  if (kind.startsWith('birth')) return details.birth && birthValue(kind, el, details.birth);
  if (kind === 'full') {
    // A plain "Name" box next to a "Last name" box means first name.
    return kindsPresent.has('last') && !kindsPresent.has('first')
      ? details.first : join([details.first, details.last], ' ');
  }
  if (kind === 'street') {
    if (!kindsPresent.has('city') && !kindsPresent.has('postcode')) {
      return join([details.line1, details.line2, details.city, details.county, details.postcode],
        el.tagName === 'TEXTAREA' ? '\n' : ', ');
    }
    return kindsPresent.has('line2') ? details.line1
      : join([details.line1, details.line2], el.tagName === 'TEXTAREA' ? '\n' : ', ');
  }
  if (kind === 'phone' && details.phone) {
    const compact = details.phone.replace(/[^\d+]/g, '');
    const tooLong = el.maxLength > 0 && details.phone.length > el.maxLength;
    const wrongFormat = el.pattern && !new RegExp(`^(?:${el.pattern})$`).test(details.phone);
    return tooLong || wrongFormat ? compact : details.phone;
  }
  return details[kind];
}

function setValue(el, value, exact = false) {
  if (exact) {
    putValue(el, value);
    return true;
  }
  if (el.tagName === 'SELECT') {
    const wanted = words(value);
    const group = COUNTRY_ALIASES.find((g) => g.includes(wanted)) || [wanted];
    // "Co. Wexford" and "County Wexford" both count as "Wexford".
    const plain = (text) => words(text).replace(/^(co|county) /, '');
    const names = [wanted, ...group].map(plain);
    const option = names.map((n) => [...el.options]
      .find((o) => !o.disabled && (plain(o.text) === n || plain(o.value) === n))).find(Boolean);
    if (!option) return false;
    value = option.value;
  } else if (el.maxLength > 0 && value.length > el.maxLength) {
    return false; // Better empty than cut short.
  }
  putValue(el, value);
  return true;
}

function clearValue(el) {
  putValue(el, el.tagName === 'SELECT' ? el.options[0]?.value ?? '' : '');
}

// Set it the way the browser does, so modern sites notice the change.
function putValue(el, value) {
  const proto = { INPUT: HTMLInputElement, SELECT: HTMLSelectElement, TEXTAREA: HTMLTextAreaElement }[el.tagName];
  Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  el.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
}

// A dropdown is "empty" if it is still on whatever the page started with.
function isEmpty(el) {
  if (el.tagName !== 'SELECT') return !el.value.trim();
  const initial = [...el.options].findIndex((o) => o.defaultSelected);
  return el.selectedIndex <= 0 || el.selectedIndex === initial;
}

// Which email, phone and address this page is using. 0 is the default.
let chosen = {};
let chosenFor = '';

const filledEntries = (list) => list.filter(({ name, ...rest }) => Object.values(rest).some(Boolean));

function detailsFor(profile, picks) {
  const pick = (list) => {
    const entries = filledEntries(profile[list]);
    return entries[picks[list] || 0] || entries[0] || {};
  };
  return {
    ...pick('addresses'), first: profile.first, last: profile.last, birth: birthDate(profile.birth),
    email: pick('emails').value, phone: pick('phones').value,
  };
}

const identifyAll = (fields) => fields.filter(isVisible)
  .map((el) => [el, identify(el)]).filter(([, kind]) => kind);

// how: 'click' (I clicked a box) or 'button' (Fill this page now)
async function fill(fields, how) {
  const profile = await loadProfile();
  if (!profile) return;
  if (chosenFor !== location.pathname) { // a new page goes back to the defaults
    chosen = {};
    chosenFor = location.pathname;
  }
  const details = detailsFor(profile, chosen);
  const found = identifyAll(fields);
  const kindsPresent = new Set(found.map(([, kind]) => kind));
  for (const [el, kind] of found) {
    if (!isEmpty(el)) continue;
    if (how !== 'button' && editedByMe.has(el)) continue;
    const value = valueFor(kind, el, details, kindsPresent);
    if (value) setValue(el, value, kind.startsWith('birth'));
  }
}

// A box I have no details for, such as Title or Company, can still set off the rest of its form.
function isOrdinaryBox(el) {
  if (!el.matches?.(FIELDS) || /^(password|search|checkbox|radio|button|submit|reset|file|image)$/.test(el.type)) return false;
  return !/\bsearch\b/.test(words([el.name, el.id, el.placeholder, el.getAttribute('aria-label'), labelText(el)].join(' ')));
}

async function onEnter(event) {
  const el = event.composedPath()[0];
  // Ignore boxes the page selected by itself; wait for a real click or key press.
  if (!event.isTrusted || !navigator.userActivation.isActive) return;
  const known = identify(el);
  if (!known && !isOrdinaryBox(el)) return;
  const fields = el.form
    ? [...el.form.elements]
    : [...el.getRootNode().querySelectorAll(FIELDS)].filter((f) => !f.form);
  // It has to look like a form about me, not a stray box.
  if (!known && new Set(identifyAll(fields).map(([, kind]) => kind)).size < 2) return;
  await fill(fields, 'click');
  showSwapper(el, fields);
}

document.addEventListener('focusin', onEnter, true);
// Also on click, for boxes where the page had already placed the cursor.
document.addEventListener('click', onEnter, true);

function everyField(root) {
  return [...root.querySelectorAll('*')].flatMap((el) => [
    ...(el.matches(FIELDS) ? [el] : []),
    ...(el.shadowRoot ? everyField(el.shadowRoot) : []),
  ]);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message === 'fill') fill(everyField(document), 'button');
});

for (const type of ['input', 'change']) {
  document.addEventListener(type, (event) => {
    if (event.isTrusted) editedByMe.add(event.composedPath()[0]);
  }, true);
}
