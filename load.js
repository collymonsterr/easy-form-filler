// Its own page, because the pop-up can close as soon as the window for choosing a file opens.
const $ = (id) => document.getElementById(id);
const showOnly = (id) => { for (const each of ['pick', 'replace', 'done']) $(each).hidden = each !== id; };
let waiting = null;

async function load(profile) {
  await saveProfile(profile);
  $('loaded').textContent = `Loaded ${describe(profile)}. They're ready to use.`;
  showOnly('done');
}

$('choose').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  const [file] = $('file').files;
  if (!file) return;
  const profile = file.size < 1e6 ? readDetails(await file.text()) : null;
  $('file').value = ''; // so the same file can be chosen again
  $('problem').hidden = Boolean(profile);
  if (!profile) {
    $('problem').textContent = `"${file.name}" isn't a details file, or it's been changed. Nothing here has been altered. Try another file.`;
    return;
  }
  if (!hasDetails(await loadProfile())) return load(profile);
  waiting = profile;
  $('found').textContent = describe(profile);
  showOnly('replace');
});
$('yes').addEventListener('click', () => load(waiting));
$('no').addEventListener('click', () => showOnly('pick'));
$('practice').addEventListener('click', () => { location.href = 'practice.html'; });
