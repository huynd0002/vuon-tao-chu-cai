import { createServer } from 'http';
import { createReadStream, existsSync, statSync } from 'fs';
import { extname, join, resolve } from 'path';
import { createGzip } from 'zlib';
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
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.js', '.css', '.svg', '.json']);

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
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const fileSize = statSync(filePath).size;
    const rangeHeader = req.headers.range;
    const acceptEncoding = String(req.headers['accept-encoding'] || '');

    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');

    // Tối ưu Cache HTTP: ảnh & nhạc nền + JS/CSS có ?v= cache 24h; index.html & JS/CSS không có ?v= luôn kiểm tra bản mới
    const hasVersionQuery = parsed.searchParams.has('v');
    if (ext === '.html' || ((ext === '.js' || ext === '.css') && !hasVersionQuery)) {
      res.setHeader('Cache-Control', 'no-cache');
    } else if (pathname.startsWith('/assets/')) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
    }

    // Hỗ trợ HTTP Range (206 Partial Content) cho phát & lặp MP3 mượt trên Safari iPad
    if (rangeHeader) {
      const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
      if (match) {
        const start = parseInt(match[1], 10);
        const end = match[2] ? parseInt(match[2], 10) : fileSize - 1;
        if (start < fileSize && end < fileSize && start <= end) {
          res.statusCode = 206;
          res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
          res.setHeader('Content-Length', String(end - start + 1));
          createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
      }
    }

    // Nén Gzip tự động cho JS/CSS/HTML giúp giảm 70-80% dung lượng truyền qua Wi-Fi/4G
    if (COMPRESSIBLE_EXTS.has(ext) && acceptEncoding.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      createReadStream(filePath).pipe(createGzip({ level: 6 })).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(fileSize));
    createReadStream(filePath).pipe(res);
  });
});

attachRoomWebSocketServer(server, globalRoomStore);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Vuon Tao Chu Cai server listening on http://0.0.0.0:${PORT}`);
});
