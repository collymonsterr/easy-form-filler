// Click any box and the empty boxes I have details for in that form get filled.
// Nothing is filled until I click, other forms are left alone, and hidden boxes are never filled.

const AUTOCOMPLETE = {
  'name': 'full', 'given-name': 'first', 'family-name': 'last', 'email': 'email',
  'tel': 'phone', 'tel-national': 'phone', 'tel-country-code': 'dial', 'street-address': 'street',
  'address-line1': 'line1', 'address-line2': 'line2', 'address-level2': 'city',
  'address-level1': 'county', 'postal-code': 'postcode',
  'country': 'country', 'country-name': 'country',
};

// Boxes that look similar but must be left alone.
const SKIP = /\b(card|cc|cvv|cvc|iban|sort code|account (number|name)|password|passcode|otp|verification|search|coupon|promo|voucher|gift|friend|referr?al|company|business|organi[sz]ation|employer|user ?name|nick ?name|display name|middle|maiden|pet|event|file|project|product|domain|ip address|web ?(site|address)|url|subject|message|comments?|captcha|fax|ext(ension)?|birth|dob)\b/;

// Checked in order, so the specific ones come first.
const RULES = [
  ['email', /\be ?mails?\b/],
  ['postcode', /\b(eir ?code|post(al)? ?code|zip( ?code)?|pin ?code|postal)\b/],
  ['phone', /\b(tele?phone|phone|mobile|cell|tel)\b/],
  ['first', /\b(first ?name|given ?name|fore ?name|f ?name)\b/],
  ['last', /\b(last ?name|family ?name|sur ?name|l ?name)\b/],
  ['line2', /\b(address ?(line ?)?(2|two)|line ?(2|two)|street ?2|apartment|apt|suite|flat)\b/],
  ['line1', /\b(address ?(line ?)?(1|one)|line ?(1|one)|street ?1|street( address)?)\b/],
  ['city', /\b(city|town|locality|suburb|municipality)\b/],
  ['county', /\b(county|state|province|region|prefecture|emirate|canton|territory)\b/],
  ['country', /\bcountry\b/],
  ['street', /\baddress\b/],
  ['full', /\b(full ?name|your name|contact name|customer name|name)\b/],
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

// The country code of a phone number can have its own box, usually a drop-down like "+44".
const DIAL_WORDS = /\b(dial(l?ing)? code|(country )?calling code|phone (country( code)?|prefix)|country (phone|dial(l?ing)?) (code|prefix))\b/;

function optionDial(option) {
  const shown = /\+\s?(\d[\d -]*)/.exec(`${option.text} ${option.value}`)?.[1] || /^(00)?(\d{1,4})$/.exec(option.value)?.[2];
  return digitsOf(shown);
}

function optionCountry(option) {
  return [option.text, option.value].map((s) => findCountry(s.replace(/[\d+]/g, ''))).find(Boolean);
}

function isDialBox(el) {
  if (el.tagName === 'SELECT') {
    const withCode = [...el.options].filter((o) => /\+\s?\d/.test(`${o.text} ${o.value}`)
      && COUNTRIES.some((c) => c.dial && (c.dial === optionDial(o) || /^1\d{3}$/.test(optionDial(o)))));
    if (withCode.length && withCode.length >= el.options.length / 2) return true;
  }
  const own = [labelText(el) || nearbyText(el), el.getAttribute('aria-label'), el.name, el.id].map(words);
  if (own.some((clue) => DIAL_WORDS.test(clue))) return true;
  // A plain "Country code" means the phone's, if there's a phone box and no countries to pick from.
  if (!own.some((clue) => /^country code$/.test(clue))) return false;
  if (el.tagName === 'SELECT') return [...el.options].some((o) => optionDial(o));
  return [...(el.form || el.getRootNode()).querySelectorAll('input')]
    .some((f) => f !== el && (f.type === 'tel' || /\b(tele?phone|phone|mobile)\b/.test(words(`${labelText(f)} ${f.name} ${f.id}`))));
}

function identify(el) {
  if (!el.matches?.('input, select, textarea')) return null;
  if (el.disabled || el.readOnly) return null;
  const birth = identifyBirth(el);
  if (birth) return birth;
  if (el.tagName === 'INPUT' && !['text', 'email', 'tel'].includes(el.type)) return null;

  const tokens = (el.getAttribute('autocomplete') || '').toLowerCase().split(/\s+/);
  const known = tokens.map((t) => AUTOCOMPLETE[t]).find(Boolean);
  if (known) return known === 'country' && isDialBox(el) ? 'dial' : known;
  if (tokens.some((t) => /^(cc-|tel-|honorific-|additional-name|nickname|address-line3|address-level[34]|one-time-code|new-password|current-password|bday|organization)/.test(t))) return null;

  if (isDialBox(el)) return 'dial';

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
  const { scrollX, scrollY } = el.ownerDocument.defaultView;
  if (box.right + scrollX <= 0 || box.bottom + scrollY <= 0) return false;
  return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}

// isVisible is enough to work out what a form asks for. Before anything goes into a box, canSee
// also makes sure it isn't hidden by a trick: I must be able to see it now, or by scrolling down.
const parentOf = (el) => el.assignedSlot || el.parentElement || el.getRootNode().host;

function alphaOf(color) {
  const alpha = /\/\s*([\d.]+)(%?)\s*\)$/.exec(color) || /^rgba\(.*,\s*([\d.]+)(%?)\)$/.exec(color);
  return alpha ? alpha[1] / (alpha[2] ? 100 : 1) : 1;
}

function isFaint(el) {
  const style = getComputedStyle(el);
  if (alphaOf(style.webkitTextFillColor) < 0.2 || parseFloat(style.fontSize) < 5) return true;
  let opacity = 1;
  for (let node = el; node; node = parentOf(node)) {
    const { opacity: own, filter } = getComputedStyle(node);
    opacity *= own * (/opacity\(([\d.]+)\)/.exec(filter)?.[1] ?? 1);
  }
  return opacity < 0.2;
}

// A label sitting on top of its box, as some designs have, doesn't hide it.
function isLabelOver(top, el) {
  const label = top.closest('label');
  return label?.control === el && !top.contains(el)
    && [top, label].every((part) => alphaOf(getComputedStyle(part).backgroundColor) < 0.2);
}

// What's on top at points spread over the box. 'off' means none of it is on the screen.
// "el" can be a frame in the page around this one, so use its own window.
function whatShows(el) {
  const { innerWidth, innerHeight } = el.ownerDocument.defaultView;
  const box = el.getBoundingClientRect();
  const root = el.getRootNode();
  const scrollers = [];
  for (let node = parentOf(el); node; node = parentOf(node)) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY) && !node.matches('html, body')) scrollers.push(node.getBoundingClientRect());
  }
  const tops = [0.05, 0.3, 0.5, 0.7, 0.95].flatMap((x) => [0.25, 0.5, 0.75].map((y) => [box.left + box.width * x, box.top + box.height * y]))
    .filter(([x, y]) => x >= 0 && y >= 0 && x < innerWidth && y < innerHeight
      && scrollers.every((part) => x >= part.left && x < part.right && y >= part.top && y < part.bottom))
    .map(([x, y]) => root.elementFromPoint(x, y));
  if (!tops.length) return 'off';
  const mine = tops.filter((top) => top && (el.contains(top) || isLabelOver(top, el)));
  if (mine.length >= tops.length / 4) return 'shown';
  // A sticky header or cookie bar only covers it until I scroll.
  const spare = el.ownerDocument.documentElement.scrollHeight - innerHeight;
  const underBar = tops.filter((top) => !mine.includes(top)).every((top) => {
    for (let node = top; node; node = parentOf(node)) {
      if (/fixed|sticky/.test(getComputedStyle(node).position)) return !node.contains(el) && node.offsetHeight <= Math.min(spare, innerHeight / 2);
    }
    return false;
  });
  return underBar ? 'off' : 'covered';
}

// Whether scrolling down, in the page or in a scrolling part of it, would bring the box into view.
function canScrollTo(el) {
  const { body, documentElement: page, defaultView: { innerWidth, innerHeight, scrollX, scrollY } } = el.ownerDocument;
  // The page's own scrolling is set on <html>, or on <body> if <html> doesn't say.
  const pageScroller = getComputedStyle(page).overflowY === 'visible' && body ? body : page;
  let { left, right, top, bottom } = el.getBoundingClientRect();
  let position = 'static';
  for (let node = el; node && node !== page; node = parentOf(node)) {
    const style = getComputedStyle(node);
    if (style.clipPath !== 'none' || style.clip !== 'auto') return false; // it might be cut away
    const holds = position !== 'absolute' || style.position !== 'static' || style.transform !== 'none';
    const clips = style.overflowY !== 'visible' || style.overflowX !== 'visible' || /paint|strict|content/.test(style.contain);
    if (node !== el && node !== pageScroller && holds && clips) {
      const part = node.getBoundingClientRect();
      if (right <= part.left || left >= part.right || part.width < 8 || part.height < 8) return false;
      if (/auto|scroll/.test(style.overflowY)) {
        if (bottom <= part.top - node.scrollTop) return false;
        ({ left, right, top, bottom } = part); // it's reached by scrolling this part
      } else if (bottom <= part.top || top >= part.bottom) return false;
    }
    if (style.position === 'fixed') return right > 0 && bottom > 0 && left < innerWidth && top < innerHeight;
    if (holds) position = style.position;
  }
  if (right + scrollX <= 0 || left + scrollX >= page.clientWidth || bottom + scrollY <= 0) return false;
  return top < innerHeight || !/hidden|clip/.test(getComputedStyle(pageScroller).overflowY);
}

function canSee(el) {
  if (!isVisible(el) || isFaint(el)) return false;
  const shows = whatShows(el);
  return shows === 'shown' || (shows === 'off' && canScrollTo(el));
}

// The boxes that can be filled together with "start". A box more than a screen away from
// all the others could be there to stay unnoticed, so it waits for a click of its own.
function fillableWith(start, fields) {
  const rest = new Map(fields.filter((f) => f.matches(FIELDS) && canSee(f)).map((f) => [f, f.getBoundingClientRect()]));
  const reached = new Set();
  const next = [start?.getBoundingClientRect() || rest.values().next().value];
  while (next.length && next[0]) {
    const from = next.pop();
    for (const [f, box] of rest) {
      if (box.top - from.bottom > innerHeight || from.top - box.bottom > innerHeight) continue;
      reached.add(f);
      next.push(box);
      rest.delete(f);
    }
  }
  return reached;
}

const NO_CODE = /\b(without|no|not|exclud\w*|omit) (the |your |a |any )?(country|international|dial\w*) ?(code|prefix)?\b/;
const WANTS_CODE = /\+\s?[\d(]|\+ ?(country|code)|country code|international (format|number)|e\.?164/;
// These phone boxes come with a flag menu, and pick the right flag from a number with its code.
const FLAG_BOX = '.iti, .intl-tel-input, .react-tel-input, .PhoneInput, .vue-tel-input';
// Endings such as .io and .tv belong to countries, but any website uses them.
const ANY_COUNTRY = ['io', 'co', 'ai', 'me', 'tv', 'to', 'ly', 'fm', 'gg', 'im', 'sh', 'cc', 'ws', 'la', 'gl', 'ac', 'so', 'st', 'vc', 'gd', 'ms', 'nu', 'pw', 'sc', 'tk', 'am'];

// The phone's country code box is just before the number, or just after it.
function partnerOf(el, found, kind) {
  const i = found.findIndex(([f]) => f === el);
  const [before, after, next] = [found[i - 1], found[i + 1], found[i + 2]];
  if (kind === 'dial') {
    if (before?.[1] === 'dial') return before[0];
    return after?.[1] === 'dial' && next?.[1] !== 'phone' ? after[0] : null;
  }
  if (after?.[1] === 'phone') return after[0];
  return before?.[1] === 'phone' ? before[0] : null;
}

function dialShows(el, country) {
  if (el.tagName !== 'SELECT') return digitsOf(el.value) === country.dial;
  const option = el.selectedOptions[0];
  return !!option && (optionDial(option) === country.dial || optionCountry(option) === country);
}

// The country this form is for, going by its country box or else its web address.
function formCountry(found) {
  const el = found.find(([, kind]) => kind === 'country')?.[0];
  const shown = el && (el.tagName === 'SELECT' ? el.selectedOptions[0] && optionCountry(el.selectedOptions[0]) : findCountry(el.value));
  if (shown) return shown;
  const ending = location.hostname.split('.').pop();
  return ending.length === 2 && !ANY_COUNTRY.includes(ending) ? findCountry(ending) : null;
}

function phoneFormat(el, phone, found) {
  const dialBox = partnerOf(el, found, 'dial');
  if (dialBox) return dialShows(dialBox, phone.country) ? 'bare' : 'international';
  const describedBy = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)
    .map((id) => el.getRootNode().getElementById?.(id)?.textContent);
  const hint = [labelText(el) || nearbyText(el), el.placeholder, el.title, el.getAttribute('aria-label'), ...describedBy].join(' ').toLowerCase();
  if (NO_CODE.test(hint)) return 'local';
  if (WANTS_CODE.test(hint) || /^\+\d{0,3}\s*$/.test(el.value) || el.closest(FLAG_BOX)) return 'international';
  const country = formCountry(found);
  return country && country.dial !== phone.country.dial ? 'international' : 'local';
}

function phoneValue(el, phone, found, format) {
  const compact = (s) => s.replace(/[^\d+]/g, '');
  const fits = (s) => {
    if (el.maxLength > 0 && s.length > el.maxLength) return false;
    try {
      return !el.pattern || new RegExp(`^(?:${el.pattern})$`).test(s);
    } catch {
      return true;
    }
  };
  if (!phone.country) return fits(phone.typed) ? phone.typed : compact(phone.typed);
  const wanted = format || phoneFormat(el, phone, found);
  const ways = {
    local: [phone.local, compact(phone.local)],
    international: [phone.international, compact(phone.international), digitsOf(phone.international)],
    bare: [phone.bare, compact(phone.bare)],
  };
  const other = wanted === 'international' || wanted === 'bare' ? 'local' : 'international';
  return [...ways[wanted], ...(format ? [] : ways[other])].find(fits) || compact(phone[wanted]);
}

// format: 'local' or 'international', when I've picked how to write a phone number
function valueFor(kind, el, details, found, format) {
  const join = (parts, sep) => parts.filter(Boolean).join(sep);
  const has = (wanted) => found.some(([, k]) => k === wanted);
  if (kind.startsWith('birth')) return details.birth && birthValue(kind, el, details.birth);
  if (kind === 'full') {
    // A plain "Name" box next to a "Last name" box means first name.
    return has('last') && !has('first') ? details.first : join([details.first, details.last], ' ');
  }
  if (kind === 'street') {
    if (!has('city') && !has('postcode')) {
      return join([details.line1, details.line2, details.city, details.county, details.postcode],
        el.tagName === 'TEXTAREA' ? '\n' : ', ');
    }
    return has('line2') ? details.line1
      : join([details.line1, details.line2], el.tagName === 'TEXTAREA' ? '\n' : ', ');
  }
  if (kind === 'phone') return details.phone && phoneValue(el, details.phone, found, format);
  if (kind === 'dial') return details.phone?.country && `+${details.phone.country.dial}`;
  // A box with room for 2 or 3 letters wants the short code.
  const room = el.tagName === 'INPUT' && el.maxLength > 0 ? el.maxLength : Infinity;
  if (kind === 'country' && room < 4) {
    const country = findCountry(details.country);
    return (room === 3 ? country?.code3 : country?.code) || details.country;
  }
  if (kind === 'county' && room < 4) {
    return findRegion(details.county, findCountry(details.country))?.code || details.county;
  }
  return details[kind];
}

// Everything a drop-down might call this, best first.
function otherNames(kind, value, details) {
  if (kind === 'country') {
    const country = findCountry(value);
    if (!country) return [value];
    let translated = '';
    try {
      translated = new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' }).of(country.code);
    } catch { /* the page names a language that doesn't exist */ }
    return [value, country.name, country.code, country.code3, translated, ...country.others];
  }
  const country = findCountry(details.country);
  const region = kind === 'county' && findRegion(value, country);
  return region ? [value, region.name, region.code, `${country.code} ${region.code}`] : [value];
}

function setValue(el, value, kind, details) {
  if (kind.startsWith('birth')) {
    putValue(el, value);
    return true;
  }
  if (el.tagName === 'SELECT') {
    const options = [...el.options].filter((o) => !o.disabled);
    let option;
    if (kind === 'dial') {
      const { country } = details.phone;
      const sameDial = options.filter((o) => optionDial(o) === country.dial);
      option = options.find((o) => optionCountry(o) === country)
        || sameDial.find((o) => MAIN_FOR_DIAL.includes(optionCountry(o)?.code)) || sameDial[0];
    } else {
      // "Co. Durham" and "County Durham" both count as "Durham".
      const short = (text) => plain(text).replace(/^(co|county) /, '');
      option = otherNames(kind, value, details).map(short).filter(Boolean)
        .map((n) => options.find((o) => short(o.text) === n || short(o.value) === n)).find(Boolean);
    }
    if (!option) return false;
    value = option.value;
  } else if (el.maxLength > 0 && value.length > el.maxLength) {
    if (kind !== 'dial' || value.length - 1 > el.maxLength) return false; // Better empty than cut short.
    value = value.slice(1); // "44" where "+44" doesn't fit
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

// A phone's country code alone doesn't count.
const filledEntries = (list) => list.filter(({ name, code, ...rest }) => Object.values(rest).some(Boolean));

function detailsFor(profile, picks) {
  const pick = (list) => {
    const entries = filledEntries(profile[list]);
    return entries[picks[list] || 0] || entries[0] || {};
  };
  const address = pick('addresses');
  return {
    ...address, first: profile.first, last: profile.last, birth: birthDate(profile.birth),
    email: pick('emails').value, phone: readPhone(pick('phones'), address.country),
  };
}

const identifyAll = (fields) => fields.filter(isVisible)
  .map((el) => [el, identify(el)]).filter(([, kind]) => kind);

// A country code goes with its number: once there's a number, it stays as it is.
function needsFilling(el, kind, found) {
  if (kind === 'phone' && /^\+\d{0,3}\s*$/.test(el.value)) return true; // only a "+44" to start me off
  const phone = kind === 'dial' && partnerOf(el, found, 'phone');
  return phone ? !editedByMe.has(el) && needsFilling(phone, 'phone', found) : isEmpty(el);
}

// Fills the boxes in "fields" and returns how many it filled. "around" is explained at formOf.
// how: 'click' (I clicked a box) or 'button' (Fill this page now)
async function fill({ fields, around, start }, how) {
  const profile = await loadProfile();
  if (!profile) return 0;
  if (chosenFor !== location.pathname) { // a new page goes back to the defaults
    chosen = {};
    chosenFor = location.pathname;
  }
  const details = detailsFor(profile, chosen);
  const found = identifyAll(around);
  const fillable = fillableWith(start, fields);
  let filled = 0;
  // Phones go last, because the country and code boxes decide how the number is written.
  const inOrder = [...found.filter(([, kind]) => kind !== 'phone'), ...found.filter(([, kind]) => kind === 'phone')];
  for (const [el, kind] of inOrder) {
    if (!fillable.has(el) || !needsFilling(el, kind, found)) continue;
    // The button refills a box I emptied, but a drop-down can't show whether I chose its first option.
    if (editedByMe.has(el) && (how !== 'button' || el.tagName === 'SELECT')) continue;
    const value = valueFor(kind, el, details, found);
    if (value && setValue(el, value, kind, details) && el.value) filled++;
  }
  return filled;
}

// Some sites build forms without a <form> element, so the boxes that belong together have to
// be worked out: the biggest part of the page around a box that doesn't look like two forms.
// Boxes on either side of one of these edges never belong together.
const EDGE = 'header, footer, nav, aside, dialog, [role="dialog"], [role="form"], [role="search"]';
// A second box for the same thing, such as "Confirm email" or "Mobile", isn't a second form.
const SECOND_BOX = /\b(confirm(ation)?|repeat|again|verify|re ?(enter|type)|mobile|cell|alternative|daytime|evening)\b/;

const isSecondBox = (el) => SECOND_BOX.test(words([labelText(el) || nearbyText(el), el.getAttribute('aria-label'), el.placeholder, el.name, el.id].join(' ')));

// Buttons with words on, such as "Send". Not the small ones inside a box, such as a calendar icon.
const isFormButton = (el) => !el.form && isVisible(el)
  && (el.getAttribute('type') === 'submit' || /\p{L}{2}/u.test(el.textContent));

function looksLikeTwoForms(part, known, buttons) {
  const seen = new Set();
  for (const [el, kind] of known) {
    if (!part.contains(el) || kind === 'dial' || isSecondBox(el)) continue;
    const same = { street: 'line1', full: 'first' }[kind] || kind;
    if (seen.has(same)) return true;
    seen.add(same);
  }
  // Two separate parts that each have boxes and a button of their own.
  const parts = buttons.filter((button) => part.contains(button)).map((button) => {
    let own = button.parentNode;
    while (own !== part && !known.some(([el]) => own.contains(el))) own = own.parentNode;
    return own;
  });
  return parts.some((a) => parts.some((b) => !a.contains(b) && !b.contains(a)));
}

// The form a box is in. "fields" are the boxes that may be filled. "around" also has the ones next
// to them, which only help to work out what to write: an Address box beside a City box leaves out the city.
// "start" is the box itself.
function formOf(el) {
  if (el.form) return { fields: [...el.form.elements], around: [...el.form.elements], start: el };
  const root = el.getRootNode();
  const edge = el.closest(EDGE);
  const nearby = (selector) => [...root.querySelectorAll(selector)].filter((f) => !f.form && f.closest(EDGE) === edge);
  const all = nearby(FIELDS);
  const known = identifyAll(all);
  const buttons = nearby('button, input[type="submit"], [role="button"]').filter(isFormButton);
  let fields = [el];
  for (let part = el.parentNode; part; part = part === edge ? null : part.parentNode) {
    const inside = all.filter((f) => part.contains(f));
    if (looksLikeTwoForms(part, known, buttons)) return { fields, around: inside, start: el };
    fields = inside;
  }
  return { fields, around: fields, start: el };
}

const kindsIn = ({ fields }) => new Set(identifyAll(fields).map(([, kind]) => kind)).size;

// A box I have no details for, such as Title or Company, can still set off the rest of its form.
function isOrdinaryBox(el) {
  if (!el.matches?.(FIELDS) || /^(password|search|checkbox|radio|button|submit|reset|file|image)$/.test(el.type)) return false;
  return !/\bsearch\b/.test(words([el.name, el.id, el.placeholder, el.getAttribute('aria-label'), labelText(el)].join(' ')));
}

// Only a real click counts. The page can move the cursor into a box by itself, and can
// make clicks of its own, but Chrome doesn't mark those as trusted.
async function onClick(event) {
  const clicked = event.composedPath()[0];
  const el = clicked.closest?.('select') || clicked; // a menu that's always open reports the option
  if (!event.isTrusted || event.button !== 0) return;
  if (el.matches?.(FIELDS)) clickedHere = true;
  const known = identify(el);
  if (!known && !isOrdinaryBox(el)) return;
  const form = formOf(el);
  // It has to look like a form about me, not a stray box.
  if (!known && kindsIn(form) < 2) return;
  await fill(form, 'click');
  showSwapper(el, form);
}

document.addEventListener('click', onClick, true);
// Pressing on a drop-down opens its menu straight away, and the click may not come until the menu closes.
document.addEventListener('mousedown', (event) => {
  if (event.composedPath()[0].tagName === 'SELECT') onClick(event);
}, true);

function everyField(root) {
  return [...root.querySelectorAll('*')].flatMap((el) => [
    ...(el.matches(FIELDS) ? [el] : []),
    ...(el.shadowRoot ? everyField(el.shadowRoot) : []),
  ]);
}

// "Fill this page now" fills one form: the one the cursor is in, or else the only one there is.
// A page can be made of several frames, and each only sees its own forms. So each frame
// tells the pop-up what it has, and the pop-up picks one frame to fill.
// A frame from another website, such as an advert, can't tell whether the page is hiding it.
// So it's only filled if I've clicked one of its boxes.
let lastFocus = 0;
let clickedHere = false;
document.addEventListener('focusin', () => { lastFocus = Date.now(); }, true);

function focusedForm() {
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;
  if (!el || !(el.form || (el.matches(FIELDS) && (identify(el) || isOrdinaryBox(el))))) return null;
  const form = formOf(el);
  return kindsIn(form) >= (identify(el) ? 1 : 2) ? form : null;
}

// Frames from the same website can check all the way up.
function frameShows() {
  for (let win = window; win !== top; win = win.parent) {
    let frame = null;
    try {
      frame = win.frameElement;
    } catch { /* another website's */ }
    if (!frame) return clickedHere;
    if (!canSee(frame)) return false;
  }
  return true;
}

function everyForm() {
  const forms = [];
  for (const [el] of identifyAll(everyField(document))) {
    if (!forms.some(({ fields }) => fields.includes(el))) forms.push({ ...formOf(el), start: null });
  }
  return forms;
}

const countFrames = (win) => Array.from({ length: win.length }, (_, i) => countFrames(win[i])).reduce((a, b) => a + b, 1);

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'fill') return;
  const id = crypto.randomUUID();
  const usable = frameShows();
  const focused = usable && focusedForm();
  const forms = everyForm();
  // A box on its own, such as a newsletter sign-up, only counts when there's no fuller form.
  const full = forms.filter((form) => kindsIn(form) > 1);
  port.onMessage.addListener(async (message) => {
    if (message.id !== id) return;
    const form = { focused, full: full[0], small: forms[0] }[message.which];
    port.postMessage({ id, filled: await fill(form, 'button') });
  });
  port.postMessage({
    id, focused: focused && lastFocus,
    ...(usable ? { full: full.length, small: forms.length - full.length } : { embedded: full.length }),
    ...(window === top && { frames: countFrames(window), inFrame: /^I?FRAME$/.test(document.activeElement?.tagName) }),
  });
});

for (const type of ['input', 'change']) {
  document.addEventListener(type, (event) => {
    if (event.isTrusted) editedByMe.add(event.composedPath()[0]);
  }, true);
}
