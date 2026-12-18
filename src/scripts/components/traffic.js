// One dataset drives each chart, its accessible summary and its download.
// Bucket labels are relative to the demo period, independent of the current date.
const periods = {
  day: {
    caption: 'Last 24 hours',
    labels: ['00:00', '03:00', '06:00', '09:00', '12:00', '15:00', '18:00', '21:00'],
    visits: [42, 28, 63, 135, 120, 156, 187, 116],
    views: [124, 91, 115, 370, 284, 312, 461, 259]
  },
  month: {
    caption: 'Last 30 days',
    labels: ['1–3', '4–6', '7–9', '10–12', '13–15', '16–18', '19–21', '22–24', '25–27', '28–30'],
    visits: [2950, 2567, 3397, 3388, 2014, 2230, 1862, 2869, 3575, 3334],
    views: [6180, 7120, 8645, 6430, 4875, 5398, 6571, 8853, 8123, 9865]
  },
  year: {
    caption: 'January to December',
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    visits: [21500, 18500, 27100, 19500, 25800, 23400, 27500, 28700, 25000, 29703, 31248, 34726],
    views: [41200, 37100, 49200, 39500, 61800, 62100, 47500, 65900, 67100, 78706, 69200, 81603]
  }
};

export function trafficReport(period) {
  const { caption, labels, visits, views } = periods[period];
  const sum = (total, count) => total + count;
  const rows = labels.map((label, index) => [label, visits[index], views[index]].join(','));
  return {
    caption,
    labels,
    visits,
    views,
    visitsTotal: visits.reduce(sum, 0),
    viewsTotal: views.reduce(sum, 0),
    csv: ['Period,Visits,Pageviews', ...rows].join('\r\n')
  };
}

export function bindTraffic(chart) {
  const controls = document.getElementById('traffic');
  const download = controls.querySelector('[data-traffic-export]');
  const key = 'sufee-traffic-period';
  const chosen = () => controls.querySelector('input:checked').id;
  function restore() {
    let saved;
    try {
      saved = localStorage.getItem(key);
    } catch {
      return;
    }
    const value = Object.hasOwn(periods, saved) ? saved : 'month';
    if (value !== chosen()) {
      controls.querySelector(`#${value}`).checked = true;
      render();
    }
  }
  function onStorage(event) {
    if (!event.key || event.key === key) {
      restore();
    }
  }
  function onShow(event) {
    if (event.persisted) {
      restore();
    }
  }

  function render() {
    const report = trafficReport(chosen());
    chart.data.labels = report.labels;
    chart.data.datasets[0].data = report.visits;
    chart.data.datasets[1].data = report.views;
    chart.update('none');
    controls.querySelector('[data-traffic-caption]').textContent = report.caption;
    document.querySelector('[data-traffic-visits]').textContent =
      report.visitsTotal.toLocaleString();
    document.querySelector('[data-traffic-pageviews]').textContent =
      report.viewsTotal.toLocaleString();
  }

  function changePeriod() {
    render();
    try {
      localStorage.setItem(key, chosen());
    } catch {
      // Changing period does not depend on saving preferences.
    }
  }

  function exportRows() {
    const link = document.createElement('a');
    const blob = new window.Blob([trafficReport(chosen()).csv], { type: 'text/csv;charset=utf-8' });
    link.download = `sufee-traffic-${chosen()}.csv`;
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  restore();
  render();
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', onShow);
  controls.addEventListener('change', changePeriod);
  download.addEventListener('click', exportRows);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', onShow);
    controls.removeEventListener('change', changePeriod);
    download.removeEventListener('click', exportRows);
  };
}
