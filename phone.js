// Works out the ways to write one phone number: local, international, or without its country code.

// Places where people don't write the 0 that the phone system uses for calls inside the country.
const ZERO_NOT_WRITTEN = ['AR', 'BO', 'BR', 'CN', 'CO', 'IN', 'MN', 'NP', 'PE'];
// The most digits a number has, where the first digits could also be part of the number itself.
const LONGEST = { 1: 10, 7: 10, 36: 9, 375: 9, 692: 7, 993: 8 };

const digitsOf = (s) => (s || '').replace(/\D/g, '');

// Takes the first few digits off, and any brackets or spaces left dangling.
function dropDigits(text, count) {
  for (let i = 0; i < count; i++) text = text.replace(/^\D*\d/, '');
  text = text.replace(/^[\s)./-]+/, '');
  return text.includes('(') ? text : text.replace(')', '');
}

// Returns { typed } alone when the country isn't known. It's never guessed.
function readPhone(entry, addressCountry) {
  const typed = (entry?.value || '').trim();
  if (!typed) return undefined;
  let country = COUNTRIES.find((c) => c.code === entry.code && c.dial);
  let number = typed;
  const start = /^\(?\s*(\+|00)\s*/.exec(typed);
  if (start) {
    const rest = typed.slice(start[0].length);
    const sameDial = [1, 2, 3].map((n) => digitsOf(rest).slice(0, n))
      .map((dial) => COUNTRIES.filter((c) => c.dial && c.dial === dial)).find((list) => list.length);
    if (!sameDial) return { typed };
    country = sameDial.find((c) => c === country) || sameDial.find((c) => c === findCountry(addressCountry))
      || sameDial.find((c) => MAIN_FOR_DIAL.includes(c.code)) || sameDial[0];
    number = dropDigits(rest, country.dial.length);
  }
  if (!country || !digitsOf(number)) return { typed };

  // "07700 900123" is "+44 7700 900123", but Italy's "06 1234 5678" is "+39 06 1234 5678".
  const first = country.dial === '1' ? '1' : country.trunk;
  const digits = digitsOf(number);
  const hasFirst = first && digits.startsWith(first) && (first === '0' || digits.length > LONGEST[country.dial]);
  const bare = hasFirst ? dropDigits(number, first.length) : number;
  let local = bare;
  if (country.trunk && hasFirst) local = start ? country.trunk + (country.trunk === '0' ? '' : ' ') + bare : number;
  else if (country.trunk === '0' && !ZERO_NOT_WRITTEN.includes(country.code)) local = `0${bare}`;
  else if (country.trunk && start) local = `${country.trunk} ${bare}`;
  if (start && ZERO_NOT_WRITTEN.includes(country.code)) local = bare;
  return { typed, country, bare, local, international: `+${country.dial} ${bare}` };
}
