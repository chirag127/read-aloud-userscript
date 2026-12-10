import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const routes = new Map([
  ['/', ['browser-fixture.html', 'text/html; charset=utf-8']],
  ['/tests/browser-fixture.html', ['browser-fixture.html', 'text/html; charset=utf-8']],
  ['/read-aloud.user.js', ['../read-aloud.user.js', 'text/javascript; charset=utf-8']],
]);
const server = createServer(async (req, res) => {
  const route = routes.get(req.url);
  if (req.method !== 'GET' || !route) { res.writeHead(404); res.end('Not found'); return; }
  try {
    const body = await readFile(new URL(route[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'none'; media-src 'none'" });
    res.end(body);
  } catch { res.writeHead(500); res.end('Fixture unavailable'); }
});
server.listen(43187, '127.0.0.1', () => console.log('Read Aloud fixture: http://127.0.0.1:43187/'));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close());
