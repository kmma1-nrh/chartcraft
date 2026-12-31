// Website version only: works offline and can be installed on a phone.
self.PWA = true;
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  const note = (text, act, fn) => document.dispatchEvent(new CustomEvent('app-note', { detail: { text, act, fn } })), sw = navigator.serviceWorker, first = !sw.controller;
  navigator.storage?.persist?.(); // ask the browser not to clear saved progress when space runs low
  try {
    const reg = await sw.register('sw.js');
    if (first) { await sw.ready; note('Ready. ChartCraft now works without internet.'); return; }
    const offer = w => note('A new version of ChartCraft is ready.', 'Update', () => { sw.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('update'); });
    const watch = w => w?.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); });
    if (reg.waiting) offer(reg.waiting);
    watch(reg.installing); // it may have started before this line ran
    reg.addEventListener('updatefound', () => watch(reg.installing));
  } catch { note('Offline use could not be set up in this browser.'); }
});
