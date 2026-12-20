const status = document.getElementById('status');
const openPractice = () => chrome.tabs.create({ url: 'practice.html' });

document.getElementById('practice').addEventListener('click', openPractice);
// Someone who skipped the welcome page still gets to try it after their first save.
afterSave = (firstTime) => firstTime && openPractice();

document.getElementById('fill').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    await chrome.tabs.sendMessage(tab.id, 'fill');
    status.textContent = 'Done.';
  } catch {
    status.textContent = "Can't reach this page. Refresh it and try again.";
  }
});
