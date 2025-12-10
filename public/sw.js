// public/sw.js
const CACHE_NAME = 'deswebpro-v2';
const STATIC_CACHE = 'deswebpro-static-v1';
const API_CACHE = 'deswebpro-api-v1';

// Archivos estáticos para cachear en la instalación
const STATIC_FILES = [
  './',
  './index.html',
  './carrito.html',
  './style2.css',
  './js/lazy-loading.js',
  './images/laptop.jpg', // Icono para notificaciones
  // Agrega aquí más archivos estáticos importantes
];

console.log('🚀 Service Worker optimizado cargado');

// ===== INSTALACIÓN =====
self.addEventListener('install', (event) => {
  console.log('[SW] Evento install - Cacheando archivos estáticos');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then((cache) => {
        console.log('[SW] Cacheando archivos estáticos');
        return cache.addAll(STATIC_FILES);
      })
      .then(() => {
        console.log('[SW] Todos los archivos estáticos han sido cacheados');
        return self.skipWaiting(); // Activar inmediatamente
      })
      .catch((error) => {
        console.error('[SW] Error durante la instalación:', error);
      })
  );
});

// ===== ACTIVACIÓN =====
self.addEventListener('activate', (event) => {
  console.log('[SW] Evento activate - Limpiando caches antiguos');
  
  const cacheWhitelist = [STATIC_CACHE, API_CACHE];
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (!cacheWhitelist.includes(cacheName)) {
              console.log('[SW] Eliminando cache antigua:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[SW] Cache limpiada, tomando control');
        return self.clients.claim(); // Tomar control inmediato de todas las pestañas
      })
  );
});

// ===== STRATEGIA STALE-WHILE-REVALIDATE PARA APIs =====
async function staleWhileRevalidate(event) {
  const request = event.request;
  const cache = await caches.open(API_CACHE);
  
  try {
    // 1. Intentar obtener de cache primero (rápido)
    const cachedResponse = await cache.match(request);
    
    // 2. Hacer fetch a la red en segundo plano (siempre)
    const fetchPromise = fetch(request)
      .then(async (networkResponse) => {
        if (networkResponse.ok) {
          // Clonar la respuesta porque solo se puede usar una vez
          const responseToCache = networkResponse.clone();
          
          // Actualizar el cache en segundo plano
          await cache.put(request, responseToCache);
          console.log('[SW] Cache actualizado para:', request.url);
        }
        return networkResponse;
      })
      .catch((error) => {
        console.error('[SW] Error al actualizar cache:', error);
        // Si falla la red, no hacemos nada (ya tenemos la versión cacheada)
      });
    
    // 3. Responder inmediatamente con cache si existe
    if (cachedResponse) {
      console.log('[SW] Respondiendo con cache (stale):', request.url);
      
      // Disparar la actualización en segundo plano
      event.waitUntil(fetchPromise);
      
      return cachedResponse;
    }
    
    // 4. Si no hay cache, esperar a la red
    console.log('[SW] No hay cache, esperando red:', request.url);
    return await fetchPromise;
    
  } catch (error) {
    console.error('[SW] Error en staleWhileRevalidate:', error);
    
    // Último recurso: intentar devolver del cache
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      console.log('[SW] Fallback a cache por error:', request.url);
      return cachedResponse;
    }
    
    // Si todo falla, devolver error
    return new Response('Error de red y sin cache disponible', {
      status: 408,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

// ===== STRATEGIA CACHE FIRST PARA ARCHIVOS ESTÁTICOS =====
async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const cachedResponse = await cache.match(request);
  
  if (cachedResponse) {
    console.log('[SW] Sirviendo archivo estático desde cache:', request.url);
    return cachedResponse;
  }
  
  try {
    const networkResponse = await fetch(request);
    
    // Cachear la respuesta para futuras peticiones
    if (networkResponse.ok) {
      const responseToCache = networkResponse.clone();
      cache.put(request, responseToCache);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('[SW] Error en cacheFirst:', error);
    
    // Si la petición es para un HTML, devolver página offline
    if (request.headers.get('accept').includes('text/html')) {
      return cache.match('./index.html');
    }
    
    return new Response('Contenido no disponible offline', {
      status: 503,
      headers: { 'Content-Type': 'text/plain' }
    });
  }
}

// ===== MANEJADOR PRINCIPAL DE FETCH =====
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  
  // Solo manejar peticiones GET
  if (event.request.method !== 'GET') {
    return;
  }
  
  // Estrategia para llamadas a API
  if (url.pathname.startsWith('/api/')) {
    console.log('[SW] Detectada llamada a API:', url.pathname);
    event.respondWith(staleWhileRevalidate(event));
    return;
  }
  
  // Estrategia para archivos estáticos (CSS, JS, imágenes)
  if (url.origin === self.location.origin) {
    const isStaticFile = 
      url.pathname.endsWith('.css') ||
      url.pathname.endsWith('.js') ||
      url.pathname.endsWith('.jpg') ||
      url.pathname.endsWith('.png') ||
      url.pathname.endsWith('.svg') ||
      url.pathname.endsWith('.html');
    
    if (isStaticFile) {
      console.log('[SW] Detectado archivo estático:', url.pathname);
      event.respondWith(cacheFirst(event.request));
      return;
    }
  }
  
  // Para otras peticiones (como terceros), ir directamente a red
  console.log('[SW] Petición no manejada, pasando a red:', url.pathname);
});

// ===== NOTIFICACIONES PUSH =====
self.addEventListener('push', (event) => {
  console.log('[SW] Notificación push recibida');
  
  let data = { title: 'Nueva notificación', body: 'Tienes una nueva actualización' };
  
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch (error) {
    console.log('[SW] Datos push no en JSON, usando texto:', event.data.text());
    data.body = event.data.text() || data.body;
  }
  
  const options = {
    body: data.body || 'Tienes una nueva actualización',
    icon: '/images/laptop.jpg',
    badge: '/images/laptop.jpg',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/',
      dateOfArrival: Date.now()
    },
    actions: [
      {
        action: 'open',
        title: 'Abrir aplicación'
      },
      {
        action: 'close',
        title: 'Cerrar'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title || 'Tienda Online', options)
  );
});

// ===== CLICK EN NOTIFICACIONES =====
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notificación clickeada:', event.notification.tag);
  
  event.notification.close();
  
  if (event.action === 'close') {
    return;
  }
  
  // Abrir la aplicación
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Si ya hay una ventana abierta, enfocarla
        for (const client of clientList) {
          if (client.url === '/' && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Si no, abrir nueva ventana
        if (clients.openWindow) {
          return clients.openWindow(event.notification.data.url || '/');
        }
      })
  );
});

// ===== SINCRONIZACIÓN EN SEGUNDO PLANO =====
self.addEventListener('sync', (event) => {
  console.log('[SW] Sincronización en segundo plano:', event.tag);
  
  if (event.tag === 'sync-carrito') {
    event.waitUntil(syncCarritoData());
  }
});

// Función de ejemplo para sincronización
async function syncCarritoData() {
  console.log('[SW] Sincronizando datos del carrito...');
  // Aquí podrías implementar la lógica para sincronizar datos offline
}

// ===== MANEJO OFFLINE =====
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});