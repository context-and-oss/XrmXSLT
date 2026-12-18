const [defaults] = chrome.runtime.getManifest().content_scripts;
const form = document.querySelector('form');
const address = document.querySelector('#address');
const list = document.querySelector('ul');
const feedback = document.querySelector('[role=status]');

function sitePattern(value) {
  const url = new URL(value);
  const host = url.hostname;
  if (url.protocol !== 'https:' || url.username || url.password ||
      !host.split('.').every(label => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) {
    throw new Error('Enter an HTTPS site address without credentials or wildcards.');
  }
  for (const pattern of defaults.matches) {
    const suffix = pattern.slice('https://*.'.length, -2);
    if (host === suffix || host.endsWith(`.${suffix}`)) {
      throw new Error('This site is already covered by the standard Dynamics settings.');
    }
  }
  return `https://${host}/*`;
}

async function addSite() {
  const pattern = sitePattern(address.value);
  const origins = [pattern];
  if (!await chrome.permissions.request({ origins })) {
    throw new Error('Site access was not granted.');
  }
  const id = `alias-${new URL(pattern).hostname}`;
  if (!(await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length) {
    try {
      await chrome.scripting.registerContentScripts([{
        id, matches: origins, js: defaults.js, world: defaults.world,
        runAt: defaults.run_at, allFrames: defaults.all_frames,
        matchOriginAsFallback: defaults.match_origin_as_fallback,
        persistAcrossSessions: true,
      }]);
    } catch (error) {
      // Another settings tab may have registered the same host concurrently.
      if (!(await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length) {
        await chrome.permissions.remove({ origins });
        throw error;
      }
    }
  }
  form.reset();
  feedback.textContent = 'Site enabled. Reload Dynamics to apply.';
}

async function removeSite(script) {
  await chrome.permissions.remove({ origins: script.matches });
  await chrome.scripting.unregisterContentScripts({ ids: [script.id] });
  feedback.textContent = 'Site removed. Reload open pages to apply.';
}

async function render() {
  const scripts = await chrome.scripting.getRegisteredContentScripts();
  list.replaceChildren();
  for (const script of scripts.filter(s => s.id.startsWith('alias-'))) {
    const site = script.matches[0].slice(0, -2);
    const item = document.createElement('li');
    item.textContent = site;
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove ${site}`);
    remove.onclick = () => update(() => removeSite(script));
    item.append(remove);
    list.append(item);
  }
}

async function update(action) {
  feedback.textContent = '';
  const buttons = document.querySelectorAll('button');
  buttons.forEach(button => button.disabled = true);
  try {
    await action();
  } catch (error) {
    feedback.textContent = error.message;
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
  await render();
}

form.onsubmit = event => {
  event.preventDefault();
  update(addSite);
};
render();
