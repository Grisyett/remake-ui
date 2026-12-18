import assert from 'node:assert/strict';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(process.env.CONSUMER_URL ?? 'http://127.0.0.1:4399');
  const colorRow = page.getByTestId('color-row');
  const checkColorAssociation = async () => {
    const attrs = await colorRow.evaluate(row => {
      const label = row.querySelector('label');
      const field = row.querySelector('input[type="text"]');
      const swatch = row.querySelector('input[type="color"]');
      const describedBy = field?.getAttribute('aria-describedby')?.split(' ') ?? [];
      return {
        labelFor: label?.htmlFor,
        id: field?.id,
        invalid: field?.getAttribute('aria-invalid'),
        descriptions: describedBy.map(id => document.getElementById(id)?.textContent?.trim()),
        swatchId: swatch?.id,
        swatchInvalid: swatch?.getAttribute('aria-invalid'),
        swatchDescriptions: swatch?.getAttribute('aria-describedby'),
      };
    });
    assert.ok(attrs.id);
    assert.equal(attrs.labelFor, attrs.id);
    assert.equal(attrs.invalid, 'true');
    assert.deepEqual(attrs.descriptions, ['Choose a color', 'Invalid color']);
    assert.equal(attrs.swatchId, '');
    assert.equal(attrs.swatchInvalid, null);
    assert.equal(attrs.swatchDescriptions, null);
  };
  const toggle = page.getByRole('button', { name: 'Color settings' });
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await checkColorAssociation();
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  await checkColorAssociation();
  assert.equal(await page.getByLabel('Color', { exact: true }).count(), 1);
  const hiddenRow = page.getByTestId('hidden-row');
  const hiddenId = await hiddenRow.locator('input[type="hidden"]').getAttribute('id');
  const visibleId = await hiddenRow.locator('input[type="text"]').getAttribute('id');
  assert.equal(hiddenId, null);
  assert.ok(visibleId);
  assert.equal(await hiddenRow.locator('label').getAttribute('for'), visibleId);
  const explicitRow = page.getByTestId('explicit-row');
  assert.equal(await explicitRow.locator('label').getAttribute('for'), 'explicit-field');
  assert.equal(await explicitRow.locator('input').first().getAttribute('id'), null);
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Example dialog' });
  assert.equal(await dialog.evaluate(node => node.matches(':modal')), true);
  await dialog.getByRole('tab', { name: 'First' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await dialog.getByRole('tab', { name: 'Second' }).getAttribute('aria-selected'), 'true');
  await dialog.getByRole('button', { name: 'Actions' }).click();
  assert.notEqual(await page.getByRole('menu').evaluate(node => getComputedStyle(node).backgroundColor), 'rgba(0, 0, 0, 0)');
  await page.getByRole('menu').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  assert.equal(await page.getByTestId('menu-result').textContent(), 'Open item');
  await dialog.getByRole('button', { name: 'Actions' }).click();
  await page.getByRole('menuitem', { name: 'Open item' }).click();
  assert.equal(await page.getByTestId('menu-result').textContent(), 'Open item');
  await dialog.getByRole('combobox', { name: 'Choice' }).click();
  await dialog.getByRole('option', { name: 'Second choice' }).click();
  assert.equal(await page.getByTestId('choice-result').textContent(), 'two');
  await dialog.getByLabel('Name').fill('Grace');
  assert.equal(await page.getByTestId('schema-result').textContent(), 'Grace');
  assert.match(await dialog.textContent(), /Saved/);
  assert.match(await dialog.textContent(), /First row/);
  assert.match(await dialog.textContent(), /count/);
  const paste = async (selector, text) => page.locator(selector).evaluate((node, value) => {
    const data = new DataTransfer();
    data.setData('text/plain', value);
    return node.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: data }));
  }, text);
  await paste('dialog[open]', 'unrelated');
  assert.equal(await page.getByTestId('paste-result').textContent(), '');
  await paste('.base-file-drop', 'pasted');
  assert.equal(await page.getByTestId('paste-result').textContent(), 'pasted');
  await dialog.locator('.base-dialog__header').getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Spanish' }).click();
  await page.getByRole('button', { name: 'Open dialog' }).click();
  assert.equal(await dialog.locator('.base-dialog__header').getByRole('button', { name: 'Cerrar' }).count(), 1);
  assert.equal(await dialog.locator('.base-notification').getByRole('button', { name: 'Cerrar' }).count(), 1);
  await dialog.locator('.base-dialog__header').getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Open import' }).click();
  assert.equal(await paste('[aria-label="Manual note"]', 'keep in input'), true);
  assert.equal(await page.getByTestId('import-result').textContent(), '');
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate(() => navigator.clipboard.writeText('header paste'));
  const importDialog = page.getByRole('dialog', { name: 'Import' });
  await importDialog.locator('.base-dialog__header').getByRole('button', { name: 'Cerrar' }).focus();
  await page.keyboard.press('Control+V');
  await page.waitForFunction(() => document.querySelector('[data-testid="import-count"]')?.textContent === '1');
  assert.equal(await page.getByTestId('import-result').textContent(), 'header paste');
  await page.keyboard.press('Control+V');
  await page.waitForFunction(() => document.querySelector('[data-testid="import-count"]')?.textContent === '2');
  assert.equal(await paste('.base-file-drop', 'drop paste'), false);
  assert.equal(await page.getByTestId('import-result').textContent(), 'drop paste');
  assert.equal(await page.getByTestId('import-count').textContent(), '3');
  await page.locator('.base-file-drop').evaluate(node => {
    node.addEventListener('paste', event => event.preventDefault(), { capture: true, once: true });
  });
  assert.equal(await paste('.base-file-drop', 'prevented paste'), false);
  assert.equal(await page.getByTestId('import-result').textContent(), 'drop paste');
  assert.equal(await page.getByTestId('import-count').textContent(), '3');
  assert.equal(await paste('.base-import-dialog', 'import contents'), false);
  assert.equal(await page.getByTestId('import-result').textContent(), 'import contents');
  assert.equal(await page.getByTestId('import-count').textContent(), '4');
  await importDialog.locator('.base-dialog__header').getByRole('button', { name: 'Cerrar' }).click();
  await page.getByRole('button', { name: 'Load inspector' }).click();
  await page.getByRole('button', { name: 'Design', exact: true }).click();
  const inspector = page.getByRole('region', { name: 'Design inspector' });
  assert.equal(await inspector.count(), 1);
  await inspector.getByRole('button', { name: 'Inspect component' }).click();
  await page.getByTestId('inspect-target').click();
  const title = inspector.getByRole('textbox', { name: 'Title' });
  await title.fill('Preview title');
  assert.equal(await page.getByTestId('inspect-target').textContent(), 'Preview title');
  await inspector.getByRole('button', { name: 'Close', exact: true }).click();
  assert.equal(await inspector.count(), 0);
  assert.equal(await page.getByTestId('inspect-target').textContent(), 'Original title');
  await page.getByRole('button', { name: 'Design', exact: true }).click();
  await inspector.getByRole('button', { name: 'Inspect component' }).click();
  const libraryTarget = page.getByTestId('library-inspect-target');
  await libraryTarget.click();
  await inspector.getByRole('combobox', { name: 'Variant' }).selectOption('danger');
  assert.match(await libraryTarget.getAttribute('class'), /base-button--danger/);
  await inspector.getByRole('button', { name: 'Close', exact: true }).click();
  assert.match(await libraryTarget.getAttribute('class'), /base-button--primary/);
  assert.deepEqual(errors, []);
  console.log('Packaged Chromium interaction smoke passed.');
} finally {
  await browser.close();
}
