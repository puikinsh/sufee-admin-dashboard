import assert from 'node:assert/strict';

export async function check(page, home) {
  await page.goto(new URL('dashboard-crm.html?customer=lead-0&lang=en', home).href);
  const host = page.locator('dialog.card[open]');
  const editor = page.locator('dialog.event-editor[open]');
  await host.locator('button.flow-event').click();
  assert.equal(await editor.locator('[name=title]').inputValue(), 'Follow up with Sarah Johnson');
  await editor.locator('button[type=submit]').click();
  await host.locator('a.flow-event').waitFor();
  await page.reload();
  await host.locator('a.flow-event').click();
  assert.equal(await editor.locator('[name=title]').inputValue(), 'Follow up with Sarah Johnson');
  await editor.locator('a.flow-back').click();
  await host.locator('a.flow-event').waitFor();
  assert.match(await host.innerText(), /Sarah Johnson/);
  assert.equal(await host.locator('button.flow-event').count(), 0);
}
