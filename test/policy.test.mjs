import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

for (const browser of ['chrome', 'edge']) {
  test(`${browser} limits default activation to Dynamics`, () => {
    const manifest = JSON.parse(fs.readFileSync(`.output/${browser}-mv3/manifest.json`, 'utf8'));
    for (const key of ['optional_permissions', 'host_permissions', 'background', 'web_accessible_resources']) {
      assert.equal(manifest[key], undefined);
    }
    assert.deepEqual(manifest.permissions, ['scripting']);
    assert.deepEqual(manifest.optional_host_permissions, ['https://*/*']);
    assert.equal(manifest.content_scripts.length, 1);
    for (const match of manifest.content_scripts[0].matches) {
      assert.match(match, /^https:\/\/\*\.crm(?:(?:[2-9]|1\d|2[0-5])?\.dynamics\.com|\.microsoftdynamics\.us|\.appsplatform\.us|\.dynamics\.cn)\/\*$/);
    }
  });
}

test('resource policy requests only same-origin content with redirects disabled', async () => {
  const origin = 'https://sample.crm.dynamics.com';
  const calls = [];
  const context = { URL, Request, window: { origin, fetch: (req, options) => calls.push([req.url, options]) } };
  const load = vm.runInNewContext(fs.readFileSync('src/resource-policy.js', 'utf8') + '\nfetch;', context);
  await load(`${origin}/report.xml`);
  assert.equal(calls[0][1].mode, 'same-origin');
  assert.equal(calls[0][1].redirect, 'error');
  assert.throws(() => load('https://other.crm.dynamics.com/report.xml'), /same-origin/);
  assert.equal(calls.length, 1);
});
