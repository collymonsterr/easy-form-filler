const form = document.getElementById('details');
const status = document.getElementById('status');
const saved = document.getElementById('saved');

const ADDRESS_LABELS = {
  line1: 'Address line 1', line2: 'Address line 2', city: 'Town or city',
  county: 'County', postcode: 'Postcode or Eircode', country: 'Country',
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

function addEntry(listName, values = {}) {
  const entry = make('div', 'entry');
  entry.dataset.name = values.name || '';
  if (listName === 'addresses') {
    const boxes = Object.fromEntries(ADDRESS_PARTS.map((part) => [part, box(part, ADDRESS_LABELS[part], values[part])]));
    const pair = (a, b) => {
      const row = make('div', 'row');
      row.append(boxes[a], boxes[b]);
      return row;
    };
    entry.append(boxes.line1, boxes.line2, pair('city', 'county'), pair('postcode', 'country'));
  } else {
    entry.append(box('value', '', values.value));
  }
  listOf(listName).append(entry);
  return entry;
}

const contentsOf = (entry) => Object.fromEntries(
  [...entry.querySelectorAll('input')].map((input) => [input.dataset.key, input.value.trim()]));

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
      entry.querySelector('span').textContent = i === 0 ? noun[0].toUpperCase() + noun.slice(1) : `Other ${noun}`;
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
  form.elements.first.value = profile?.first || '';
  form.elements.last.value = profile?.last || '';
  for (const part of BIRTH) form.elements[part].value = profile?.birth?.[part] || '';
  for (const listName of ['emails', 'phones', 'addresses']) {
    for (const values of profile?.[listName] || [{}]) addEntry(listName, values);
    refresh(listName);
    form.querySelector(`[data-add="${listName}"]`).addEventListener('click', () => {
      const entry = addEntry(listName);
      refresh(listName, entry);
      entry.querySelector('input').focus();
    });
  }
  // Only now, so half-loaded boxes can never overwrite what's saved.
  form.addEventListener('input', () => {
    saved.textContent = '';
    save();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await save();
    const { day, month, year } = form.elements;
    const started = day.value || month.value || year.value;
    saved.textContent = started && !birthDate({ day: day.value, month: month.value, year: year.value })
      ? "Saved, but that birth date doesn't look right. Use numbers, such as 5, 11, 1980."
      : 'Saved. Your details are kept on this computer.';
  });
});

document.getElementById('fill').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.tabs.sendMessage(tab.id, 'fill');
    status.textContent = 'Done.';
  } catch {
    status.textContent = "Can't reach this page. Refresh it and try again.";
  }
});
