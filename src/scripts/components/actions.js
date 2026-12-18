import { readCustomers } from './customer-records.js';

// Small local demo forms. Use DOM properties for all user-entered strings.
const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
const all = (selector, root = document) => [...root.querySelectorAll(selector)];
const key = name => `sufee.actions.v1.${name}`;

function read(name, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key(name))) ?? fallback;
  } catch {
    return fallback;
  }
}

function save(name, value) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
  } catch {
    panel(
      t(
        'Changes only last until reload.',
        'Los cambios duran hasta recargar.',
        'التغييرات مؤقتة حتى إعادة التحميل.'
      )
    );
  }
}

function download(filename, data, type = 'text/plain') {
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(new window.Blob([data], { type }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function csv(filename, rows, sep = ',') {
  const quote = value =>
    `"${String(value)
      .replace(/^[\s]*[=+@-]/, "'$&")
      .replace(/"/g, '""')}"`;
  download(
    filename,
    `\uFEFF${rows.map(row => row.map(quote).join(sep)).join('\r\n')}`,
    'text/csv;charset=utf-8'
  );
}

function panel(title, fields, submit, action, summary = '') {
  const dialog = document.createElement('dialog');
  dialog.className = 'card p-3 shadow';
  dialog.style.cssText =
    'width:min(440px,92vw);margin:auto;max-height:88dvh;overflow:auto;background:var(--m-surface,var(--bs-body-bg));color:var(--m-text,var(--bs-body-color));';
  dialog.setAttribute('aria-label', title);
  const form = document.createElement('form');
  const heading = document.createElement('h4');
  heading.className = 'mb-3';
  heading.textContent = title;
  form.append(heading);
  if (summary) {
    const body = document.createElement('p');
    body.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
    body.textContent = summary;
    form.append(body);
  }
  for (const [name, text, type = 'text', value = '', optional = false] of fields) {
    const label = document.createElement('label');
    label.className = 'd-block mb-3';
    label.textContent = text;
    const input = document.createElement(
      Array.isArray(type) ? 'select' : type === 'textarea' ? 'textarea' : 'input'
    );
    input.className = 'form-control mt-1';
    if (Array.isArray(type)) {
      for (const choice of type) {
        input.add(new window.Option(choice, choice));
      }
    } else if (type !== 'textarea') {
      input.type = type;
      if (type === 'number') {
        input.min = 0;
        input.step = '0.01';
      }
    } else {
      input.rows = 4;
    }
    input.name = name;
    input.required = !optional;
    if (value !== '') {
      input.value = value;
    }
    input.maxLength = type === 'textarea' ? 8000 : 160;
    label.append(input);
    form.append(label);
  }
  const footer = document.createElement('div');
  footer.className = 'd-flex justify-content-end gap-2 flex-wrap';
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'btn btn-outline-secondary';
  close.textContent = submit ? t('Cancel', 'Cancelar', 'إلغاء') : t('Close', 'Cerrar', 'إغلاق');
  close.onclick = () => dialog.close();
  footer.append(close);
  if (submit) {
    const button = document.createElement('button');
    button.className = 'btn btn-primary';
    button.textContent = action || t('Save', 'Guardar', 'حفظ');
    footer.append(button);
  }
  form.onsubmit = event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    for (const [name, value] of Object.entries(values)) {
      values[name] = value.trim();
      if (form.elements.namedItem(name).required && !values[name]) {
        form.elements.namedItem(name).value = '';
        form.reportValidity();
        return;
      }
    }
    dialog.close();
    submit?.(values);
  };
  form.append(footer);
  dialog.append(form);
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  return form;
}

const nameField = t('Name', 'Nombre', 'الاسم');
const emailField = t('Email', 'Correo', 'البريد الإلكتروني');
const statusField = t('Status', 'Estado', 'الحالة');
const localOnly = t(
  'Demo only. Saved on this device.',
  'Demostración. Guardado en este dispositivo.',
  'تجربة محلية على هذا الجهاز فقط.'
);

// Basic examples and the pageable product catalog share their row actions.
// Keep the original cells, icons and badge markup, and store plain values only.
export function bindRows(table, catalog) {
  const product = !!catalog;
  const user = !!table.querySelector('#checkAll');
  const store = product ? 'products' : user ? 'users' : 'invoices';
  const changes = read(store, {});
  const headers = all('thead th', table).map(h => h.textContent.trim());
  const rows = all('tbody tr', table);
  const columns = headers.slice(product ? 0 : 1, -1);
  const target = cell => cell.querySelector('span') || cell;
  const fields = row => [...row.cells].slice(product ? 0 : 1, -1).map(target);
  const choices = {
    products: ['Available', 'Low Stock', 'Out of Stock'],
    users: ['Active', 'Pending', 'Inactive'],
    invoices: ['Paid', 'Pending', 'Overdue']
  }[store];
  const actions = [
    t('View', 'Ver', 'عرض'),
    t('Edit', 'Editar', 'تعديل'),
    t('Delete', 'Eliminar', 'حذف')
  ];

  function apply(row, values) {
    fields(row).forEach((element, index) => {
      element.textContent = values[index];
      if (index === columns.length - 1) {
        const color =
          ['success', 'warning', 'danger'][choices.indexOf(values[index])] || 'secondary';
        element.className = `badge bg-${color}`;
      }
    });
  }

  rows.forEach((row, index) => {
    if (changes[index] === null) {
      return row.remove();
    }
    if (Array.isArray(changes[index])) {
      apply(row, changes[index]);
    }
    all('button', row).forEach(button => {
      button.dataset.record = index;
      button.title =
        actions[button.querySelector('.fa-eye') ? 0 : button.querySelector('.fa-edit') ? 1 : 2];
    });
  });

  table.addEventListener('click', event => {
    const button = event.target.closest('button[data-record]');
    if (!button) {
      return;
    }
    const row = button.closest('tr');
    const index = button.dataset.record;
    const values = fields(row).map(cell => cell.textContent.trim());
    const summary = values.map((value, i) => `${columns[i]} · ${value}`).join('\n');
    function update(next) {
      changes[index] = next;
      save(store, changes);
      if (next) {
        apply(row, next);
      } else {
        row.remove();
      }
      if (product) {
        const original = catalog.data.findIndex(cells =>
          cells.at(-1).includes(`data-record="${index}"`)
        );
        if (original < 0) {
          return;
        }
        if (next) {
          catalog.data[original] = [...row.cells].map(cell => cell.innerHTML);
        } else {
          catalog.data.splice(original, 1);
        }
        catalog.search(catalog.searchInput?.value || '');
        if (catalog.sortColumn !== null) {
          catalog.sortDirection = catalog.sortDirection === 'asc' ? 'desc' : 'asc';
          catalog.sort(catalog.sortColumn);
        }
      }
    }
    if (button.querySelector('.fa-eye')) {
      return panel(actions[0], [], null, null, summary);
    }
    if (button.querySelector('.fa-trash')) {
      return panel(actions[2], [], () => update(null), actions[2], summary);
    }
    const inputs = columns.map((column, i) => {
      let type = 'text';
      if (i === columns.length - 1) {
        type = [...new Set([values[i], ...choices])];
      }
      if (i === (user ? 1 : 2) && !product) {
        type = 'email';
      }
      if (product && i === 3) {
        type = 'number';
      }
      return [`field${i}`, column, type, values[i]];
    });
    panel(actions[1], inputs, data => update(Object.values(data)));
  });
}

export function crm(Chart) {
  const root = document.querySelector('main');
  const body = root.querySelector('tbody');
  const template = body.rows[0].cloneNode(true);
  const customers = readCustomers(body);
  const timeline = root.querySelector('.timeline');
  const activity = read('activity', []);
  const formatMoney = value => `$${Number(value).toLocaleString('en-US')}`;
  const add = root.querySelector('.fa-plus').closest('button');
  const company = t('Company', 'Empresa', 'الشركة');
  const deal = t('Deal value', 'Valor', 'القيمة');
  const headings = [nameField, emailField, company, statusField, deal];

  function log(text) {
    activity.unshift(`${new Date().toLocaleString()} · ${text}`);
    save('activity', activity);
    showActivity();
  }
  function showActivity() {
    all('[data-activity]', timeline).forEach(p => p.remove());
    for (const text of activity.slice(0, 4).reverse()) {
      const p = document.createElement('p');
      p.dataset.activity = '';
      p.className = 'mb-3 small text-break';
      p.textContent = text;
      timeline.prepend(p);
    }
  }
  function edit(title, customer = {}, index) {
    panel(
      title,
      [
        ['name', nameField, 'text', customer.name],
        ['email', emailField, 'email', customer.email],
        ['company', company, 'text', customer.company],
        ['status', statusField, ['Pending', 'Active', 'Inactive'], customer.status],
        ['value', deal, 'number', customer.value ?? 0]
      ],
      data => {
        if (index === undefined) {
          customers.unshift({ id: `local-${Date.now()}`, ...data });
        } else {
          Object.assign(customer, data);
        }
        save('customers', customers);
        log(`${title} · ${data.name} · ${data.company}`);
        render();
        body.scrollIntoView({ block: 'center' });
      },
      null,
      localOnly
    );
  }
  function render() {
    body.replaceChildren();
    customers.forEach((entry, index) => {
      const row = template.cloneNode(true);
      row.querySelector('img').src = `images/avatar/${(index % 4) + 1}.jpg`;
      row.querySelector('.fw-semibold').textContent = entry.name;
      row.querySelector('small').textContent = entry.email;
      row.cells[1].textContent = entry.company;
      const badge = row.querySelector('.badge');
      badge.textContent = entry.status;
      badge.className = `badge bg-${
        { Active: 'success', Pending: 'warning', Inactive: 'danger' }[entry.status] || 'secondary'
      }`;
      row.cells[3].textContent = formatMoney(entry.value);
      const [view, change] = all('button', row);
      view.onclick = () => {
        const details = panel(
          entry.name,
          [],
          null,
          null,
          [entry.email, entry.company, entry.status, formatMoney(entry.value)].join('\n')
        );
        const follow = document.createElement('div');
        follow.className = 'mb-3';
        follow.dataset.flowMessage = JSON.stringify({
          kind: 'lead',
          threadId: 'crm',
          messageId: entry.id,
          title: entry.name
        });
        details.lastElementChild.before(follow);
      };
      change.onclick = () => edit(change.title, entry, index);
      body.append(row);
    });
  }
  add.onclick = () => edit(add.textContent.trim());
  render();
  showActivity();
  const id = new URLSearchParams(window.location.search).get('customer');
  const selected = customers.findIndex(customer => customer.id === id);
  if (selected !== -1) {
    const row = body.rows[selected];
    row.scrollIntoView({ block: 'center' });
    row.querySelector('button').click();
  }

  const quick = all('.card-body.text-center.py-4 button', root);
  quick.forEach((button, index) => {
    button.onclick = () => {
      if (index === 1) {
        return window.location.assign('index.html?tool=compose');
      }
      if (index === 3) {
        return window.location.assign('index.html?tool=projects');
      }
      const title = button.closest('.card').querySelector('h5').textContent;
      panel(
        title,
        [
          ['name', nameField],
          ['date', t('When', 'Fecha', 'التاريخ'), 'datetime-local']
        ],
        data => {
          log(`${title} · ${data.name} · ${data.date.replace('T', ' ')}`);
          timeline.scrollIntoView({ block: 'center' });
        },
        null,
        localOnly
      );
    };
  });
  all('.widget-chart canvas', root).forEach(canvas => {
    const card = canvas.closest('.card');
    const [details, output, refresh] = all('.dropdown-item', card);
    const chart = Chart.getChart(canvas);
    const rows = () => chart.data.labels.map((label, i) => [label, chart.data.datasets[0].data[i]]);
    const title = card.querySelector('p').textContent.trim();
    details.onclick = event => {
      event.preventDefault();
      panel(
        title,
        [],
        null,
        null,
        rows()
          .map(pair => pair.join(' · '))
          .join('\n')
      );
    };
    output.onclick = event => {
      event.preventDefault();
      csv(`${canvas.id}.csv`, [['Period', title], ...rows()]);
    };
    refresh.onclick = event => {
      event.preventDefault();
      chart.reset();
      chart.update();
      card.querySelector('p').textContent = `${title} · ${new Date().toLocaleTimeString()}`;
    };
  });

  const chart = Chart.getChart('pipelineChart');
  const pipeline = chart.canvas.closest('.card');
  const periods = all('button', pipeline);
  const stages = all('.col-md-3', pipeline);
  const baseline = stages.map(stage => [
    Number(stage.querySelector('h4').textContent),
    Number(stage.querySelector('small').textContent.replace(/\D/g, ''))
  ]);
  periods.forEach((button, index) => {
    button.onclick = () => {
      periods.forEach(item => {
        item.classList.toggle('active', item === button);
        item.setAttribute('aria-pressed', String(item === button));
      });
      const weights = [
        [12, 17, 14, 21, 16, 9, 11],
        [24, 18, 30, 28],
        [20, 23, 26, 31]
      ][index];
      const scale = [1, 4, 52][index];
      chart.data.labels = weights.map((_, i) => ['D', 'W', 'Q'][index] + (i + 1));
      chart.data.datasets.forEach((dataset, i) => {
        const [count, price] = baseline[i];
        let remainder = count * scale;
        dataset.data = weights.map((weight, j) => {
          const value =
            j === weights.length - 1 ? remainder : Math.round((count * scale * weight) / 100);
          remainder -= value;
          return value;
        });
        stages[i].querySelector('h4').textContent = count * scale;
        stages[i].querySelector('small').textContent = formatMoney(price * scale);
      });
      chart.update();
    };
  });
  periods[0].click();

  all('a[href="#"]:not(.dropdown-item)', root).forEach((link, index) => {
    link.onclick = event => {
      event.preventDefault();
      const card = link.closest('.card');
      let records = activity.concat(all('.timeline > .d-flex', card).map(item => item.innerText));
      let rows = records.map(text => [text]);
      if (index === 1) {
        rows = [headings, ...customers.map(c => [c.name, c.email, c.company, c.status, c.value])];
        records = rows.slice(1).map(row => row.join(' · '));
      }
      if (index === 2) {
        records = all('.card-body > div', card).map(item => item.innerText);
        rows = records.map(text => [text]);
      }
      panel(
        link.textContent.trim(),
        [],
        () => csv('crm.csv', rows),
        t('Export CSV', 'Exportar CSV', 'تصدير CSV'),
        records.join('\n\n')
      );
    };
  });
}
