import { createServer } from 'http';
import { createReadStream, existsSync, statSync } from 'fs';
import { extname, join, resolve } from 'path';
import {
  attachRoomWebSocketServer,
  createApiMiddleware,
  globalRoomStore,
} from './localRoomServer';

const PORT = Number(process.env.PORT || 5173);
const DIST_DIR = resolve(process.cwd(), 'dist');

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

const apiMiddleware = createApiMiddleware(globalRoomStore);

const server = createServer((req, res) => {
  apiMiddleware(req, res, () => {
    const parsed = new URL(req.url || '/', 'http://localhost');
    let pathname = decodeURIComponent(parsed.pathname);
    if (pathname === '/') pathname = '/index.html';

    let filePath = join(DIST_DIR, pathname);
    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      filePath = join(DIST_DIR, 'index.html');
    }

    if (!existsSync(filePath)) {
      res.statusCode = 404;
      res.end('Not found. Run npm run build first.');
      return;
    }

    const ext = extname(filePath).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    createReadStream(filePath).pipe(res);
  });
});

attachRoomWebSocketServer(server, globalRoomStore);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Vuon Tao Chu Cai server listening on http://0.0.0.0:${PORT}`);
});
