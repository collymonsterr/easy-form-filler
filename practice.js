// The practice form uses the same code that fills in real websites.
const show = (id, visible = true) => { document.getElementById(id).hidden = !visible; };
const practiceForm = document.getElementById('form');

loadProfile().then((profile) => {
  const details = profile && detailsFor(profile, {});
  if (!details || !Object.values(details).some(Boolean)) {
    show('lead', false);
    show('empty');
    return;
  }
  show('swap', ['emails', 'phones', 'addresses'].some((list) => filledEntries(profile[list]).length > 1));
});

practiceForm.addEventListener('submit', (event) => event.preventDefault());
practiceForm.addEventListener('input', (event) => {
  if (event.isTrusted) return; // typed by hand, not filled in
  show('worked');
  show('finish');
});

async function checkPinned() {
  const { isOnToolbar } = await chrome.action.getUserSettings();
  show('pinned', isOnToolbar);
  show('pin', !isOnToolbar);
}
checkPinned();
setInterval(checkPinned, 1000);
