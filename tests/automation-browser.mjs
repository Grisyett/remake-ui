import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1220, height: 800 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(8000);
  const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
  const stage = page.locator('.detail-stage').first();
  for (const lang of ['es', 'en']) {
    await page.goto(url + '?lang=' + lang + '#/component/MetricGroup');
    const rows = stage.locator('.rm-catalog-row');
    await rows.last().getByRole('button').press('Enter');
    assert.equal(await rows.last().getAttribute('aria-current'), 'true');
    const group = rows.last().locator('.rm-metric-group');
    assert.ok(await group.getAttribute('aria-label'));
    const centers = await group.locator('.rm-metric-group__item').evaluateAll(items =>
      items.map(item => item.getBoundingClientRect().top));
    assert.equal(centers.length, 2);
    assert.equal(centers[0], centers[1]);

    await page.goto(url + '?lang=' + lang + '#/component/ConditionBuilder');
    const field = stage.locator('.condition-builder__field [role=combobox]').first();
    await field.fill('priority');
    const list = page.locator('.base-search-select__listbox.popup-list');
    await list.waitFor();
    assert.notEqual(await list.evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
    await page.keyboard.press('Escape');
    console.log(lang, 'metric groups and condition popups passed');
  }
} finally {
  await browser.close();
}
