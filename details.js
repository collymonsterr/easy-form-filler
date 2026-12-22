// The boxes where details are typed in. Used by the pop-up and the welcome page.

const form = document.getElementById('details');
form.innerHTML = `
  <h2>About you</h2>
  <div class="row">
    <label>First name <input name="first"></label>
    <label>Last name <input name="last"></label>
  </div>
  <fieldset>
    <legend>Birth date (optional)</legend>
    <div class="row three">
      <input name="day" inputmode="numeric" maxlength="2" placeholder="Day" aria-label="Day">
      <input name="month" inputmode="numeric" maxlength="2" placeholder="Month" aria-label="Month, as a number">
      <input name="year" inputmode="numeric" maxlength="4" placeholder="Year" aria-label="Year">
    </div>
  </fieldset>
  <h2>Contact</h2>
  <div data-list="emails"></div>
  <button type="button" class="link" data-add="emails">+ Another email</button>
  <div data-list="phones" style="margin-top: 10px"></div>
  <button type="button" class="link" data-add="phones">+ Another phone</button>
  <h2>Address</h2>
  <div data-list="addresses"></div>
  <button type="button" class="link" data-add="addresses">+ Another address</button>
  <div class="save-bar">
    <button id="save" class="main">Save</button>
    <p id="saved" role="status"></p>
  </div>
`;
const saved = document.getElementById('saved');

// Each page sets this to decide what happens after Save. It gets true the first time.
let afterSave = () => {};

const ADDRESS_LABELS = {
  line1: 'Address line 1', line2: 'Address line 2', city: 'Town or city',
  county: 'State, county or region', postcode: 'Postcode or ZIP', country: 'Country',
};
const BIRTH = ['day', 'month', 'year'];
const listOf = (name) => form.querySelector(`[data-list="${name}"]`);

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
}

function link(text, onClick) {
  const button = make('button', 'link', text);
  button.type = 'button';
  button.addEventListener('click', () => onClick(button));
  return button;
}

function box(key, text, value) {
  const label = make('label');
  const input = make('input');
  input.dataset.key = key;
  input.value = value || '';
  label.append(make('span', '', text), input);
  return label;
}

// A box that searches the list of countries as I type. "show" is what the box says for a country,
// and "store" is what gets saved. Only a country from the list, or what was saved before, is kept.
function countryBox(key, text, value, { list, show, store }) {
  const picker = make('div', 'picker');
  const label = box(key, text);
  const input = label.querySelector('input');
  const menu = make('ul');
  menu.id = `countries-${document.querySelectorAll('.picker').length}-${Math.random().toString(36).slice(2)}`;
  menu.hidden = true;
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', text);
  for (const [name, setting] of Object.entries({
    role: 'combobox', autocomplete: 'off', 'aria-autocomplete': 'list', 'aria-expanded': 'false', 'aria-controls': menu.id,
  })) input.setAttribute(name, setting);
  picker.append(label, menu);

  let shown = '';
  let matches = [];
  let active = -1;
  const keep = (stored, display) => {
    input.dataset.picked = stored;
    shown = display;
  };
  const set = (country) => {
    keep(country ? store(country) : '', country ? show(country) : '');
    input.value = shown;
  };
  const choose = (country) => {
    set(country);
    close();
    form.dispatchEvent(new Event('input'));
  };
  const highlight = (index) => {
    menu.children[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const item = menu.children[active];
    item?.setAttribute('aria-selected', 'true');
    item?.scrollIntoView({ block: 'nearest' });
    if (item) input.setAttribute('aria-activedescendant', item.id);
    else input.removeAttribute('aria-activedescendant');
  };
  const close = () => {
    menu.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  };
  const open = (typed) => {
    matches = typed ? searchCountries(typed, list) : list;
    menu.replaceChildren(...matches.map((country, i) => {
      const item = make('li', '', country.name);
      item.id = `${menu.id}-${i}`;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', 'false');
      if (key === 'code') item.append(make('span', '', `+${country.dial}`));
      item.addEventListener('click', () => choose(country));
      return item;
    }));
    if (!matches.length) menu.append(make('li', 'none', 'No match'));
    menu.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    active = -1;
    highlight(typed ? 0 : matches.findIndex((country) => store(country) === input.dataset.picked));
  };

  // Keeps the cursor in the box while I click or scroll the list.
  menu.addEventListener('mousedown', (event) => event.preventDefault());
  input.addEventListener('focus', () => {
    input.select();
    open('');
  });
  input.addEventListener('click', () => menu.hidden && open(''));
  input.addEventListener('input', () => {
    const typed = input.value.trim();
    const exact = list.find((country) => plain(country.name) === plain(typed));
    if (!typed) keep('', '');
    else if (exact) keep(store(exact), show(exact));
    open(typed);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (menu.hidden) return open('');
      const step = event.key === 'ArrowDown' ? 1 : -1;
      if (matches.length) highlight((Math.max(active, step > 0 ? -1 : 0) + step + matches.length) % matches.length);
    } else if (event.key === 'Enter' && !menu.hidden) {
      event.preventDefault();
      if (matches[active]) choose(matches[active]);
    } else if (event.key === 'Escape' && !menu.hidden) {
      event.preventDefault(); // close the list, not the whole pop-up
      input.value = shown;
      close();
    }
  });
  input.addEventListener('blur', () => {
    const typed = input.value.trim();
    if (typed && typed !== shown) {
      const found = searchCountries(typed, list);
      const country = list.includes(findCountry(typed)) ? findCountry(typed) : found.length === 1 && found[0];
      if (country) choose(country);
    }
    input.value = shown;
    close();
  });

  // Something saved before there was a list, such as "Scotland", stays exactly as it was.
  const country = findCountry(value);
  if (country && !HOME_NATIONS.includes(plain(value))) set(country);
  else {
    keep(value || '', value || '');
    input.value = shown;
  }
  input.setCountry = set;
  return picker;
}

const HOME_NATIONS = ['england', 'scotland', 'wales', 'northern ireland'];

function searchCountries(typed, list) {
  const wanted = plain(typed);
  const rank = (country) => {
    const names = [country.name, ...country.others].map(plain);
    if (names.includes(wanted) || (/^\+?\d+$/.test(typed) && country.dial === digitsOf(typed))) {
      return MAIN_FOR_DIAL.includes(country.code) ? 0 : 1;
    }
    if (names[0].startsWith(wanted)) return 2;
    if (names[0].includes(` ${wanted}`)) return 3;
    if (names.some((name) => name.startsWith(wanted))) return 4;
    return /^\+?\d+$/.test(typed) && country.dial.startsWith(digitsOf(typed)) ? 5 : 9;
  };
  if (!wanted) return list;
  return list.map((country) => [rank(country), country]).filter(([r]) => r < 9)
    .sort((a, b) => a[0] - b[0]).map(([, country]) => country);
}

// "+44 7700 900123" typed into the number box becomes code +44 and number 07700 900123.
function splitPhone(entry) {
  const number = entry.querySelector('[data-key="value"]');
  if (!/^\(?\s*(\+|00)/.test(number.value)) return;
  const mainCountry = listOf('addresses').querySelector('[data-key="country"]')?.dataset.picked;
  const phone = readPhone(contentsOf(entry), mainCountry);
  if (!phone.country) return;
  entry.querySelector('[data-key="code"]').setCountry(phone.country);
  number.value = phone.local;
}

function addEntry(listName, values = {}) {
  const entry = make('div', 'entry');
  entry.dataset.name = values.name || '';
  if (listName === 'addresses') {
    const boxes = Object.fromEntries(ADDRESS_PARTS.map((part) => [part, part === 'country'
      ? countryBox(part, ADDRESS_LABELS[part], values[part], { list: COUNTRIES, show: (c) => c.name, store: (c) => c.name })
      : box(part, ADDRESS_LABELS[part], values[part])]));
    boxes.county.querySelector('input').placeholder = 'Optional';
    boxes.country.querySelector('input').placeholder = 'Start typing';
    const pair = (a, b) => {
      const row = make('div', 'row');
      row.append(boxes[a], boxes[b]);
      return row;
    };
    entry.append(boxes.line1, boxes.line2, pair('city', 'county'), pair('postcode', 'country'));
  } else if (listName === 'phones') {
    const row = make('div', 'row phone');
    const code = countryBox('code', 'Country code', values.code, {
      list: COUNTRIES.filter((c) => c.dial), show: (c) => `${c.code} +${c.dial}`, store: (c) => c.code,
    });
    code.querySelector('input').placeholder = 'Choose';
    const number = box('value', '', values.value);
    number.addEventListener('change', () => {
      splitPhone(entry);
      save();
    });
    row.append(code, number);
    entry.append(row);
  } else {
    entry.append(box('value', '', values.value));
  }
  listOf(listName).append(entry);
  return entry;
}

const contentsOf = (entry) => Object.fromEntries(
  [...entry.querySelectorAll('input')].map((input) => [input.dataset.key, input.dataset.picked ?? input.value.trim()]));

// The first one is the main one. Other addresses fold down to a single line.
function refresh(listName, openEntry) {
  const entries = [...listOf(listName).querySelectorAll('.entry')];
  const actionsFor = (entry) => {
    const actions = make('div', 'actions');
    actions.append(
      link('Use as main', () => {
        listOf(listName).prepend(entry);
        refresh(listName);
        save();
      }),
      link('Remove', (button) => {
        if (button.textContent === 'Remove') {
          button.textContent = 'Yes, remove it';
          return;
        }
        entry.remove();
        refresh(listName);
        save();
      }),
    );
    return actions;
  };
  listOf(listName).replaceChildren(...entries.map((entry, i) => {
    entry.querySelector('.actions')?.remove();
    if (i > 0) entry.append(actionsFor(entry));
    if (listName !== 'addresses') {
      const noun = listName === 'emails' ? 'email' : 'phone';
      entry.querySelector('[data-key="value"]').previousSibling.textContent = i === 0 ? noun[0].toUpperCase() + noun.slice(1) : `Other ${noun}`;
      return entry;
    }
    if (i === 0) return entry;
    const fold = make('details');
    const { line1, city } = contentsOf(entry);
    fold.append(make('summary', '', [line1, city].filter(Boolean).join(', ') || 'New address'), entry);
    fold.open = entry === openEntry;
    return fold;
  }));
}

function save() {
  const read = (listName) => [...listOf(listName).querySelectorAll('.entry')]
    .map((entry) => ({ name: entry.dataset.name, ...contentsOf(entry) }));
  return saveProfile({
    first: form.elements.first.value.trim(), last: form.elements.last.value.trim(),
    birth: Object.fromEntries(BIRTH.map((part) => [part, form.elements[part].value.trim()])),
    emails: read('emails'), phones: read('phones'), addresses: read('addresses'),
  });
}

loadProfile().then((profile) => {
  let firstTime = !profile;
  form.elements.first.value = profile?.first || '';
  form.elements.last.value = profile?.last || '';
  for (const part of BIRTH) form.elements[part].value = profile?.birth?.[part] || '';
  for (const listName of ['emails', 'phones', 'addresses']) {
    for (const values of profile?.[listName] || [{}]) addEntry(listName, values);
    refresh(listName);
    form.querySelector(`[data-add="${listName}"]`).addEventListener('click', () => {
      const entry = addEntry(listName);
      refresh(listName, entry);
      entry.querySelector('[data-key="value"], [data-key="line1"]').focus();
    });
  }
  listOf('phones').querySelectorAll('.entry').forEach(splitPhone);
  // Only now, so half-loaded boxes can never overwrite what's saved.
  form.addEventListener('input', () => {
    // There's never anything unsaved, so say so.
    save().then(() => { saved.textContent = 'Changes saved.'; });
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (![...form.querySelectorAll('input')].some((input) => input.value.trim())) {
      saved.textContent = 'Add at least your name or email first.';
      return;
    }
    await save();
    const { day, month, year } = form.elements;
    const started = day.value || month.value || year.value;
    if (started && !birthDate({ day: day.value, month: month.value, year: year.value })) {
      saved.textContent = "Saved, but that birth date doesn't look right. Use numbers, such as 5, 11, 1980.";
      return;
    }
    saved.textContent = 'Saved. Your details are kept on this computer.';
    afterSave(firstTime);
    firstTime = false;
  });
});
