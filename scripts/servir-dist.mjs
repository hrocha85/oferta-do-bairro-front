// Servidor estático simples com gzip e fallback de SPA, para medir o build localmente.
// Uso: node scripts/servir-dist.mjs <pasta-dist> <porta>
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { gzipSync } from 'node:zlib';

const raiz = process.argv[2] ?? 'dist';
const porta = Number(process.argv[3] ?? 4180);
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' };
const comprimir = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest']);

createServer(async (req, res) => {
  const caminho = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^([.][.][/\\])+/, '');
  let arquivo = join(raiz, caminho);
  try { if ((await stat(arquivo)).isDirectory()) arquivo = join(arquivo, 'index.html'); }
  catch { arquivo = join(raiz, 'index.html'); }
  try {
    let corpo = await readFile(arquivo);
    const ext = extname(arquivo);
    const headers = { 'content-type': tipos[ext] ?? 'application/octet-stream', 'cache-control': 'no-cache' };
    if (comprimir.has(ext) && /gzip/.test(String(req.headers['accept-encoding'] ?? ''))) { corpo = gzipSync(corpo); headers['content-encoding'] = 'gzip'; }
    res.writeHead(200, headers); res.end(corpo);
  } catch { res.writeHead(404); res.end(); }
}).listen(porta, () => console.log('servindo', raiz, 'em', porta));
