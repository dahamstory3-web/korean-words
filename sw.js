const CACHE_NAME = 'yohan-korean-words-v1';

// 앱의 껍데기가 되는 핵심 파일들 (항상 미리 저장)
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.png',
  './bg.png',
  './intro.png'
];

// 1. 설치(Install): 핵심 파일 미리 저장
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

// 2. 활성화(Activate): 예전 버전 캐시 자동 삭제
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) return caches.delete(key);
        })
      )
    )
  );
  self.clients.claim();
});

// 3. 요청(Fetch): 파일 종류별로 똑똑하게 캐싱
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isGoogleFonts =
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com';
  const isSameOrigin = url.origin === self.location.origin;

  // 내 저장소 파일(index, images, audio, data)과 구글 폰트(주아체, 머터리얼 아이콘)만 처리
  if (!isSameOrigin && !isGoogleFonts) return;

  // A. HTML이나 data 폴더(단어 목록 등) -> 네트워크 우선, 오프라인이면 캐시
  if (
    event.request.mode === 'navigate' ||
    url.pathname.includes('/data/')
  ) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // B. 이미지, 오디오, 주아체 폰트, 머터리얼 아이콘 -> 캐시 우선 (없으면 받아서 저장)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (!response || (response.status !== 200 && response.type !== 'opaque')) {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return response;
      });
    })
  );
});
