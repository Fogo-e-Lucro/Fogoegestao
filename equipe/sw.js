/* sw.js do app novo: só o aviso de tarefa no aparelho, sem guardar arquivo nenhum.
   Mesmo formato do sw.js do app antigo: o fg-push (servidor) manda pelo FCM { data: { title, body, taskId, tag } }.
   No fogoegestao.com.br o app usa o sw.js da raiz (o do app antigo); este vale no fogoelucro.com.br/interno. */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('push', e => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch (_) { p = {title: 'Fogo & Gestão', body: e.data.text()}; }
  const d = p.data || p.notification || p;
  e.waitUntil(self.registration.showNotification(d.title || 'Fogo & Gestão', {
    body: d.body || '', icon: './icon-192.png', badge: './icon-192.png',
    tag: d.tag || `fg-${d.taskId || Date.now()}`, data: {taskId: d.taskId || null}
  }));
});

/* toque no aviso: com o app aberto, foca e pede pra abrir a tarefa; fechado, abre em ./?task=ID.
   Só conta janela do próprio app (o fogoelucro.com.br tem outras páginas) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const id = e.notification.data?.taskId;
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => {
    const c = l.find(w => w.url.startsWith(self.registration.scope) && 'focus' in w);
    if (c) { if (id) c.postMessage({type: 'fg-open-task', taskId: id}); return c.focus(); }
    return self.clients.openWindow(id ? './?task=' + encodeURIComponent(id) : './');
  }));
});
