# XrmXSLT by Context&

XrmXSLT restores XSLT in Chrome and Edge on supported
Dynamics 365 online pages when the browser no longer provides it, including
classic workflow dialogs, field pickers and XML reports. It requires no setup
inside Dynamics. The toolbar button opens help and site settings.

## Requirements

- **Chrome 119+ or Edge 119+** with **Developer mode** and **Load unpacked**
  available. If your organization blocks either option, contact IT before
  continuing.
- A permanent folder for the extension. You don't need Node.js, npm or Python
  to install a release ZIP.

## Install

### 1. Download the ZIP for your browser

Open **Releases** in this repository and find the version approved by your
organization. Under **Assets**, download the ZIP for your browser, not the
source code archive.

| Browser | Release ZIP | Extensions page |
| --- | --- | --- |
| Chrome | `xrmxslt-chrome-<version>.zip` | `chrome://extensions` |
| Edge | `xrmxslt-edge-<version>.zip` | `edge://extensions` |

### 2. Extract the ZIP to a permanent folder on your PC

Choose where you want to keep XrmXSLT on your PC, for example a folder named
`XrmXSLT` inside **Documents**. Extract the ZIP there.

**Chrome and Edge load the extension directly from this folder every time you
start the browser.** They don't copy it to a separate installation location.
If you move, rename or delete the folder, the browser won't be able to load
XrmXSLT. Avoid temporary folders and locations that are regularly cleaned up.

### 3. Load the extension

1. Copy the extensions page address from the table into your browser's address bar.
2. Disable the original extension and any other XSLT replacements.
3. Turn on **Developer mode** and select **Load unpacked**.
4. Select the extracted folder that directly contains `manifest.json`.

### 4. Verify the installation

Check that **XrmXSLT by Context&** is enabled and its extension ID is
`iflhnoknmnichflmndjiiecpljbhmekk`.

If you use a [custom Dynamics address](#custom-dynamics-addresses), add it
before testing. Save your work and reload any open Dynamics pages. In a
non-production environment, open a classic field picker and run an XML report
before rolling out the extension.

## Keeping up to date

1. Download the approved update for your browser. Keep the previous ZIP for rollback.
2. Replace the extracted files in the **same folder** without removing the extension.
3. On your browser's extensions page, select **Reload** on the XrmXSLT card.
4. Save your work and reload open Dynamics pages.

To roll back, repeat steps 2–4 with the previous ZIP.

## Custom Dynamics addresses

If the address bar stays on a customer alias such as `https://crm.example.com`,
open the XrmXSLT toolbar popup, choose **Manage custom sites**, paste the HTTPS
URL and select **Add site**. Approve browser access, then save your work and
reload Dynamics. Use **Remove** on the same screen to stop future injection.
If you revoke browser access separately, add the site again to reauthorize it.

Only add trusted Dynamics hosts. Each entry covers every HTTPS path and port
on that exact hostname and related frames, not other subdomains. The browser
retains registrations across sessions. Standard Dynamics addresses still work
without setup: matching uses the page URL, not the underlying DNS destination,
and the engine must be available before the first page script runs.

## Develop

Use Node 24, npm and Python 3.9+ (ZIP packaging only).

```sh
npm ci --include=dev --ignore-scripts
npm run build
npx --no-install playwright-core install chromium
npm test
npm run package
```

To skip the Chromium download, set `CHROME_PATH` to an installed Chromium or
Chrome for Testing binary. Load `.output/chrome-mv3` or `.output/edge-mv3`
locally. ZIPs are in `dist/`. Keep the manifest key unchanged across updates
to preserve the extension ID.
Tests grant loopback and mock alias access only to a disposable copy.

## Limitations

Synchronous XSLT `document()` cannot load external files. `xsl:apply-imports`
is approximate. See [security controls](SECURITY.md) and [privacy](PRIVACY.md).

## Licenses

Based on `Matt-LaCasse/Legacy-Web-Client-Fix-for-Dynamics-365` (MIT, see
[LICENSE](LICENSE)). BSD notices for `mfreed7/xslt_polyfill` and
`mfreed7/xslt_extension` are in `vendor/xslt-polyfill` and included in each ZIP.
