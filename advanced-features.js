// ====================================
// Advanced Features for KLMaterial Study Hub
// ====================================

// 1. Theme Switcher with Persistence
class ThemeManager {
  constructor() {
    const saved = localStorage.getItem('klm-theme-v1') || localStorage.getItem('theme');
    this.theme = saved === 'light' ? 'light' : 'dark';
    this.init();
  }

  init() {
    // Only render the floating toggle on pages without the navbar toggle (e.g. 404/offline/privacy)
    const hasNavbarToggle = Boolean(document.querySelector('.nav-container'));
    if (!hasNavbarToggle && !document.getElementById('themeToggle')) {
      this.createToggleButton();
      this.attachEventListeners();
    }
    this.applyTheme(this.theme);
  }

  createToggleButton() {
    const themeToggle = document.createElement('button');
    themeToggle.id = 'themeToggle';
    themeToggle.className = 'theme-toggle';
    themeToggle.innerHTML = `
      <svg class="sun-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="5"></circle>
        <line x1="12" y1="1" x2="12" y2="3"></line>
        <line x1="12" y1="21" x2="12" y2="23"></line>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
        <line x1="1" y1="12" x2="3" y2="12"></line>
        <line x1="21" y1="12" x2="23" y2="12"></line>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
      </svg>
      <svg class="moon-icon" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
      </svg>
    `;
    themeToggle.title = 'Toggle Theme';
    themeToggle.setAttribute('aria-label', 'Toggle colour theme');
    document.body.appendChild(themeToggle);
  }

  applyTheme(theme) {
    const resolved = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', resolved);
    document.documentElement.style.colorScheme = resolved;
    this.theme = resolved;
    try {
      localStorage.setItem('klm-theme-v1', resolved);
      localStorage.setItem('theme', resolved);
    } catch (e) {}
  }

  toggleTheme() {
    const newTheme = this.theme === 'dark' ? 'light' : 'dark';
    this.applyTheme(newTheme);
  }

  attachEventListeners() {
    const toggleBtn = document.getElementById('themeToggle');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggleTheme());
    }
  }
}

// 2. Scroll Reveal Animations
class ScrollReveal {
  constructor() {
    this.elements = [];
    this.init();
  }

  init() {
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          this.observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    this.observe();
  }

  observe() {
    // Skip elements already animated via .stagger / .stagger-item to avoid double opacity hiding
    const selectors = ['.card', '.about-section', '.contact-card-modern', '.stat-card', '.feature-item', '.year-card', '.resource-card', '.repeat-card', '.stat-item', '.category-btn', '.glass-card', '.profile-card', '.text-card', '.feature-card'];

    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(el => {
        if (el.classList.contains('stagger') || el.classList.contains('stagger-item')) return;
        if (!el.classList.contains('revealed')) {
          el.classList.add('reveal-on-scroll');
          this.observer.observe(el);
        }
      });
    });
  }
}

// 5. Scroll Progress Indicator
class ScrollProgress {
  constructor() {
    this._ticking = false;
    this.createProgressBar();
    this.updateProgress();
    this.attachEventListeners();
  }

  createProgressBar() {
    const progressBar = document.createElement('div');
    progressBar.id = 'scrollProgress';
    progressBar.className = 'scroll-progress';
    document.body.appendChild(progressBar);
  }

  updateProgress() {
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = height > 0 ? (winScroll / height) * 100 : 0;

    const progressBar = document.getElementById('scrollProgress');
    if (progressBar) {
      progressBar.style.width = scrolled + '%';
    }
    this._ticking = false;
  }

  attachEventListeners() {
    window.addEventListener('scroll', () => {
      if (!this._ticking) {
        this._ticking = true;
        requestAnimationFrame(() => this.updateProgress());
      }
    }, { passive: true });
  }
}

// 6. Hero Typing Effect
class TypeWriter {
  constructor(el, phrases, opts = {}) {
    this.el = el;
    this.phrases = phrases;
    this.typeSpeed = opts.typeSpeed || 60;
    this.deleteSpeed = opts.deleteSpeed || 35;
    this.pauseAfterType = opts.pauseAfterType || 2000;
    this.pauseAfterDelete = opts.pauseAfterDelete || 400;
    this.index = 0;
    this.charIndex = 0;
    this.isDeleting = false;
    if (this.el) this.tick();
  }

  tick() {
    const current = this.phrases[this.index];
    if (this.isDeleting) {
      this.charIndex--;
      this.el.textContent = current.substring(0, this.charIndex);
      if (this.charIndex === 0) {
        this.isDeleting = false;
        this.index = (this.index + 1) % this.phrases.length;
        setTimeout(() => this.tick(), this.pauseAfterDelete);
        return;
      }
      setTimeout(() => this.tick(), this.deleteSpeed);
    } else {
      this.charIndex++;
      this.el.textContent = current.substring(0, this.charIndex);
      if (this.charIndex === current.length) {
        this.isDeleting = true;
        setTimeout(() => this.tick(), this.pauseAfterType);
        return;
      }
      setTimeout(() => this.tick(), this.typeSpeed);
    }
  }
}

// 8. PWA Install Prompt
class PWAInstallPrompt {
  constructor() {
    this.deferredPrompt = null;
    this.banner = null;
    this.init();
  }

  init() {
    // Track visit count
    const visits = parseInt(localStorage.getItem('klm-visits') || '0', 10) + 1;
    localStorage.setItem('klm-visits', visits.toString());

    // Listen for beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      // Show banner on 2nd visit or later
      if (visits >= 2 && !localStorage.getItem('klm-pwa-dismissed')) {
        setTimeout(() => this.showBanner(), 3000);
      }
    });
  }

  showBanner() {
    this.banner = document.createElement('div');
    this.banner.className = 'pwa-install-banner';
    const pwaIcon = window.KLIcons ? window.KLIcons.ui('download', 15) : '';
    this.banner.innerHTML = `
      <span class="pwa-text">${pwaIcon} Install KL Material for offline access</span>
      <button class="pwa-install-btn" id="pwa-install-btn">Install</button>
      <button class="pwa-dismiss-btn" id="pwa-dismiss-btn" aria-label="Dismiss">✕</button>
    `;
    document.body.appendChild(this.banner);

    // Slide in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        this.banner.classList.add('visible');
      });
    });

    // Install button
    this.banner.querySelector('#pwa-install-btn').addEventListener('click', async () => {
      if (this.deferredPrompt) {
        this.deferredPrompt.prompt();
        const result = await this.deferredPrompt.userChoice;
        if (result.outcome === 'accepted') {
          localStorage.setItem('klm-pwa-dismissed', 'true');
        }
        this.deferredPrompt = null;
      }
      this.hideBanner();
    });

    // Dismiss button
    this.banner.querySelector('#pwa-dismiss-btn').addEventListener('click', () => {
      localStorage.setItem('klm-pwa-dismissed', 'true');
      this.hideBanner();
    });

    // Auto-hide after 10s
    setTimeout(() => this.hideBanner(), 10000);
  }

  hideBanner() {
    if (this.banner) {
      this.banner.classList.remove('visible');
      setTimeout(() => this.banner.remove(), 500);
    }
  }
}

// Initialize all features when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Theme Manager
  new ThemeManager();

  // Scroll Reveal (unless reduced motion)
  if (!reducedMotion) {
    new ScrollReveal();
  }

  // Scroll Progress
  new ScrollProgress();

  // Hero Typing Effect (homepage only)
  const typedEl = document.getElementById('typed-text');
  if (typedEl) {
    new TypeWriter(typedEl, [
      'Study smarter, not harder',
      'Your CSE journey starts here',
      '100+ materials, always free',
      'Built for KL University students'
    ]);
  }

  // PWA Install Prompt
  new PWAInstallPrompt();
});

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const href = this.getAttribute('href');
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});
