# XrmXSLT by Context&

XrmXSLT restores XSLT in Chrome and Edge on supported
Dynamics 365 online pages when the browser no longer provides it, including
classic workflow dialogs, field pickers and XML reports. It requires no setup
inside Dynamics. The toolbar button opens help.

## Install or update

1. Get the matching `xrmxslt-chrome-…zip` or `xrmxslt-edge-…zip` from the
   approved release. Disable the original extension and other XSLT replacements.
2. Extract into a permanent folder. In `chrome://extensions` or `edge://extensions`,
   turn on Developer mode and choose **Load unpacked**. Select the folder that
   directly contains `manifest.json`. Follow your organization's extension policy.
3. Save your work and reload open Dynamics pages. Test a classic field picker
   and a report in a non-production org before rollout.
4. To update, replace the extracted files in the same folder, select **Reload**
   on the extensions page, then reload Dynamics. Keep the previous ZIP for rollback.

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

## Limitations

Synchronous XSLT `document()` cannot load external files. `xsl:apply-imports`
is approximate. See [security controls](SECURITY.md) and [privacy](PRIVACY.md).

## Licenses

Based on `Matt-LaCasse/Legacy-Web-Client-Fix-for-Dynamics-365` (MIT, see
[LICENSE](LICENSE)). BSD notices for `mfreed7/xslt_polyfill` and
`mfreed7/xslt_extension` are in `vendor/xslt-polyfill` and included in each ZIP.
