/* ============================================================
   인덕원 생활 비서 — sw.js (Service Worker)
   ES2017 이하 문법만 사용합니다.
   - 앱 셸: 캐시 우선 + 백그라운드 갱신
   - 외부 API: 네트워크 우선
   - 오프라인: 마지막으로 저장한 index.html 표시
   - 알림 표시 / 알림 탭 시 앱 열기
   ============================================================ */
'use strict';

var VERSION = '1.0.0';
var CACHE_NAME = 'induckwon-life-' + VERSION;

var SHELL_FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(SHELL_FILES).catch(function () {
        /* 일부 파일이 없어도 설치는 계속 진행 */
        return Promise.resolve();
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== CACHE_NAME) {
          return caches.delete(key);
        }
        return Promise.resolve(false);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  /* 외부 API·RSS: 네트워크 우선, 실패하면 캐시(있다면) */
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(request).catch(function () {
        return caches.match(request);
      })
    );
    return;
  }

  /* 페이지 이동: 네트워크 우선 → 같은 페이지 캐시 → 앱 셸 */
  if (request.mode === 'navigate') {
    var scopePath = '/';
    try {
      scopePath = new URL(self.registration.scope).pathname;
    } catch (e) {
      scopePath = '/';
    }
    var isAppShellPage = url.pathname === scopePath || url.pathname === scopePath + 'index.html';
    event.respondWith(
      fetch(request).then(function (response) {
        if (isAppShellPage) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put('./index.html', copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          return caches.match('./index.html');
        });
      })
    );
    return;
  }

  /* 같은 출처 정적 파일: 캐시 우선 + 백그라운드 갱신 */
  event.respondWith(
    caches.match(request).then(function (cached) {
      if (cached) {
        fetch(request).then(function (response) {
          if (response && response.ok) {
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, response.clone());
            });
          }
        }).catch(function () {
          /* 오프라인: 캐시 유지 */
        });
        return cached;
      }
      return fetch(request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(request, copy);
          });
        }
        return response;
      }).catch(function () {
        return caches.match(request).then(function (cached) {
          if (cached) return cached;
          return new Response('', { status: 504, statusText: 'Offline' });
        });
      });
    })
  );
});

/* 앱에서 registration.showNotification(...) 으로 알림을 띄웁니다. */
self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var target = './';
  if (event.notification.data && event.notification.data.url) {
    target = event.notification.data.url;
  }
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      var i;
      for (i = 0; i < clientList.length; i++) {
        var client = clientList[i];
        if (client.url.indexOf(self.registration.scope) === 0 && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(target);
      }
      return null;
    })
  );
});

self.addEventListener('message', function (event) {
  var data = event.data;
  if (data && data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
