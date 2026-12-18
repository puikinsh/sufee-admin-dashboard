// Use the shared preference as the source of truth. Migrate an existing
// Sufee setting once. Removing the shared value restores system mode.
const key = 'sufee-desk-theme';
const brandKey = 'sufee-desk-appearance-v1';

export class ThemeManager {
  constructor() {
    this.system = window.matchMedia('(prefers-color-scheme: dark)');
    try {
      const legacy = localStorage.getItem('sufee-theme');
      if (!localStorage.getItem(key) && ['light', 'dark'].includes(legacy)) {
        window.legacyPreferences.setMode(legacy);
      }
      if (legacy) {
        localStorage.removeItem('sufee-theme');
      }
    } catch {
      /* Use the system theme */
    }
    this.sync();
    window.addEventListener('legacychange', ({ detail }) => this.applyTheme(detail.theme));
    window.addEventListener('pageshow', e => {
      if (e.persisted) {
        this.sync();
      }
    });
    window.addEventListener('storage', e => {
      if (!e.key || e.key === key || e.key === brandKey) {
        this.sync();
      }
    });
  }

  sync() {
    const style = document.documentElement.style;
    let mode = '';
    style.removeProperty('--sufee-accent');
    try {
      mode = window.legacyPreferences?.mode ?? localStorage.getItem(key);
      const color = JSON.parse(localStorage.getItem(brandKey))?.accent;
      if (/^#[0-9a-f]{6}$/i.test(color)) {
        style.setProperty('--sufee-accent', color);
      }
    } catch {
      /* Use defaults */
    }
    this.applyTheme(
      ['dark', 'light'].includes(mode) ? mode : this.system.matches ? 'dark' : 'light'
    );
  }

  bindToggle() {
    this.button = document.querySelector('[data-theme-toggle]');
    if (!this.button) {
      return;
    }
    this.applyTheme(this.currentTheme);
    this.button.addEventListener('click', () =>
      this.setTheme(this.currentTheme === 'light' ? 'dark' : 'light')
    );
  }

  setTheme(theme) {
    window.legacyPreferences.setMode(theme);
  }

  applyTheme(theme) {
    if (this.currentTheme !== theme) {
      document.dispatchEvent(new CustomEvent('themeChanged', { detail: { theme } }));
    }
    this.currentTheme = theme;
    document.documentElement.setAttribute('data-bs-theme', theme);
    if (!this.button) {
      return;
    }
    const dark = theme === 'dark';
    this.button.querySelector('i').className = dark ? 'fa fa-sun' : 'fa fa-moon';
    this.button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
    this.button.setAttribute('aria-label', this.button.title);
  }

  getCurrentTheme() {
    return this.currentTheme;
  }
}
