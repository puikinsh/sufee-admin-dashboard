import { searchCustomers, phrase } from './customer-records.js';

window.dashboardRecords = searchCustomers;

// Header content arrives asynchronously from the HTML partials.
export function bindHeader() {
  const header = document.querySelector('.header');
  if (!header) {
    return;
  }
  bindSearch(header);
  bindUpdates(header);
  bindLanguage(header);
}

function bindLanguage(header) {
  const label = header.querySelector('[data-language]');
  const links = header.querySelectorAll('[data-locale]');
  function sync() {
    const selected = document.documentElement.lang;
    label.textContent = ['en', 'es', 'ar'].includes(selected) ? selected.toUpperCase() : 'EN';
    links.forEach(link =>
      link.setAttribute('aria-current', String(link.dataset.locale === selected))
    );
  }
  links.forEach(link =>
    link.addEventListener('click', event => {
      event.preventDefault();
      window.legacyPreferences.setLanguage(link.dataset.locale);
    })
  );
  sync();
  window.addEventListener('legacychange', sync);
  window.addEventListener('pageshow', sync);
  window.addEventListener('storage', sync);
}

function bindSearch(header) {
  const trigger = header.querySelector('#searchToggle');
  const dialog = header.querySelector('#page-search');
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('[data-results]');
  const pages = [
    ...document.querySelectorAll('.sidebar-nav a[href$=".html"], .sidebar-nav [data-tool]')
  ].map(link => [
    link.querySelector('.nav-text')?.textContent.trim() || link.textContent.trim(),
    link.getAttribute('href')
  ]);
  pages.unshift(['Traffic report', 'index.html#traffic']);
  function link(title, url) {
    const a = document.createElement('a');
    a.className = 'list-group-item list-group-item-action text-break';
    a.textContent = title;
    a.href = url;
    return a;
  }
  function render() {
    const term = input.value.trim();
    const matches = pages.filter(([name]) => name.toLowerCase().includes(term.toLowerCase()));
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'list-group-item list-group-item-action text-primary';
    more.textContent = phrase(
      'Search records and pins',
      'Buscar registros y favoritos',
      'البحث في السجلات والمفضلة'
    );
    more.onclick = () => {
      dialog.close();
      window.dashboardFlows.open(term);
    };
    results.replaceChildren(...matches.map(([title, url]) => link(title, url)));
    if (window.dashboardFlows) {
      // Keep Enter on a matching page, but put the broader action in easy reach.
      results.insertBefore(
        more,
        term ? results.firstElementChild?.nextElementSibling || null : results.firstElementChild
      );
    }
    if (!term) {
      return;
    }
    searchCustomers(term).then(records => {
      if (input.value.trim() !== term || !dialog.open) {
        return;
      }
      const leads = records
        .slice(0, 5)
        .map(record => link(`${record.title} · ${record.detail}`, record.href));
      if (matches.length) {
        results.append(...leads);
      } else {
        results.prepend(...leads);
      }
    });
  }
  function show() {
    if (dialog.open) {
      return;
    }
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }
  trigger.addEventListener('click', show);
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target.closest('a')) {
      dialog.close();
    }
  });
  input.addEventListener('input', render);
  dialog.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      dialog.close();
      return;
    }
    const first = results.firstElementChild;
    if (e.key === 'Enter' && e.target === input) {
      e.preventDefault();
      first?.click();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next =
        e.key === 'ArrowDown'
          ? e.target === input
            ? first
            : e.target.nextElementSibling
          : e.target === input
            ? results.lastElementChild
            : e.target.previousElementSibling;
      (next || input).focus();
    }
  });
  document.addEventListener('keydown', e => {
    if (
      !e.defaultPrevented &&
      !window.dashboardFlows &&
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === 'k'
    ) {
      e.preventDefault();
      show();
    }
  });
}

function bindUpdates(header) {
  const key = 'sufee.updates.v1';
  const groups = header.querySelectorAll('[data-updates]');
  const seen = new Set();
  function render() {
    for (const group of groups) {
      const links = [...group.querySelectorAll('[data-update]')];
      const count = links.filter(link => !seen.has(link.dataset.update)).length;
      const badge = group.querySelector('.badge');
      badge.textContent = String(count);
      badge.hidden = !count;
      for (const link of links) {
        link.classList.toggle('is-new', !seen.has(link.dataset.update));
      }
      const mark = group.querySelector('[data-mark]');
      mark.disabled = !count;
      mark.textContent = count ? 'Mark all read' : 'All read';
    }
  }
  function restore() {
    try {
      const data = JSON.parse(localStorage.getItem(key));
      seen.clear();
      for (const id of Array.isArray(data) ? data : []) {
        seen.add(id);
      }
    } catch {
      /* The dropdown also works in a restricted browser. */
    }
    render();
  }
  function mark(links) {
    for (const item of links) {
      seen.add(item.dataset.update);
    }
    try {
      localStorage.setItem(key, JSON.stringify([...seen]));
    } catch {
      /* Current visit only */
    }
    render();
  }
  for (const group of groups) {
    const links = group.querySelectorAll('[data-update]');
    for (const link of links) {
      link.addEventListener('click', () => mark([link]));
    }
    group.querySelector('[data-mark]').addEventListener('click', () => mark(links));
  }
  restore();
  window.addEventListener('storage', e => {
    if (!e.key || e.key === key) {
      restore();
    }
  });
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      restore();
    }
  });
}

export function bindNotes() {
  const field = document.querySelector('[data-note]');
  if (!field) {
    return;
  }
  const key = 'sufee.campaign-note.v1';
  const status = document.querySelector('[data-note-state]');
  function restore() {
    try {
      field.value = localStorage.getItem(key) || '';
    } catch {
      /* Current visit only */
    }
    status.textContent = field.value ? 'Saved locally' : 'Private draft';
  }
  function save() {
    try {
      if (field.value) {
        localStorage.setItem(key, field.value);
      } else {
        localStorage.removeItem(key);
      }
      status.textContent = field.value ? 'Saved locally' : 'Draft cleared';
    } catch {
      status.textContent = 'Saved for this visit only';
    }
  }
  restore();
  field.addEventListener('input', save);
  document.querySelector('[data-clear-note]').addEventListener('click', () => {
    field.value = '';
    save();
    field.focus();
  });
}
