import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const stage = page.locator('.detail-stage').first();
  const open = id => page.goto(url + '?lang=es#/component/' + id);
  await open('WorkspaceLayout');
  const shell = stage.locator('.rm-workspace');
  await shell.locator('nav button').first().click();
  await shell.getByText('SonicBoom', { exact: true }).waitFor();
  await shell.locator('nav button').last().click();
  await shell.getByText('Process Audio').waitFor();
  await open('ActivityFeed');
  const feed = stage.locator('.rm-activity-feed');
  await stage.locator('.activity-demo__tools button').first().click();
  assert.equal(await feed.getByRole('listitem').count(), 3);
  await stage.locator('.activity-demo__tools button').last().click();
  await feed.locator('.rm-activity-feed__empty').waitFor();
  await page.goto(url + '?lang=es#/screens');
  const lab = page.locator('.screen-lab');
  const demo = lab.frameLocator('iframe');
  await demo.locator('.app-layout').waitFor();
  await lab.getByRole('slider').press('Home');
  await lab.getByText('280 px', { exact: true }).waitFor();
  for (const [index, value] of [[0, 'analytics'], [1, 'en'], [1, 'pt'], [1, 'fr'], [1, 'ja'], [1, 'zh']]) {
    const combo = lab.getByRole('combobox').nth(index);
    await combo.click();
    await page.locator('.base-combo-box__option').nth(index ? ['es','en','pt','fr','ja','zh'].indexOf(value) : 1).click();
    await page.waitForFunction(part => document.querySelector('.screen-lab iframe').contentWindow.location.search.includes(part),
      (index ? 'locale=' : 'scenario=') + value);
    await demo.locator('.app-layout').waitFor();
    assert.equal(await demo.locator('html').evaluate(el => el.scrollWidth - el.clientWidth), 0);
  }
  await page.goto(url + '?lang=es#/builder');
  const board = page.locator('.studio-artboard');
  await board.waitFor();
  const count = await board.locator('[data-block-key]').count();
  await page.getByRole('button', { name: 'Insertar actividad de TikTools' }).click();
  await board.locator('.rm-event-card').waitFor();
  assert.equal(await board.locator('[data-block-key]').count(), count + 3);
  await page.getByRole('button', { name: 'Deshacer', exact: true }).click();
  assert.equal(await board.locator('[data-block-key]').count(), count);
  await open('VirtualList');
  await page.locator('.preview-properties [aria-label="Seguir el último"]').click();
  await stage.locator('[aria-posinset="1000"]').waitFor();
  await page.keyboard.press('Control+k');
  await page.locator('.rm-command__group').first().waitFor();
  await page.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  console.log('Workspace navigation, activity feed and six demo locales passed');
} finally {
  await browser.close();
}
