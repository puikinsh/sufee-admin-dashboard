// After npm run build and npm ci --prefix browser-tests, run node scripts/test-dashboard.mjs.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import { preview } from 'vite';

const fromKit = createRequire(new URL('../browser-tests/package.json', import.meta.url));
const { chromium } = fromKit(process.env.PLAYWRIGHT_PATH || 'playwright');
const root = fileURLToPath(new URL('../', import.meta.url));

test('Traffic chart, totals and CSV follow the selected period', async t => {
  const server = await preview({
    configFile: false,
    root,
    publicDir: false,
    build: { outDir: 'dist' },
    preview: { host: '127.0.0.1', port: 0 },
    logLevel: 'error'
  });
  t.after(() => server.close());
  const host = `http://127.0.0.1:${server.httpServer.address().port}`;
  const browser = await chromium.launch();
  t.after(() => browser.close());

  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 850 },
      reducedMotion: 'reduce'
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Keep this test local and exercise the offline behavior.
    await page.route('**/*', route =>
      new URL(route.request().url()).origin === host ? route.continue() : route.abort()
    );
    await page.goto(`${host}/index.html`);
    await exercise(page);
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1),
      true,
      `horizontal overflow at ${width}`
    );
    await verifyTools(page, host, width);
    await verifyActions(page, host);
    await verifyPreferences(page, host);
    assert.deepEqual(errors, []);
    await page.close();
  }
});

async function exercise(p) {
  await p.locator('[data-traffic-caption]').filter({ hasText: 'Last 30 days' }).waitFor();
  await p.locator('#worldMap ol[aria-label]').waitFor();
  await p.locator('label[for="day"]').click();
  await p.locator('[data-traffic-caption]').filter({ hasText: 'Last 24 hours' }).waitFor();
  const [csv] = await Promise.all([
    p.waitForEvent('download'),
    p.locator('[data-traffic-export]').click()
  ]);
  const records = (await fs.readFile(await csv.path(), 'utf8')).split(/\r?\n/);
  assert.equal(records.length, 9);
  assert.equal(
    records.slice(1).reduce((a, r) => a + Number(r.split(',')[1]), 0),
    Number((await p.locator('[data-traffic-visits]').innerText()).replace(/,/g, ''))
  );
  await p.reload();
  await p.locator('[data-traffic-caption]').filter({ hasText: 'Last 24 hours' }).waitFor();
  await p.locator('label[for="year"]').click();
  assert.equal(await p.locator('[data-traffic-caption]').innerText(), 'January to December');
  const yearTotal = await p.locator('[data-traffic-visits]').innerText();
  await p.locator('#traffic a').click();
  const period = p.locator('.native-tools select[name=filter]');
  assert.equal(await period.inputValue(), 'year');
  assert.equal(await p.locator('.native-tools .tool-metric').first().innerText(), yearTotal);
  await period.selectOption('day');
  const dailyTotal = await p.locator('.native-tools .tool-metric').first().innerText();
  await p.locator('.native-tools .tool-head a[href="index.html"]').click();
  await p.locator('[data-traffic-caption]').filter({ hasText: 'Last 24 hours' }).waitFor();
  assert.equal(await p.locator('[data-traffic-visits]').innerText(), dailyTotal);
  await p.locator('[data-note]').fill('Try an education campaign');
  await p.locator('[aria-label="Notifications"]').click();
  await p.locator('[data-updates]').first().locator('[data-mark]').click();
  await p.locator('[data-theme-toggle]').click();
  const mode = await p.locator('html').getAttribute('data-bs-theme');
  assert.equal(await p.evaluate(() => localStorage.getItem('sufee-desk-theme')), mode);
  await p.reload();
  await p.locator('#searchToggle').click();
  assert.equal(await p.locator('[data-note]').inputValue(), 'Try an education campaign');
  assert(await p.locator('[data-updates] .badge').first().isHidden());
  await p.locator('#page-search input').fill('Traffic');
  await p.keyboard.press('Enter');
  await p.waitForURL(/index.html#traffic$/);
  await p.keyboard.press('Control+k');
  await p.locator('.flow-finder input').waitFor();
  await p.keyboard.press('Escape');
  await p.locator('#searchToggle').click();
  await p.locator('#page-search input').fill('Inbox');
  assert.equal(
    await p.locator('#page-search a').first().getAttribute('href'),
    'index.html?tool=email'
  );
  await p.keyboard.press('Escape');
  await p.locator('[data-clear-note]').click();
  assert.equal(await p.locator('[data-note]').inputValue(), '');
}

async function verifyPreferences(page, host) {
  await page.goto(`${host}/index.html`);
  await page.locator('.legacy-trigger').click();
  await page.locator('#legacy-prefs label:has([value="dark"])').click();
  await page.locator('#legacy-prefs label:has([value="ar"])').click();
  const root = page.locator('html');
  assert.equal(await root.getAttribute('dir'), 'rtl');
  assert.equal(await root.getAttribute('data-bs-theme'), 'dark');
  await page.goto(`${host}/page-login.html`);
  assert.equal(await root.getAttribute('lang'), 'ar');
  assert.match(await page.locator('h1').first().innerText(), /[ء-ي]/);
  assert.equal(await root.getAttribute('data-bs-theme'), 'dark');
  await page.locator('.legacy-trigger').click();
  await page.locator('#legacy-prefs label:has([value="light"])').click();
  await page.locator('#legacy-prefs label:has([value="es"])').click();
  await page.reload();
  assert.equal(await root.getAttribute('lang'), 'es');
  assert.equal(await root.getAttribute('dir'), 'ltr');
  assert.equal(await root.getAttribute('data-bs-theme'), 'light');
  assert.match(await page.locator('h1').first().innerText(), /Bienvenid/i);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
}

async function verifyActions(page, host) {
  const panel = page.locator('dialog[open]');
  await page.goto(`${host}/dashboard-crm.html`);
  await page.locator('main .btn-primary').first().click();
  await panel.locator('[name=name]').fill('Lina Test');
  await panel.locator('[name=email]').fill('lina@example.com');
  await panel.locator('[name=company]').fill('Acme <private>');
  await panel.locator('.btn-primary').click();
  await page.reload();
  await page.locator('tbody').getByText('Lina Test').waitFor();
  assert.match(await page.locator('tbody').innerText(), /Acme <private>/);
  await page.locator('main .card-header .btn-group button').nth(1).click();
  assert.equal(await page.locator('.col-md-3.text-center h4').first().innerText(), '980');

  await page.goto(`${host}/tables-data.html`);
  await page.locator('#exportDataTable [data-record="0"]').first().click();
  await panel.locator('[name=field0]').fill('Sample product');
  await panel.locator('.btn-primary').click();
  await page.reload();
  await page.locator('#exportDataTable').getByText('Sample product').waitFor();

  await page.goto(`${host}/tables-basic.html`);
  await page.locator('main table tbody button.btn-info').first().click();
  await panel.locator('[name=field0]').fill('Lina Test');
  await panel.locator('.btn-primary').click();
  await page.reload();
  await page.locator('main table').getByText('Lina Test').waitFor();

  await page.goto(`${host}/index.html`);
  await page.locator('#searchToggle').click();
  await page.locator('#page-search input').fill('Lina Test');
  await page.locator('#page-search a[href*="dashboard-crm.html?customer="]').waitFor();
  await page.locator('#page-search button').filter({ hasText: 'Search records and pins' }).click();
  assert.equal(await page.locator('.flow-finder input').inputValue(), 'Lina Test');
  await page.locator('.flow-result[href*="dashboard-crm.html?customer="]').click();
  await panel.getByText('Lina Test', { exact: true }).waitFor();
  assert.match(await panel.innerText(), /Acme <private>/);
  await page.reload();
  await panel.getByText('Lina Test', { exact: true }).waitFor();
}

async function verifyTools(page, host, width) {
  await page.goto(`${host}/index.html`);
  const menu = page.locator('#sidebar');
  if (width < 992) {
    await page.locator('#sidebarToggleMobile').click();
  }
  await menu.locator('[data-bs-target="#toolsSubmenu"]').filter({ hasText: 'Tools' }).click();
  await menu.locator('a[href="index.html?tool=customize"]').click();
  await page.waitForURL(/index\.html\?tool=customize$/);
  await page.locator('.native-tools[data-tool="customize"][data-ready]').waitFor();
  await menu
    .locator('a[aria-current="page"][href="index.html?tool=customize"]')
    .waitFor({ state: 'attached' });
  assert.equal(await page.locator('main [data-widget-title]').count(), 3);
  assert.equal(await page.locator('main [data-widget-title]:visible').count(), 3);
}
