// アプリ通知（Web Push）用のサービスワーカー。
//
// ここはNext.jsのビルド対象外で、ブラウザがそのまま実行する素のJS。
// アプリを閉じていてもブラウザがこのファイルを起こして通知を出す。

// インストール直後から有効にする（更新時に古い版が居座らないように）
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// 通知の受信
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    // JSON以外が来た場合は本文として扱う
    payload = { body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || '学食弁当 予約';

  event.waitUntil(
    self.registration.showNotification(title, {
      body: payload.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      // 同じtagの通知は上書きされるので、催促が何通も溜まらない
      tag: payload.tag || 'bento-remind',
      renotify: true,
      data: { url: payload.url || '/dashboard' },
    })
  );
});

// 通知をタップした時：既に開いているタブがあればそれを使う
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || '/dashboard';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client) client.navigate(targetUrl);
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
