# XrmXSLT by Context&

A Manifest V3 extension for Chrome and Edge. It supplies XSLT on supported
Dynamics 365 online pages when the browser no longer provides it, including
classic workflow dialogs, field pickers and XML reports. It requires no setup
inside Dynamics. The toolbar opens help and site settings.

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

Alternatively set `CHROME_PATH` to an installed Chromium or Chrome for Testing
binary instead of downloading Chromium. Tests add loopback and mock alias access to a disposable
copy only. Load `.output/chrome-mv3` or `.output/edge-mv3` locally. ZIPs are in
`dist/`. Both browsers use the same bundle and a project-specific public manifest
key for a stable unpacked ID; do not replace this key on routine updates.

The popup uses system sans-serif and a product-specific code icon (`src/icon.svg`)
because licensed Context& font files and official logo assets weren't supplied.

## Release process

Follows the packaging and private distribution model of `context-and-sandbox/Puddle`
(reference `54ec5cb5fd7892660f995f53a47af39204d89c63`). CI builds, tests and retains
both development ZIPs for 14 days. To configure `.github/workflows/release.yml`:

- Create a **private** `xrmxslt` container in `conducktorupdates`, distinct from
  Puddle. Grant the publishing identity Storage Blob Data Contributor on that
  container only. Grant authorized readers access separately. Keep the GitHub
  repository private as well if distribution must be internal.
- Protect `v*` tags and the GitHub `release` environment. Require review and
  restrict deployment to release tags. Configure Entra OIDC federation for
  `repo:<owner>/<repo>:environment:release` and set `AZURE_CLIENT_ID`,
  `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID` as GitHub variables.
- Publish a new annotated `vX.Y.Z` tag on a reviewed commit with release notes
  as its annotation. The workflow uses that version, not the `-dev` snapshot,
  to test and package both browsers. It uploads immutable ZIPs under `vX.Y.Z/`,
  creates the GitHub release with the same files, then updates `version.json`
  last with a five-minute cache lifetime. Do not reuse tags or replace ZIPs.
  If publication is interrupted, verify the uploaded files and release before
  repairing the pointer; a rerun will not overwrite an existing ZIP.

Unlike Puddle, the extension does not sign users in or poll for updates. Users
install updates manually. Advance the next `-dev` version in a normal reviewed
change rather than granting a workflow permission to create pull requests.

## Origin and limits

Independent copy of `Matt-LaCasse/Legacy-Web-Client-Fix-for-Dynamics-365`
at `10b4787dde7ae608abfd3e6eb221abcbd2be4663` (MIT, see `LICENSE`). No upstream
checkout or runtime download is needed. Upstream identifies the vendored
`mfreed7/xslt_polyfill` as v1.0.39 (`414f998`). Its BSD notices and those for
`mfreed7/xslt_extension` are in `vendor/xslt-polyfill` and shipped in every ZIP.

Synchronous XSLT `document()` cannot load external files. `xsl:apply-imports`
is approximate. See [security controls](SECURITY.md) and [privacy](PRIVACY.md).
