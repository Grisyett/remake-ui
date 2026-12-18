import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ headless: true });
const base = process.env.GALLERY_URL ?? 'http://127.0.0.1:4398/remake-ui/';
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.locator('.topbar__count').waitFor();
  assert.equal(await page.locator('.topbar__count').textContent(), '209');
  const ids = new Set();
  for (;;) {
    for (const id of await page.locator('.card-link').evaluateAll(links => links.map(link => link.dataset.entry))) ids.add(id);
    const next = page.locator('.pagination button').last();
    if (await next.isDisabled()) break;
    const previous = await page.locator('.pagination div > span').textContent();
    await next.click();
    await page.waitForFunction(value => document.querySelector('.pagination div > span')?.textContent !== value, previous);
  }
  assert.equal(ids.size, 209);
  for (const id of ids) {
    await page.evaluate(value => { location.hash = `/component/${value}`; }, id);
    await page.waitForFunction(value => document.querySelector('.detail-heading code')?.textContent === value, id);
    assert.equal(await page.locator('.detail-heading code').textContent(), id);
    await page.locator(`[data-preview="${id}"]`).first().waitFor();
  }
  assert.deepEqual(errors, []);
  console.log(`Gallery retained and rendered ${ids.size} deep routes.`);
} finally {
  await browser.close();
}
