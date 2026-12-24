const status = document.getElementById('status');
const openPractice = () => chrome.tabs.create({ url: 'practice.html' });

document.getElementById('practice').addEventListener('click', openPractice);
// Someone who skipped the welcome page still gets to try it after their first save.
afterSave = (firstTime) => firstTime && openPractice();

document.getElementById('load-file').addEventListener('click', () => chrome.tabs.create({ url: 'load.html' }));
document.getElementById('save-file').addEventListener('click', async () => {
  const name = await saveToFile();
  const copied = document.getElementById('copied');
  copied.textContent = name
    ? `Saved as ${name}, usually in Downloads. Anyone who opens it can read your details, so keep it somewhere private.`
    : 'Add your details above first.';
  copied.scrollIntoView({ block: 'nearest' });
});

// Asks every frame of the page what forms it has. The main one says how many frames there
// are; some never answer, so don't wait long.
function askFrames(port) {
  const answers = [];
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => (answers.length ? resolve(answers) : reject(new Error('No answer'))), 1000);
    port.onDisconnect.addListener(() => {
      clearTimeout(timer);
      reject(new Error(chrome.runtime.lastError?.message));
    });
    port.onMessage.addListener((answer) => {
      if ('filled' in answer) return;
      answers.push(answer);
      if (answers.length < (answers.find((a) => a.frames)?.frames ?? Infinity)) return;
      clearTimeout(timer);
      resolve(answers);
    });
  });
}

// The form the cursor is in, or else the only one on the page.
function chooseForm(answers) {
  const main = answers.find((a) => a.frames);
  // A frame remembers its last box even after the cursor moves out to the main page.
  const [focused] = answers.filter((a) => a.focused && (a === main || !main || main.inFrame))
    .sort((a, b) => b.focused - a.focused);
  if (focused) return { id: focused.id, which: 'focused' };
  for (const which of ['full', 'small']) {
    const having = answers.filter((a) => a[which]);
    if (having.length === 1 && having[0][which] === 1) return { id: having[0].id, which };
    if (having.length) return 'several';
  }
  return answers.some((a) => a.embedded) ? 'embedded' : 'none';
}

async function fillPage() {
  const profile = await loadProfile();
  if (!profile) return 'Add your details below first.';
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const port = chrome.tabs.connect(tab.id, { name: 'fill' });
  try {
    const choice = chooseForm(await askFrames(port));
    if (choice === 'none') return "Couldn't find a form to fill on this page.";
    if (choice === 'embedded') return 'The form here belongs to another website. Click a box in it to fill it in.';
    if (choice === 'several') return 'There\'s more than one form here. Click a box in the one you want filled.';
    const filled = await new Promise((resolve, reject) => {
      port.onMessage.addListener((answer) => 'filled' in answer && resolve(answer.filled));
      port.onDisconnect.addListener(() => reject(new Error('Page closed')));
      port.postMessage(choice);
    });
    if (!filled) return 'Nothing filled. The boxes already have something in them, or you haven\'t saved those details.';
    return `Filled ${filled} ${filled === 1 ? 'box' : 'boxes'}.`;
  } catch {
    return "Can't reach this page. Refresh it and try again.";
  } finally {
    port.disconnect();
  }
}

document.getElementById('fill').addEventListener('click', async () => {
  status.textContent = await fillPage();
});
