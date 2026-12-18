// End-to-end test: loads the unpacked extension into Chrome with native XSLT
// gone, opens test/site/workflow.html (a stand-in for a legacy Web Client
// dialog) and test/site/report.xml, and checks what XSLT rendered.
//
//   npm install
//   npm test                       (uses Chrome from CHROME_PATH or Playwright Chromium)
//
// The page is served from http://127.0.0.1, so the test runs a temporary copy
// of the extension whose content scripts also match that origin.
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const site = path.join(root, 'test', 'site');
const chromePath = process.env.CHROME_PATH || chromium.executablePath();
// .xsl is served as text/xml: browsers only build responseXML for XML MIME types,
// and the legacy Web Client loads its stylesheets through responseXML.
const types = { '.html': 'text/html', '.xml': 'text/xml', '.xsl': 'text/xml', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const file = path.join(site, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(site + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const origin = `http://127.0.0.1:${server.address().port}`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xrmxslt-test-'));
const extDir = path.join(tmp, 'ext');
fs.cpSync(path.join(root, '.output/chrome-mv3'), extDir, { recursive: true });
const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));
for (const cs of manifest.content_scripts) cs.matches.push('http://127.0.0.1/*');
// Pre-grant one fictitious host in the disposable copy to avoid the native prompt.
manifest.host_permissions = ['https://alias.test/*'];
fs.writeFileSync(path.join(extDir, 'manifest.json'), JSON.stringify(manifest));

const failures = [];
const expect = (name, actual, expected) => {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : `: got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`}`);
  if (!ok) failures.push(name);
};

const ctx = await chromium.launchPersistentContext(path.join(tmp, 'profile'), {
  executablePath: chromePath,
  headless: true,
  args: ['--disable-features=XSLT', `--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`],
});
try {
  const page = await ctx.newPage();
  const id = createHash('sha256').update(Buffer.from(manifest.key, 'base64')).digest('hex')
    .slice(0, 32).replace(/./g, n => String.fromCharCode(97 + parseInt(n, 16)));
  await page.setViewportSize({ width: 344, height: 600 });
  await page.goto(`chrome-extension://${id}/popup/index.html`);
  expect('popup version', await page.locator('#version').textContent(), `v${manifest.version_name}`);
  for (const key of ['Tab','Enter','Tab','Space']) await page.keyboard.press(key);
  expect('keyboard help', await page.locator('details[open]').count(), 2);
  expect('popup fits', await page.evaluate(() => document.body.scrollHeight <= 600 && document.body.scrollWidth <= 344), true);
  if (process.env.SCREENSHOT) await page.screenshot({path: process.env.SCREENSHOT});
  await page.goto(`chrome-extension://${id}/${manifest.options_page}`);
  const alias = await ctx.newPage();
  await alias.route('https://alias.test/**', route => route.fulfill({
    contentType: 'text/html', body: '<script>window.early = !!window.__xrmXslt</script>',
  }));
  await alias.goto('https://alias.test/');
  expect('alias inactive by default', await alias.evaluate(() => window.early), false);
  const submit = async value => {
    await page.fill('#address', value);
    await page.click('form button');
    await page.waitForSelector('[role=status]:not(:empty)', { timeout: 3000 });
  };
  for (const invalid of ['http://alias.test', 'https://*.test', 'https://user@alias.test']) {
    await submit(invalid);
    expect('reject ' + invalid, await page.textContent('[role=status]'), 'Enter an HTTPS site address without credentials or wildcards.');
  }
  await submit('https://org.crm4.dynamics.com');
  expect('standard site', (await page.textContent('[role=status]')).includes('already covered'), true);
  await page.evaluate(() => {
    chrome.permissions.request = async ({ origins }) => { window.requested = origins; return false; };
  });
  await submit('https://denied.test/main.aspx');
  expect('request exact host', await page.evaluate(() => window.requested), ['https://denied.test/*']);
  expect('denied access registers nothing', await page.evaluate(() => chrome.scripting.getRegisteredContentScripts()), []);
  await page.reload();
  await submit('https://ALIAS.test/main.aspx?example=1');
  expect('enable alias', await page.textContent('[role=status]'), 'Site enabled. Reload Dynamics to apply.');
  await page.reload();
  await page.waitForSelector('li', { timeout: 3000 });
  await submit('https://alias.test/other');
  expect('no duplicate registration', await page.locator('li').count(), 1);
  expect('only hostname retained', await page.textContent('li'), 'https://alias.testRemove');
  await alias.reload();
  expect('alias active before page scripts', await alias.evaluate(() => window.early), true);
  // Required test permissions cannot be revoked, so verify the removal request separately.
  await page.evaluate(() => {
    chrome.permissions.remove = async ({ origins }) => { window.removed = origins; return true; };
  });
  await page.click('li button');
  await page.waitForSelector('li', { state: 'detached', timeout: 3000 });
  expect('release exact host', await page.evaluate(() => window.removed), ['https://alias.test/*']);
  await alias.reload();
  expect('alias inactive after removal', await alias.evaluate(() => window.early), false);
  await alias.close();

  await page.goto(`${origin}/workflow.html`);
  const r = await page.evaluate(() => ({
    results: window.results,
    heading: document.querySelector('#heading')?.textContent,
    rows: [...document.querySelectorAll('#fields tr')].map((tr) => tr.textContent.trim().replace(/\s+/g, ' ')),
    checked: [...document.querySelectorAll('#fields input:checked')].map((i) => i.value),
    footer: document.querySelector('.footer')?.textContent,
    mode: window.__xrmXslt?.mode,
  }));
  expect('aggregate diagnostics only', await page.evaluate(() => Object.keys(window.__xrmXslt).sort()),
    ['failures', 'mode', 'stylesheetsInlined', 'transforms', 'version']);
  expect('polyfill active', r.mode, 'polyfill');
  expect('synchronous transform succeeds', r.results.main, 'ok');
  expect('xsl:param passed through', r.heading, 'Select Fields');
  expect('xsl:include templates applied', r.rows, ['Account Name', 'Main Phone', 'Email']);
  expect('selected fields checked', r.checked, ['name', 'emailaddress1']);
  expect('xsl:import named template available', r.footer, 'footer from imported base.xsl');
  expect('script-created about:blank iframe has XSLTProcessor', r.results.frame, 'in iframe');

  const consoleErrors = [];
  page.on('console', (m) => m.type() === 'error' && consoleErrors.push(m.text()));
  await page.goto(`${origin}/add-columns.html`);
  const a = await page.evaluate(() => ({
    results: window.results,
    order: [...document.querySelectorAll('#Fields tr')].map((tr) => tr.getAttribute('name')),
    types: [...document.querySelectorAll('#Fields td.type')].map((td) => td.textContent),
    tableIsHtml: document.querySelector('#Fields') instanceof HTMLTableElement,
  }));
  expect('Web Client wrapper: html output transforms', a.results.html, 'ok');
  expect('xsl:sort with lang="$languageName" sorts (case-insensitive, like native)', a.order, ['name', 'accountnumber', 'revenue']);
  expect('exslt:node-set() works', a.types, ['Single Line of Text', 'Single Line of Text', 'Currency']);
  expect('output lands in the page as HTML', a.tableIsHtml, true);
  expect('xml output with XML owner keeps no namespace and attribute case', a.results.xml,
    '<cell fieldName="revenue" displayName="Annual Revenue"/><cell fieldName="name" displayName="Account Name"/><cell fieldName="accountnumber" displayName="account Number"/>');
  expect('no console errors in the mock dialog', consoleErrors, []);

  await page.goto(`${origin}/report.xml`);
  await page.locator('#report-title').waitFor({ timeout: 10000 });
  expect('<?xml-stylesheet?> document transformed', await page.evaluate(() => document.getElementById('report-title')?.textContent ?? null), 'Rendered by XSLT');
} finally {
  await ctx.close();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
if (failures.length) {
  console.log(`\n${failures.length} check(s) failed.`);
  process.exit(1);
}
console.log('\nAll checks passed.');
