// Scoped to the bundle, not installed on window. Use the frame's effective
// origin (also inherited by same-origin about:blank frames).
function checkResource(url) {
  if (!['https:', 'http:'].includes(url.protocol) || url.origin !== window.origin || url.username || url.password) {
    throw new Error('XrmXSLT requires same-origin web resources.');
  }
}

const browserFetch = window.fetch.bind(window);
function fetch(input, init) {
  const request = new Request(input, init);
  checkResource(new URL(request.url));
  return browserFetch(request, { mode: 'same-origin', redirect: 'error', credentials: 'same-origin' });
}
