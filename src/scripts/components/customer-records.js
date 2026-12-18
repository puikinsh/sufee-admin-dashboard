// The same starter rows are rendered by Handlebars and read on demand by search.
export function readCustomers(body) {
  const original = [...body.rows].map(row => ({
    name: row.querySelector('.fw-semibold').textContent.trim(),
    email: row.querySelector('small').textContent.trim(),
    company: row.cells[1].textContent.trim(),
    status: row.querySelector('.badge').textContent.trim(),
    value: Number(row.cells[3].textContent.replace(/[^\d.]/g, ''))
  }));
  let customers = original;
  try {
    const saved = JSON.parse(localStorage.getItem('sufee.actions.v1.customers'));
    if (Array.isArray(saved)) {
      customers = saved;
    }
  } catch {
    // Serve starter leads when local storage is unavailable.
  }
  return customers.map((customer, i) => ({ id: `lead-${i}`, ...customer }));
}

export const phrase = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;

let starterTable;
export async function searchCustomers(query = '') {
  if (!starterTable) {
    const { default: rows } = await import('../../components/crm-customers.html?raw');
    const template = document.createElement('template');
    template.innerHTML = `<table>${rows}</table>`;
    starterTable = template.content.querySelector('tbody');
  }
  const group = phrase('CRM leads', 'Clientes potenciales', 'العملاء المحتملون');
  const normalize = value => value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  const terms = normalize(query.trim()).split(/\s+/);
  return readCustomers(starterTable)
    .map(customer => ({
      group,
      title: customer.name,
      detail: [customer.company, customer.email, customer.status, `$${customer.value}`].join(' · '),
      href: `dashboard-crm.html?customer=${encodeURIComponent(customer.id)}`
    }))
    .filter(item => {
      const text = normalize([group, item.title, item.detail].join(' '));
      return terms.every(term => text.includes(term));
    });
}
