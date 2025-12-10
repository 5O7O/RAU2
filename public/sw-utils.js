// public/js/sw-utils.js

class SWHelper {
  constructor() {
    this.isOnline = navigator.onLine;
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    window.addEventListener('online', () => {
      console.log('🌐 Conectado a internet');
      this.isOnline = true;
      this.showToast('Conectado a internet', 'success');
    });
    
    window.addEventListener('offline', () => {
      console.log('📴 Sin conexión a internet');
      this.isOnline = false;
      this.showToast('Modo offline activado', 'warning');
    });
  }
  
  showToast(message, type = 'info') {
    // Crear o actualizar un toast notification
    let toast = document.getElementById('offline-toast');
    
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'offline-toast';
      toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        z-index: 10000;
        font-family: Arial, sans-serif;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        display: flex;
        align-items: center;
        gap: 10px;
        transition: transform 0.3s, opacity 0.3s;
        transform: translateY(100px);
        opacity: 0;
      `;
      document.body.appendChild(toast);
    }
    
    // Configurar colores según el tipo
    const colors = {
      success: '#4CAF50',
      warning: '#FF9800',
      error: '#F44336',
      info: '#2196F3'
    };
    
    toast.style.backgroundColor = colors[type] || colors.info;
    toast.innerHTML = `
      <span>${message}</span>
      <button onclick="this.parentElement.style.display='none'" 
              style="background:none; border:none; color:white; cursor:pointer; font-size:18px;">
        ×
      </button>
    `;
    
    // Mostrar con animación
    setTimeout(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    }, 10);
    
    // Ocultar automáticamente después de 5 segundos (excepto para offline)
    if (type !== 'warning') {
      setTimeout(() => {
        toast.style.transform = 'translateY(100px)';
        toast.style.opacity = '0';
        setTimeout(() => {
          if (toast.parentElement) {
            toast.parentElement.removeChild(toast);
          }
        }, 300);
      }, 5000);
    }
  }
  
  async checkSWStatus() {
    if (!('serviceWorker' in navigator)) {
      console.warn('Service Worker no soportado');
      return false;
    }
    
    try {
      const registration = await navigator.serviceWorker.ready;
      console.log('Service Worker está activo:', registration);
      return true;
    } catch (error) {
      console.error('Service Worker no disponible:', error);
      return false;
    }
  }
  
  async clearCache() {
    if (!('caches' in window)) {
      console.warn('Cache API no soportada');
      return false;
    }
    
    try {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(cacheName => caches.delete(cacheName)));
      console.log('✅ Cache limpiada correctamente');
      this.showToast('Cache limpiada', 'success');
      return true;
    } catch (error) {
      console.error('❌ Error limpiando cache:', error);
      return false;
    }
  }
  
  async getCacheInfo() {
    if (!('caches' in window)) return null;
    
    try {
      const cacheNames = await caches.keys();
      const cacheInfo = {};
      
      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const requests = await cache.keys();
        cacheInfo[cacheName] = {
          items: requests.length,
          urls: requests.map(req => req.url)
        };
      }
      
      return cacheInfo;
    } catch (error) {
      console.error('Error obteniendo info de cache:', error);
      return null;
    }
  }
}

// Crear instancia global
window.swHelper = new SWHelper();

// Función para forzar la actualización del Service Worker
window.updateServiceWorker = function() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistration()
      .then(registration => {
        if (registration) {
          registration.update();
          swHelper.showToast('Actualizando Service Worker...', 'info');
        }
      });
  }
};

// Inicializar cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
  console.log('🛠️ SW Helper inicializado');
  
  // Verificar estado inicial
  setTimeout(() => {
    if (!navigator.onLine) {
      swHelper.showToast('Modo offline activado', 'warning');
    }
  }, 1000);
});