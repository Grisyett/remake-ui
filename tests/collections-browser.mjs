import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();
try {
  for (const locale of ['es', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = id => page.goto(url + '?lang=' + locale + '#/component/' + id);
    const stage = page.locator('.detail-stage').first();
    await open('AdaptiveSegmented');
    const control = stage.locator('.rm-adaptive-segmented');
    await stage.getByRole('radio').nth(2).click();
    const width = stage.getByRole('slider');
    await width.press('Home');
    await stage.getByRole('combobox').waitFor();
    assert.match(await stage.getByRole('combobox').innerText(), /30/);
    assert.equal(await control.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
    await width.press('End');
    await stage.getByRole('radio', { checked: true }).waitFor();
    assert.match(await stage.getByRole('radio', { checked: true }).innerText(), /30/);

    await open('CatalogRow');
    const row = stage.locator('.rm-catalog-row').first();
    const toggle = row.getByRole('switch');
    assert.equal(await toggle.evaluate(el => getComputedStyle(el).position), 'absolute');
    await toggle.click();
    assert.equal(await row.getByRole('switch').isChecked(), false);
    assert.equal(await row.locator('.rm-badge').count(), 0);
    await row.getByRole('button').press('Enter');
    await row.locator('.rm-badge').waitFor();

    const badge = await row.locator('.rm-badge').boundingBox();
    assert.ok(badge);
    await page.mouse.click(badge.x + badge.width / 2, badge.y + badge.height / 2);
    await row.locator('.rm-badge').waitFor({ state: 'hidden' });
    await page.setViewportSize({ width: 360, height: 780 });
    assert.ok(await row.evaluate(el => el.scrollWidth <= el.clientWidth + 1));

    const channel = stage.getByRole('combobox');
    await channel.click();
    await page.getByRole('option', { name: 'Beta' }).click();
    assert.match(await channel.innerText(), /Beta/);
    assert.equal(await stage.locator('.rm-badge').count(), 0);

    await open('TaskProgress');
    const bar = stage.getByRole('progressbar');
    assert.equal(await bar.getAttribute('value'), '54');
    await stage.getByRole('switch').click();
    assert.equal(await bar.getAttribute('value'), null);
    await stage.getByRole('button').click();
    await stage.locator('.rm-task-progress--cancelled').waitFor();
    await stage.getByRole('button').click();
    await bar.waitFor();
    await stage.getByRole('switch').click();
    await stage.getByRole('slider').press('End');
    await stage.locator('.rm-task-progress--succeeded').waitFor();

    await open('Avatar');
    await stage.locator('.rm-avatar').waitFor();
    assert.deepEqual(errors, []);
    console.log(locale, 'collection controls passed');
    await page.close();
  }
} finally {
  await browser.close();
}
