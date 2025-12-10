// public/js/accessibility.js

class AccessibilityModule {
  constructor() {
    this.isHighContrast = localStorage.getItem('highContrast') === 'true';
    this.fontSize = parseInt(localStorage.getItem('fontSize') || 100);
    this.init();
  }

  init() {
    this.setupHighContrast();
    this.setupFontSize();
    this.setupEventListeners();
    this.enhanceFocusIndicators();
    this.checkInitialState();
  }

  setupHighContrast() {
    const toggleBtn = document.getElementById('toggle-contrast');
    
    if (toggleBtn) {
      // Configurar estado inicial
      this.updateContrastButton();
      
      toggleBtn.addEventListener('click', () => this.toggleHighContrast());
      
      // Atajo de teclado: Alt + C
      document.addEventListener('keydown', (e) => {
        if (e.altKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          this.toggleHighContrast();
        }
      });
    }

    if (this.isHighContrast) {
      document.body.classList.add('high-contrast');
    }
  }

  toggleHighContrast() {
    this.isHighContrast = !this.isHighContrast;
    
    if (this.isHighContrast) {
      document.body.classList.add('high-contrast');
      this.announce('Modo alto contraste activado');
    } else {
      document.body.classList.remove('high-contrast');
      this.announce('Modo alto contraste desactivado');
    }
    
    localStorage.setItem('highContrast', this.isHighContrast);
    this.updateContrastButton();
  }

  updateContrastButton() {
    const toggleBtn = document.getElementById('toggle-contrast');
    if (toggleBtn) {
      const label = this.isHighContrast ? 
        'Desactivar modo alto contraste' : 
        'Activar modo alto contraste';
      
      toggleBtn.setAttribute('aria-label', label);
      toggleBtn.classList.toggle('active', this.isHighContrast);
    }
  }

  setupFontSize() {
    document.documentElement.style.fontSize = `${this.fontSize}%`;
    
    const increaseBtn = document.getElementById('increase-font');
    const decreaseBtn = document.getElementById('decrease-font');
    const resetBtn = document.getElementById('reset-font');
    
    if (increaseBtn) {
      increaseBtn.addEventListener('click', () => this.changeFontSize(10));
      document.addEventListener('keydown', (e) => {
        if (e.altKey && (e.key === '+' || e.key === '=')) {
          e.preventDefault();
          this.changeFontSize(10);
        }
      });
    }
    
    if (decreaseBtn) {
      decreaseBtn.addEventListener('click', () => this.changeFontSize(-10));
      document.addEventListener('keydown', (e) => {
        if (e.altKey && e.key === '-') {
          e.preventDefault();
          this.changeFontSize(-10);
        }
      });
    }
    
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.resetFontSize());
      document.addEventListener('keydown', (e) => {
        if (e.altKey && e.key === '0') {
          e.preventDefault();
          this.resetFontSize();
        }
      });
    }
  }

  changeFontSize(delta) {
    this.fontSize = Math.max(50, Math.min(200, this.fontSize + delta));
    document.documentElement.style.fontSize = `${this.fontSize}%`;
    localStorage.setItem('fontSize', this.fontSize);
    
    this.announce(`Tamaño de fuente: ${this.fontSize}%`);
  }

  resetFontSize() {
    this.fontSize = 100;
    document.documentElement.style.fontSize = '100%';
    localStorage.setItem('fontSize', this.fontSize);
    
    this.announce('Tamaño de fuente restablecido');
  }

  setupEventListeners() {
    // Toggle carrito
    const toggleCarrito = document.getElementById('toggle-carrito');
    if (toggleCarrito) {
      toggleCarrito.addEventListener('click', () => {
        const carritoContent = document.getElementById('carrito-content');
        const isExpanded = toggleCarrito.getAttribute('aria-expanded') === 'true';
        
        toggleCarrito.setAttribute('aria-expanded', !isExpanded);
        toggleCarrito.textContent = isExpanded ? '+' : '−';
        
        if (carritoContent) {
          carritoContent.style.display = isExpanded ? 'none' : 'block';
        }
      });
    }
  }

  enhanceFocusIndicators() {
    const style = document.createElement('style');
    style.textContent = `
      .keyboard-navigation :focus {
        outline: 3px solid #0066cc !important;
        outline-offset: 2px !important;
        box-shadow: 0 0 0 4px rgba(0, 102, 204, 0.3) !important;
      }
      
      .keyboard-navigation button:focus,
      .keyboard-navigation a:focus,
      .keyboard-navigation input:focus {
        transform: scale(1.02);
        transition: transform 0.2s;
      }
    `;
    document.head.appendChild(style);
  }

  checkInitialState() {
    // Verificar si ya está en modo alto contraste
    if (this.isHighContrast) {
      setTimeout(() => {
        this.announce('Modo alto contraste activado', 'polite');
      }, 1000);
    }
  }

  announce(message, priority = 'polite') {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.classList.add('sr-announcement');
    
    if (!document.querySelector('#sr-announcement-styles')) {
      const style = document.createElement('style');
      style.id = 'sr-announcement-styles';
      style.textContent = `
        .sr-announcement {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
      `;
      document.head.appendChild(style);
    }
    
    announcement.textContent = message;
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      if (announcement.parentNode) {
        announcement.parentNode.removeChild(announcement);
      }
    }, 1000);
  }
}

// Inicializar módulo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    window.accessibilityModule = new AccessibilityModule();
  });
} else {
  window.accessibilityModule = new AccessibilityModule();
}