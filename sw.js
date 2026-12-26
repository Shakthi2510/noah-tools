// Retire the v1 service worker. No caching of files, code or library models.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{await caches.delete('noah-v1.0.0');await self.registration.unregister();})()));
