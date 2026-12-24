// Saves the details to a text file, and reads one back in.

const FILE_TYPE = 'Simple Form Filler details';
const MAX_ENTRIES = 50;
const FIELDS = { emails: ['value'], phones: ['code', 'value'], addresses: ADDRESS_PARTS };

const isEmpty = (entry, parts) => !parts.some((part) => entry?.[part]);
const countOf = (profile, list) => profile[list].filter((entry) => !isEmpty(entry, FIELDS[list])).length;
const hasDetails = (profile) => Boolean(profile) && (!isEmpty(profile, ['first', 'last'])
  || !isEmpty(profile.birth, ['day', 'month', 'year']) || Object.keys(FIELDS).some((list) => countOf(profile, list)));

// Returns the file's name, or null if there's nothing to save.
async function saveToFile() {
  const profile = await loadProfile();
  if (!hasDetails(profile)) return null;
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const link = document.createElement('a');
  link.download = `simple-form-filler-details-${day}.txt`;
  link.href = `data:text/plain;charset=utf-8,${encodeURIComponent(JSON.stringify({ file: FILE_TYPE, profile }, null, 2))}`;
  link.click();
  return link.download;
}

// Returns the details in the file, or null if it isn't one of ours. Only the parts we know are kept.
function readDetails(text) {
  let saved;
  try {
    saved = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
  if (saved?.file !== FILE_TYPE || !saved.profile) return null;
  const pick = (from, parts) => Object.fromEntries(parts.map((part) => [part,
    typeof from?.[part] === 'string' ? from[part].trim().slice(0, 500) : '']));
  const profile = { ...pick(saved.profile, ['first', 'last']), birth: pick(saved.profile.birth, ['day', 'month', 'year']) };
  for (const [list, parts] of Object.entries(FIELDS)) {
    const entries = Array.isArray(saved.profile[list]) ? saved.profile[list].slice(0, MAX_ENTRIES) : [];
    // There's always at least one, even if it's blank.
    profile[list] = (entries.length ? entries : [{}]).map((entry) => pick(entry, ['name', ...parts]));
  }
  return hasDetails(profile) ? profile : null;
}

// Such as "Sam Taylor, 2 emails, 1 phone and 1 address".
function describe(profile) {
  const count = (list, one, many) => {
    const n = countOf(profile, list);
    return n && `${n} ${n === 1 ? one : many}`;
  };
  const parts = [
    [profile.first, profile.last].filter(Boolean).join(' '), birthDate(profile.birth) && 'birth date',
    count('emails', 'email', 'emails'), count('phones', 'phone', 'phones'), count('addresses', 'address', 'addresses'),
  ].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] || 'your details';
}
