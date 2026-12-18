export default {
  slug: 'sufee', name: 'Sufee', color: '#087C71',
  mount: 'main.content-area > .container-fluid',
  hide: ':scope > .d-flex, :scope > .row',
  widgets: ':scope > .row',
  card: 'card',
  body: 'card-body',
  heading: 'h5 card-title mb-0',
  primary: 'btn btn-primary',
  secondary: 'btn btn-outline-primary',
  input: 'form-control',
  table: 'table table-hover align-middle',
  title: 'h4 mb-0',
  destinations: {
    calendar: 'index.html?tool=calendar',
    email: 'index.html?tool=email',
    compose: 'index.html?tool=compose',
    chat: 'index.html?tool=chat',
    settings: 'index.html?tool=team',
    signin: 'page-login.html',
    signup: 'page-register.html',
    crm: 'dashboard-crm.html',
    forms: 'forms-basic.html',
    tables: 'tables-data.html',
    components: 'components-catalog.html',
    analytics: 'index.html#traffic'
  }
};
