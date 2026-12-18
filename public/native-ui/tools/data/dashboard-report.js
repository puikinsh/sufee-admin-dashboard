import { choice, label, month, number, peak, persist, read, total } from './report-tools.js';

const periods = {
  day: {
    caption: 'Last 24 hours',
    labels: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
    visits: [42, 28, 63, 135, 120, 156, 187, 116],
    views: [124, 91, 115, 370, 284, 312, 461, 259],
  },
  month: {
    caption: 'Last 30 days',
    labels: ['1–3', '4–6', '7–9', '10–12', '13–15', '16–18', '19–21', '22–24', '25–27', '28–30'],
    visits: [2950, 2567, 3397, 3388, 2014, 2230, 1862, 2869, 3575, 3334],
    views: [6180, 7120, 8645, 6430, 4875, 5398, 6571, 8853, 8123, 9865],
  },
  year: {
    caption: 'January to December',
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    visits: [21500, 18500, 27100, 19500, 25800, 23400, 27500, 28700, 25000, 29703, 31248, 34726],
    views: [41200, 37100, 49200, 39500, 61800, 62100, 47500, 65900, 67100, 78706, 69200, 81603],
  },
};
const key = 'sufee-traffic-period';
export const title = () => label('Audience performance', 'Rendimiento de la audiencia', 'أداء الجمهور');
export const question = () => label('Which period had the most visits?', '¿En qué periodo hubo más visitas?', 'ما الفترة الأكثر زيارة؟');
export const matches = text => /^(?:what was |show |summarize |compare )?(?:traffic|peak traffic|peak visits|visits|page views|busiest period)[?.!]*$/i.test(text.trim());

export function changeFilter(value) {
  return persist(key, value);
}

export function report(filter) {
  const options = [['month', label('30 days', '30 días', '٣٠ يومًا')], ['day', label('24 hours', '24 horas', '٢٤ ساعة')], ['year', label('12 months', '12 meses', '١٢ شهرًا')]];
  const selected = choice(filter ?? (read(key)), options);
  const period = periods[selected];
  const items = period.labels.map((name, i) => ({ name: selected === 'year' ? month(i) : name, visits: period.visits[i], views: period.views[i] }));
  const visits = total(items, 'visits');
  const views = total(items, 'views');
  const best = peak(items, 'visits');
  const scope = options.find(([id]) => selected === id)[1];
  const visitsLabel = label('Visits', 'Visitas', 'الزيارات');
  const viewsLabel = label('Page views', 'Páginas vistas', 'المشاهدات');
  const summary = label(
    `${best.name} led traffic with ${number(best.visits)} of ${number(visits)} visits across the last ${scope}.`,
    `${best.name} lideró el tráfico con ${number(best.visits)} de ${number(visits)} visitas en ${scope}.`,
    `تصدرت الفترة ${best.name} بعدد ${number(best.visits)} من إجمالي ${number(visits)} زيارة خلال ${scope}.`
  );
  return {
    options, selected, summary,
    stats: [
      [visitsLabel, number(visits), scope], [viewsLabel, number(views), scope],
      [label('Pages per visit', 'Páginas por visita', 'الصفحات لكل زيارة'), number(views / visits), label('Average', 'Promedio', 'المتوسط')],
      [label('Peak visits', 'Máximo de visitas', 'ذروة الزيارات'), number(best.visits), best.name],
    ],
    columns: [label('Period', 'Periodo', 'الفترة'), viewsLabel, visitsLabel],
    rows: items.map(row => ({ cells: [row.name, number(row.views), number(row.visits)], weight: row.visits })),
  };
}
