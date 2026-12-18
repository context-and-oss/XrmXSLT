# XrmXSLT by Context& — privacy

The bundled XSLT engine processes XML and stylesheets in the Dynamics page,
including related frames. It may request the current XML report again and
load its stylesheets using the browser's existing access to that origin.
The page and the resulting markup remain subject to the site's own behavior.

XrmXSLT uses no extension storage, telemetry, background service, or update
polling. The page can read the engine mode, version and aggregate counters
for its frame. The wrapper does not record URLs or error details. As with
other page scripts, the browser and underlying engine can emit diagnostics;
do not share console output or Dynamics data in issue reports.
