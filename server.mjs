import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const VOICE_MAP = {
  'te-IN': 'te',
  'hi-IN': 'hi',
  'ta-IN': 'ta',
  'en-IN': 'en',
};

function handleTts(reqUrl, res) {
  const text = (reqUrl.searchParams.get('text') || '').trim().slice(0, 400);
  const lang = reqUrl.searchParams.get('lang') || 'en-IN';
  const rate = Number(reqUrl.searchParams.get('rate') || 0.92);

  if (!text) {
    res.writeHead(400, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing text parameter' }));
    return;
  }

  const voice = VOICE_MAP[lang] || 'en';
  const wpm = Math.max(95, Math.min(220, Math.round(155 * rate)));

  execFile(
    'espeak-ng',
    ['-v', voice, '-s', String(wpm), '--stdout', text],
    { encoding: 'buffer', maxBuffer: 5 * 1024 * 1024 },
    (err, stdout) => {
      if (err || !stdout || stdout.length === 0) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'TTS synthesis failed' }));
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'audio/wav',
        'Content-Length': stdout.length,
        'Cache-Control': 'no-store',
      });
      res.end(stdout);
    }
  );
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (reqUrl.pathname === '/api/tts') {
    handleTts(reqUrl, res);
    return;
  }

  let filePath = path.join(
    DIST_DIR,
    reqUrl.pathname === '/' ? 'index.html' : reqUrl.pathname
  );

  // Prevent directory traversal
  if (!filePath.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`SwaraSetu server listening on http://0.0.0.0:${PORT}`);
});
