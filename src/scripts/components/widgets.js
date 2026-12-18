// Widget Manager Component - Dashboard widgets functionality
import { bindTraffic } from './traffic.js';
import { WorldMap } from './world-map.js';

export class WidgetManager {
  // Fallback datasets used when a widget canvas has no `data-values` attribute.
  // Indexed by the canvas's 1-based position; cycles for canvases beyond the 4th.
  static DEFAULT_CHART_DATA = [
    [65, 59, 84, 84, 51, 55, 40, 65, 59, 84],
    [28, 48, 40, 59, 86, 27, 90, 28, 48, 40],
    [45, 25, 16, 36, 67, 18, 76, 45, 25, 16],
    [12, 19, 27, 43, 52, 31, 48, 12, 19, 27]
  ];

  constructor() {
    this.widgets = new Map();
    this.charts = new Map();
    this.Chart = null;
    this.init();
  }

  async init() {
    // Widget Manager initialized

    // Load Chart.js first
    await this.loadChartJS();

    // Initialize components
    this.initializeCounters();
    await this.initializeWidgetCharts();
    await this.initializeTrafficChart();
    await this.initializeWorldMap();
  }

  async loadChartJS() {
    // Dynamically import Chart.js with all components
    const chartModule = await import('chart.js');
    this.Chart = chartModule.Chart;

    // Register all Chart.js components
    this.Chart.register(...chartModule.registerables);
  }

  initializeCounters() {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const candidates = document.querySelectorAll('.count, .card-title');

    const targets = [];
    for (const el of candidates) {
      const text = el.textContent.trim();
      if (!/^\d/.test(text)) {
        continue;
      }
      const target = parseInt(text.replace(/,/g, ''), 10);
      if (!Number.isFinite(target)) {
        continue;
      }
      el.dataset.counterTarget = String(target);
      targets.push(el);
    }

    if (reduceMotion || targets.length === 0) {
      // The static text already shows the target — leave it.
      return;
    }

    // Animate only when the element scrolls into view (one-shot per element).
    const observer = new IntersectionObserver(
      (entries, obs) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) {
            continue;
          }
          this.runCounterAnimation(entry.target);
          obs.unobserve(entry.target);
        }
      },
      { threshold: 0.5 }
    );

    for (const el of targets) {
      observer.observe(el);
    }
  }

  runCounterAnimation(element) {
    const target = Number(element.dataset.counterTarget);
    if (!Number.isFinite(target)) {
      return;
    }
    const duration = 1500;
    const start = performance.now();
    element.textContent = '0';

    const tick = now => {
      const progress = Math.min(1, (now - start) / duration);
      // Quadratic ease-out
      const eased = 1 - (1 - progress) * (1 - progress);
      element.textContent = Math.floor(target * eased).toLocaleString();
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        element.textContent = target.toLocaleString();
      }
    };

    requestAnimationFrame(tick);
  }

  initializeWidgetCharts() {
    if (!this.Chart) {
      // Chart.js not loaded, skipping widget charts
      return;
    }

    const chartElements = document.querySelectorAll('[id^="widgetChart"]');

    chartElements.forEach((canvas, index) => {
      try {
        this.createWidgetChart(canvas, index + 1);
      } catch {
        // Failed to create widget chart
      }
    });
  }

  // Read chart values from `data-values="65,59,84,..."` on the canvas, or
  // fall back to a built-in dataset keyed by 1-based widget index.
  resolveWidgetChartValues(canvas, index) {
    const attr = canvas.dataset.values;
    if (attr) {
      const parsed = attr
        .split(',')
        .map(s => Number(s.trim()))
        .filter(n => Number.isFinite(n));
      if (parsed.length > 0) {
        return parsed;
      }
    }
    return WidgetManager.DEFAULT_CHART_DATA[(index - 1) % WidgetManager.DEFAULT_CHART_DATA.length];
  }

  createWidgetChart(canvas, index) {
    if (!canvas) {
      // Widget chart canvas not found
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      // Could not get context for widget chart
      return;
    }

    // Destroy existing chart if it exists
    if (this.charts.has(canvas.id)) {
      this.charts.get(canvas.id).destroy();
    }

    const values = this.resolveWidgetChartValues(canvas, index);
    const data = this.buildWidgetChartData(values);

    // Creating widget chart

    const chart = new this.Chart(ctx, {
      type: 'line',
      data: data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            enabled: false
          }
        },
        scales: {
          x: {
            display: false,
            grid: {
              display: false
            }
          },
          y: {
            display: false,
            grid: {
              display: false
            }
          }
        },
        elements: {
          point: {
            radius: 0,
            hoverRadius: 0
          },
          line: {
            borderWidth: 2,
            tension: 0.4
          }
        },
        animation: {
          duration: 1000
        }
      }
    });

    // Store chart reference
    this.charts.set(canvas.id, chart);

    // Widget chart created successfully
  }

  buildWidgetChartData(values) {
    return {
      labels: Array(values.length).fill(''),
      datasets: [
        {
          data: values,
          borderColor: 'rgba(255, 255, 255, 0.8)',
          backgroundColor: 'rgba(255, 255, 255, 0.1)',
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 0
        }
      ]
    };
  }

  initializeTrafficChart() {
    const trafficCanvas = document.getElementById('trafficChart');
    if (!trafficCanvas || !this.Chart) {
      return;
    }

    try {
      const ctx = trafficCanvas.getContext('2d');
      const styles = getComputedStyle(trafficCanvas);
      this.unbindTraffic?.();

      // Destroy existing chart if it exists
      if (this.charts.has('trafficChart')) {
        this.charts.get('trafficChart').destroy();
      }

      const chart = new this.Chart(ctx, {
        type: 'line',
        data: {
          labels: [],
          datasets: [
            {
              label: 'Visits',
              data: [],
              borderColor: styles.getPropertyValue('--bs-primary'),
              backgroundColor: `rgba(${styles.getPropertyValue('--bs-primary-rgb')}, .1)`,
              fill: true,
              tension: 0.4,
              pointRadius: 4,
              pointHoverRadius: 6
            },
            {
              label: 'Pageviews',
              data: [],
              borderColor: styles.getPropertyValue('--bs-success'),
              backgroundColor: `rgba(${styles.getPropertyValue('--bs-success-rgb')}, .1)`,
              fill: true,
              tension: 0.4,
              pointRadius: 4,
              pointHoverRadius: 6
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              display: true
            },
            tooltip: {
              mode: 'index',
              intersect: false
            }
          },
          scales: {
            x: {
              display: true,
              grid: {
                display: false
              },
              ticks: {
                color: () => this.Chart.defaults.color
              }
            },
            y: {
              display: true,
              grid: {
                color: () => this.Chart.defaults.borderColor
              },
              ticks: {
                color: () => this.Chart.defaults.color
              }
            }
          },
          elements: {
            line: {
              borderWidth: 2
            }
          },
          interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false
          }
        }
      });

      this.charts.set('trafficChart', chart);
      this.unbindTraffic = bindTraffic(chart);
    } catch {
      // Failed to initialize traffic chart
    }
  }

  // Handle window resize
  handleResize() {
    this.charts.forEach(chart => {
      if (chart && typeof chart.resize === 'function') {
        chart.resize();
      }
    });
  }

  initializeWorldMap() {
    const worldMapContainer = document.getElementById('worldMap');
    if (!worldMapContainer) {
      // World map container not found
      return;
    }

    try {
      const worldMap = new WorldMap('worldMap', {
        height: 320,
        showCountryNames: true,
        backgroundColor: 'white'
      });

      this.widgets.set('worldMap', worldMap);
      // World map initialized successfully
    } catch {
      // Failed to initialize world map
      // Show fallback content
      worldMapContainer.innerHTML = `
        <div class="d-flex align-items-center justify-content-center h-100 bg-light rounded">
          <div class="text-center text-muted">
            <i class="fas fa-globe fa-3x mb-3 opacity-50"></i>
            <div class="h6">Interactive World Map</div>
            <small>Global visitor statistics</small>
          </div>
        </div>
      `;
    }
  }

  destroy() {
    this.unbindTraffic?.();
    // Destroy all charts
    this.charts.forEach(chart => {
      if (chart && typeof chart.destroy === 'function') {
        chart.destroy();
      }
    });

    // Destroy all widgets
    this.widgets.forEach(widget => {
      if (widget && typeof widget.destroy === 'function') {
        widget.destroy();
      }
    });

    this.charts.clear();
    this.widgets.clear();
  }
}
