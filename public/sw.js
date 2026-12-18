// Service worker do Tempo Ilha: deixa o app instalável e abre a última versão mesmo sem internet.
const CACHE = 'tempo-ilha-v5';

self.addEventListener('install', (evento) => {
    evento.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(['/', '/icone.svg'])));
    self.skipWaiting();
});

self.addEventListener('activate', (evento) => {
    evento.waitUntil(
        caches.keys().then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
    );
    self.clients.claim();
});

// Páginas e arquivos do próprio site: rede primeiro, cache como reserva.
// APIs externas (clima, maré) e /api nunca são guardadas: dados velhos de risco seriam enganosos.
self.addEventListener('fetch', (evento) => {
    const url = new URL(evento.request.url);
    if (evento.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

    evento.respondWith(
        fetch(evento.request)
            .then((resposta) => {
                const copia = resposta.clone();
                caches.open(CACHE).then((cache) => cache.put(evento.request, copia));
                return resposta;
            })
            .catch(() => caches.match(evento.request).then((r) => r || caches.match('/')))
    );
});
