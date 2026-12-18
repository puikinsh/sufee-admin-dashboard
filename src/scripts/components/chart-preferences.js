// Translate the canvas display only. Exports and filters use the original data.
function localizeChartLabels(Chart) {
  const legends = Chart.defaults.plugins.legend.labels;
  const generate = legends.generateLabels;
  const ticks = Chart.defaults.scales.category.ticks;
  const format = ticks.callback;
  const labels = {
    products: ['Productos', 'المنتجات'],
    services: ['Servicios', 'الخدمات'],
    sales: ['Ventas', 'المبيعات'],
    revenue: ['Ingresos', 'الإيرادات'],
    profit: ['Beneficio', 'الأرباح'],
    visits: ['Visitas', 'الزيارات'],
    pageviews: ['Páginas vistas', 'مشاهدات الصفحات'],
    'new users': ['Nuevos usuarios', 'المستخدمون الجدد']
  };
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec'
  ];
  function localize(value) {
    const lang = document.documentElement.lang;
    if (lang === 'en' || typeof value !== 'string') {
      return value;
    }
    const month = months.indexOf(value);
    if (month >= 0) {
      return new Date(2026, month, 1).toLocaleString(lang, { month: 'short' });
    }
    if (/^Day \d+$/.test(value)) {
      return value.replace('Day', lang === 'ar' ? 'اليوم' : 'Día');
    }
    return labels[value.toLowerCase()]?.[lang === 'es' ? 0 : 1] || value;
  }
  ticks.callback = function (...args) {
    return localize(format.apply(this, args));
  };
  legends.generateLabels = function (...args) {
    return generate.apply(this, args).map(item => ({ ...item, text: localize(item.text) }));
  };
}

export function bindChartPreferences(Chart) {
  localizeChartLabels(Chart);
  function refresh() {
    const root = document.documentElement;
    const style = getComputedStyle(root);
    Chart.defaults.color = style.getPropertyValue('--legacy-muted').trim();
    Chart.defaults.borderColor = style.getPropertyValue('--legacy-line').trim();
    Chart.defaults.locale = root.lang;
    Chart.defaults.plugins.legend.rtl = root.dir === 'rtl';
    Object.values(Chart.instances).forEach(chart => chart.update('none'));
  }
  refresh();
  window.addEventListener('legacychange', refresh);
}
