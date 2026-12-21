import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.HEADER_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();
try {
  for (const lang of ['es', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?lang=' + lang + '#/component/AdaptiveHeader');
    const header = page.locator('.rm-header').first();
    const search = header.getByRole('searchbox');
    await search.fill('xyz');
    const empty = lang === 'es' ? 'Sin resultados' : 'No results';
    await page.getByText(empty, { exact: true }).first().waitFor();
    await header.getByRole('button', { name: lang === 'es' ? 'Nuevo proyecto' : 'New project' }).click();
    assert.equal(await search.inputValue(), '');
    await page.goto(url + '?lang=' + lang + '#/headers');
    const lab = page.locator('.header-lab');
    await lab.waitFor();
    const editor = lab.locator('.item-editor');
    const rows = editor.getByRole('listitem');
    const names = editor.getByRole('textbox');
    const installed = await names.nth(1).inputValue();
    const leading = lab.locator('.rm-header__leading').first();
    const active = leading.locator('[aria-pressed=true]');
    await rows.nth(1).locator('.grip').dragTo(rows.first());
    assert.equal(await names.first().inputValue(), installed);
    assert.equal(await active.getAttribute('title'), installed);
    await rows.first().locator('.base-icon-button').nth(1).click();
    assert.equal(await names.nth(1).inputValue(), installed);
    await editor.getByText('A–Z').click();
    const sorted = await names.evaluateAll(inputs => inputs.map(input => input.value));
    assert.deepEqual(sorted, [...sorted].sort(new Intl.Collator(lang).compare));
    assert.equal(await active.getAttribute('title'), installed);

    await rows.first().locator('.icon-select').click();
    await page.getByRole('menuitemcheckbox').last().click();
    await editor.getByRole('combobox').click();
    await page.getByRole('option').last().click();
    await editor.getByRole('button', { name: lang === 'es' ? 'Añadir' : 'Add' }).click();
    assert.equal(await rows.count(), 5);
    await rows.last().locator('.base-icon-button').last().click();
    assert.equal(await rows.count(), 4);
    await editor.getByRole('radio').last().click();
    await rows.nth(1).getByRole('switch').click();
    await lab.getByRole('button', { name: '397', exact: true }).click();
    const firstBar = lab.locator('.rm-header__actions').first();
    await firstBar.locator('.more').click();
    assert.equal(await page.getByRole('menuitem').count(), 1);
    await page.getByRole('menuitem').click();
    await lab.locator('output').waitFor();
    const selectors = lab.locator('.choices').getByRole('combobox');
    await selectors.last().click();
    await page.getByRole('option').last().click();
    assert.equal(await lab.locator('.rm-header').count(), 1);
    await lab.getByRole('button', { name: lang === 'es' ? 'Restablecer' : 'Reset' }).click();
    await editor.getByRole('radio').first().click();
    const cases = new Set();
    for (const stress of [false, true]) {
      if (stress) {
        await selectors.first().click();
        await page.getByRole('option').last().click();
        assert.equal(await rows.count(), 7);
        await names.first().fill('A, B');
        assert.equal(await rows.count(), 7);
        await names.nth(1).fill('Projects'.repeat(24));
        await leading.getByRole('button').nth(1).click();
      }
      for (const width of [1080, 782, 706, 550, 397, 320, 240, 1080]) {
        await lab.getByRole('button', { name: String(width), exact: true }).click();
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
        const measurements = await lab.locator('.rm-header').evaluateAll(nodes => nodes.map(node => ({
          layout: node.dataset.layout,
          width: node.offsetWidth,
          overflow: node.scrollWidth - node.clientWidth,
        })));
        assert.equal(measurements.length, 3);
        for (const sample of measurements) {
          assert.equal(sample.width, width);
          assert.ok(sample.overflow <= 1, JSON.stringify(sample));
          cases.add(sample.layout);
        }
      }
    }
    assert.ok(cases.has('full') && cases.has('scroll'));
    await page.setViewportSize({ width: 320, height: 800 });
    await editor.getByRole('radio').last().click();
    assert.ok(await rows.evaluateAll(items => items.every(item => item.scrollWidth <= item.clientWidth)));
    assert.deepEqual(errors, []);
    console.log(lang, [...cases]);
    await page.close();
  }
} finally {
  await browser.close();
}
