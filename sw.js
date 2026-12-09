/*
 * Service worker — Colecta (Banca pentru Alimente)
 * Rol: face aplicația instalabilă și o pornește și fără semnal (din memoria telefonului).
 * - Pagina (index.html): REȚEA ÎNTÂI, apoi copia locală → versiunile noi ajung imediat la toți.
 * - Iconițe / manifest: din memorie, actualizate în fundal.
 * - Apelurile către Apps Script (alt domeniu) NU trec prin cache: datele sunt mereu live,
 *   iar coada offline a sacoșelor e gestionată de aplicație (localStorage), nu aici.
 * La o schimbare a listei de fișiere se mărește VERSION.
 */
const VERSION = 'colecta-v1.5.0';
const SHELL = ['./', './index.html', './manifest.webmanifest', './favicon.svg',
  './icons/favicon-32.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // API-ul nu se atinge
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(VERSION).then(c => c.put('./index.html', copy)); return res;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
