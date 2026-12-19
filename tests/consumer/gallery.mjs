import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ headless: true });
const base = process.env.GALLERY_URL ?? 'http://127.0.0.1:4398/remake-ui/';
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '?lang=es');
  await page.locator('.topbar__count').waitFor();
  assert.equal(await page.locator('.topbar__count').textContent(), '222');
  assert.equal(await page.locator('.catalog-filters select').count(), 0, 'Hide source filter after migration');
  const ids = new Set();
  for (;;) {
    for (const id of await page.locator('.card-link').evaluateAll(links => links.map(link => link.dataset.entry))) ids.add(id);
    const next = page.locator('.pagination button').last();
    if (await next.isDisabled()) break;
    const previous = await page.locator('.pagination div > span').textContent();
    await next.click();
    await page.waitForFunction(value => document.querySelector('.pagination div > span')?.textContent !== value, previous);
  }
  assert.equal(ids.size, 222);
  for (const id of ids) {
    await page.evaluate(value => { location.hash = `/component/${value}`; }, id);
    await page.waitForFunction(value => document.querySelector('.detail-heading code')?.textContent === value, id);
    assert.equal(await page.locator('.detail-heading code').textContent(), id);
    await page.locator(`[data-preview="${id}"]`).first().waitFor();
  }
  const preview = async id => {
    await page.evaluate(value => { location.hash = `/component/${value}`; }, id);
    const panel = page.locator(`[data-preview="${id}"]`).first();
    await panel.locator(':scope > *').first().waitFor();
    return panel;
  };
  const message = await preview('SchemaTextControl');
  const input = message.getByLabel('Mensaje');
  await input.focus();
  await input.evaluate(el => el.setSelectionRange(11, 11));
  await message.getByText('project.name · Norte').waitFor();
  await input.press('Escape');
  await input.fill('Hola {{ project.');
  await message.getByRole('option', { name: /project.total.*0/ }).waitFor();
  await input.press('ArrowDown');
  await input.press('Enter');
  assert.equal(await input.inputValue(), 'Hola {{ project.total }}');
  await message.getByRole('button', { name: 'Varias líneas' }).click();
  const area = message.locator('textarea');
  assert.equal(await area.inputValue(), 'Hola {{ project.total }}');
  await area.fill('Hola {{ missing }}');
  await area.evaluate(el => el.setSelectionRange(12, 12));
  await message.getByText('missing · Variable desconocida').waitFor();
  await area.press('Escape');
  const settings = await preview('SchemaSettingsEditor');
  const save = settings.getByRole('button', { name: 'Guardar cambios' });
  assert.equal(await save.isDisabled(), true);
  await settings.getByText('Esencial', { exact: true }).click();
  await settings.getByText('Descartar', { exact: true }).click();
  assert.equal(await save.isDisabled(), true);
  await settings.getByText('Al momento', { exact: true }).click();
  await save.click();
  await settings.getByText(/20 avisos al día/).waitFor();
  const conditions = await preview('ConditionBuilder');
  await conditions.getByRole('button', { name: 'Duplicar condición 1' }).click();
  assert.equal(await conditions.getByRole('button', { name: /Eliminar condición/ }).count(), 3);
  await conditions.getByRole('button', { name: 'Eliminar condición 2' }).click();
  await conditions.getByRole('button', { name: 'Añadir condición' }).click();
  await conditions.getByText('Introduce un valor.').waitFor();

  const changes = await preview('ChangeReview');
  await changes.getByText('JSON', { exact: true }).click();
  await changes.locator('.base-json-diff').waitFor();
  const records = await preview('JsonRecordInspector');
  await records.getByRole('button', { name: 'Registro siguiente' }).click();
  await records.getByText('Pago confirmado').waitFor();
  const logs = await preview('LogViewer');
  await logs.getByLabel('Buscar en el registro').fill('portada');
  await logs.getByText('La portada supera los 2 MB.').click();
  await logs.locator('.base-json').waitFor();
  const file = page.waitForEvent('download');
  await logs.getByRole('button', { name: 'Descargar coincidencias en JSON' }).click();
  const download = await file;
  assert.equal(download.suggestedFilename(), 'registro-norte.json');
  // The search matches the "Portadas" folder in the second entry and the message in the third.
  assert.deepEqual(JSON.parse(await readFile(await download.path(), 'utf8')).map(entry => entry.id), [2, 3]);

  await page.setViewportSize({ width: 360, height: 840 });
  for (const id of ['DailyChart', 'SlotChart']) {
    const chart = await preview(id);
    const plot = chart.getByRole('slider');
    await plot.press('End');
    assert.equal(await plot.getAttribute('aria-valuenow'), '7');
    await plot.press('Home');
    assert.equal(await plot.getAttribute('aria-valuenow'), '1');
  }
  assert.deepEqual(errors, []);
  console.log(`Gallery retained and rendered ${ids.size} deep routes.`);
} finally {
  await browser.close();
}
