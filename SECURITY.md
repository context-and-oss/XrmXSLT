# XrmXSLT hardening record

These are defensive implementation changes, not a vulnerability audit or a
certification of the third-party JavaScript, libxslt or libxml2 WebAssembly.

| Area flagged for hardening | Change in this copy |
| --- | --- |
| Extension access and settings | Removed storage permission, persistent debug setting, isolated-world configuration bridge and toolbar service worker. The popup has a local-only content security policy. |
| Diagnostics | Removed frame URLs, stored exception messages and per-transform debug logging. `window.__xrmXslt` returns a frozen snapshot of version, mode and aggregate counters only. |
| Report and stylesheet loading | Bundle-local fetch requires same origin and refuses redirects. Synchronous includes/imports require same origin and a matching final URL. A failed expansion stops the import rather than handing unresolved references to the engine. |
| Synchronous work | The expansion tree is limited to 20 levels and 64 references per import operation. Large or deeply nested customizations may need review. |
| Distribution | Builds check the vendored engine SHA-256, require each compatibility patch to match once, and stage only selected runtime files and notices. CI uses locked dependencies, pinned actions and a separate release environment. |

## Remaining trust assumptions

- The engine runs in the page's MAIN world at document start because Dynamics
  calls `XSLTProcessor` directly, including in related blank frames. The manifest
  covers multiple online Dynamics regions, **not a single tenant**. Limit browser
  site access to approved organizations where possible. The optional HTTPS
  permission allows the settings page to request one exact hostname at a time.
  Only add trusted hosts: the extension does not verify that they run Dynamics. Treat page diagnostics
  as informational only. The popup policy does not sandbox page scripts.
- The request policy is scoped to the bundle, not the whole page. Synchronous
  XHR may already have followed a redirect before its final URL can be checked.
  The reference limits are not a timeout or a memory cap on arbitrary transforms.
- The digest pins the imported bytes; it does not establish their safety. For a
  dependency change, review provenance, licenses, digest and both build patches,
  then test in Chromium, Edge and a representative non-production organization.
- Send concerns privately to the repository maintainers. Omit tenant URLs,
  customer records, raw XML and unredacted logs.
