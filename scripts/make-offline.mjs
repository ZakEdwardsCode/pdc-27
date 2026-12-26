// Builds dist/download/Alley-Pally-27-Offline.html: the whole game in one file.
// Scripts, styles, fonts and artwork are inlined, so it runs from a file, a USB stick
// or any static host with no network connection.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const MIME = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
};

const missing = [];
let fonts = 0;
let images = 0;

function dataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

// 1. Inline the stylesheet and its fonts. The .woff fallback is dropped so each face is stored once.
html = html.replace(/<link[^>]*rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_m, href) => {
  const cssFile = path.join(dist, href);
  const cssDir = path.dirname(cssFile);
  let css = fs.readFileSync(cssFile, 'utf8');
  css = css.replace(/src:\s*([^;}]+)/g, (_s, body) => {
    const parts = body.split(',').map((p) => p.trim()).filter(Boolean);
    const keep = parts.filter((p) => !/\.woff\)/.test(p));
    return `src:${(keep.length ? keep : parts).join(',')}`;
  });
  css = css.replace(/url\((['"]?)\.\/([^'")]+)\1\)/g, (mm, _q, ref) => {
    const file = path.join(cssDir, ref);
    if (!fs.existsSync(file)) {
      missing.push(ref);
      return mm;
    }
    fonts += 1;
    return `url("${dataUri(file)}")`;
  });
  return `<style>${css.replace(/<\/style/gi, '<\\/style')}</style>`;
});

// 2. Inline the script and the artwork paths it uses (images/name.webp).
html = html.replace(/<script[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  let js = fs.readFileSync(path.join(dist, src), 'utf8');
  js = js.replace(/(['"`(])images\/([A-Za-z0-9_.-]+\.(?:webp|png|jpe?g|gif|svg))/g, (mm, pre, name) => {
    const file = path.join(dist, 'images', name);
    if (!fs.existsSync(file)) {
      missing.push(`images/${name}`);
      return mm;
    }
    images += 1;
    return `${pre}${dataUri(file)}`;
  });
  js = js.replace(/<\/script/gi, '<\\/script');
  return `<script type="module">${js}</script>`;
});

// 3. Manifest is not needed offline; favicon becomes a data URI.
html = html.replace(/<link[^>]*rel="manifest"[^>]*>\s*/g, '');
html = html.replace(/<link[^>]*rel="icon"[^>]*>/g, (m) => {
  const icon = path.join(dist, 'favicon.svg');
  return fs.existsSync(icon) ? m.replace(/href="[^"]*"/, `href="${dataUri(icon)}"`) : m;
});

const outDir = path.join(dist, 'download');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'Alley-Pally-27-Offline.html');
fs.writeFileSync(outFile, html);

const leftover = html.match(/(?:src|href)="\.\/[^"]+"/g) ?? [];
const kb = Math.round(fs.statSync(outFile).size / 1024);
console.log(`Offline game: dist/download/Alley-Pally-27-Offline.html (${kb} kB, ${fonts} fonts, ${images} artwork links inlined)`);
if (missing.length) console.warn('Offline game: missing assets ->', [...new Set(missing)].join(', '));
if (leftover.length) console.warn('Offline game: external local links left ->', leftover.slice(0, 5).join(', '));
