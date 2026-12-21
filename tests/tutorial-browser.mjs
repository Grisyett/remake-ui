import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();

async function checkLayout(gallery) {
  await gallery.locator('.rm-tutorial-card').first().waitFor();
  await gallery.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const overflow = await gallery.evaluate(root => [root, ...root.querySelectorAll('.rm-tutorial-card, .rm-tutorials__toolbar')]
    .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
    .map(el => [el.className, el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight]));
  assert.deepEqual(overflow, []);
}

try {
  for (const lang of ['es', 'en']) {
    const page = await browser.newPage();
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?lang=' + lang + '#/tutorials');
    const gallery = page.locator('.tutorial-lab__stage .rm-tutorials');
    const cards = gallery.locator('.rm-tutorial-card');
    const back = gallery.locator('.rm-tutorials__heading button');
    const combos = gallery.getByRole('combobox');
    for (const width of [1340, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await checkLayout(gallery);
      assert.equal(await cards.count(), 9);
    }
    const slider = page.locator('.tutorial-lab__controls input[type=range]');
    await slider.press('Home');
    await checkLayout(gallery);
    assert.equal(await page.locator('.tutorial-lab__stage').evaluate(el => el.offsetWidth), 240);
    await slider.press('End');
    const search = gallery.locator('input').first();
    await search.fill(lang === 'es' ? 'estadisticas' : 'analytics');
    assert.equal(await cards.count(), 1);
    await search.fill('zzzzzz');
    assert.equal(await cards.count(), 0);
    await gallery.getByRole('button', { name: lang === 'es' ? 'Limpiar filtros' : 'Clear filters' }).click();
    await cards.first().press('Enter');
    assert.equal(await cards.count(), 2);
    await cards.first().press('Enter');
    const footer = gallery.locator('footer');
    await footer.locator('button').last().click();
    for (const step of [1, 2, 3]) {
      assert.equal(await gallery.locator('progress').getAttribute('value'), String(step));
      await footer.locator('button').last().click();
    }
    assert.match(await footer.innerText(), /Complet/i);
    await back.click();
    assert.ok(await cards.first().evaluate(el => document.activeElement === el));
    await back.click();
    await combos.first().click();
    await page.getByRole('option', { name: 'Plugins', exact: true }).click();
    assert.equal(await cards.count(), 2);
    await cards.last().click();
    assert.ok(await footer.locator('button').isDisabled());
    await back.click();
    await back.click();
    await combos.last().click();
    await page.getByRole('option').last().click();
    assert.equal(await cards.count(), 12);
    await back.click();
    await page.locator('.tutorial-lab__controls button').last().click();
    const modal = page.locator('.rm-tutorials').last();
    assert.equal(await page.locator('.rm-tutorials').count(), 2);
    await checkLayout(modal);
    await modal.getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'Plugins', exact: true }).click();
    assert.equal(await modal.locator('.rm-tutorial-card').count(), 2);
    await page.keyboard.press('Escape');
    await page.locator('.rm-tutorials').nth(1).waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(lang, 'tutorials passed');
    await page.close();
  }
} finally {
  await browser.close();
}
