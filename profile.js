// What gets saved, shared by the pop-up and the form filler.
// A phone is { code, value }: a country such as GB, or blank if it isn't known, and the number as typed.
// The first email, phone and address in each list is the default.

const ADDRESS_PARTS = ['line1', 'line2', 'city', 'county', 'postcode', 'country'];

async function loadProfile() {
  const { profile, details } = await chrome.storage.local.get(['profile', 'details']);
  if (profile) return profile;
  if (!details) return null;
  // Saved by an earlier version, which held one of everything.
  return {
    first: details.first, last: details.last,
    emails: [{ name: '', value: details.email || '' }],
    phones: [{ name: '', value: details.phone || '' }],
    addresses: [{ name: '', ...Object.fromEntries(ADDRESS_PARTS.map((p) => [p, details[p] || ''])) }],
  };
}

async function saveProfile(profile) {
  const { name, ...address } = profile.addresses[0];
  // "details" keeps the defaults in the earlier layout, so an older version still works.
  const details = {
    first: profile.first, last: profile.last,
    email: profile.emails[0].value, phone: profile.phones[0].value, ...address,
  };
  await chrome.storage.local.set({ profile, details });
}

// Returns { day, month, year } as numbers, or null if it isn't a real date.
function birthDate(birth) {
  const [day, month, year] = [birth?.day, birth?.month, birth?.year].map(Number);
  const date = new Date(year, month - 1, day);
  const real = year > 1900 && date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return real && date < new Date() ? { day, month, year } : null;
}
