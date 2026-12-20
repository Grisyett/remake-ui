import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch();
try {
  const url = process.env.MOTION_URL ?? 'http://127.0.0.1:4173/#/motion';
  const fast = await browser.newPage({ viewport: { width: 1280, height: 760 }, reducedMotion: 'no-preference' });
  const errors = [];
  fast.on('pageerror', (error) => errors.push(error.message));
  const openDialog = page => page.getByRole('button', { name: 'Open dialog', exact: true });
  const state = (node) => node.evaluate(el => [el.dataset.rmMotion ?? null, getComputedStyle(el).animationName, getComputedStyle(el).transitionProperty]);
  await fast.goto(url);
  await fast.getByRole('heading', { name: 'Component motion' }).waitFor();
  const toggle = fast.getByRole('switch', { name: 'Enable motion' });
  const dialog = fast.getByRole('dialog', { name: 'Edit gift alert' });
  await openDialog(fast).click();
  await dialog.waitFor();
  assert.equal((await state(dialog))[0], 'on');
  await fast.keyboard.press('Escape');
  await dialog.waitFor({state: 'hidden'});
  assert.equal(await openDialog(fast).evaluate(el => document.activeElement === el), true);
  await fast.locator('.base-dialog').evaluate(async el => {
    const button = document.querySelector('.motion-lab__controls button');
    button.click();
    await new Promise(requestAnimationFrame);
    el.querySelector('footer button').click();
    await new Promise(requestAnimationFrame);
    button.click();
  });
  await dialog.waitFor();
  await fast.keyboard.press('Escape');
  const menuTrigger = fast.getByRole('button', { name: /Alert actions/ });
  await menuTrigger.focus();
  await fast.keyboard.press('ArrowDown');
  const menu = fast.getByRole('menu', { name: 'Alert actions' });
  await menu.waitFor();
  assert.equal(await menu.getByRole('menuitem', { name: 'Edit alert' }).evaluate(el => document.activeElement === el), true);
  await fast.keyboard.press('Escape');
  await menu.waitFor({state: 'hidden'});
  assert.equal(await menuTrigger.evaluate(el => document.activeElement === el), true);
  const popup = fast.getByRole('button', { name: 'Preview alert' });
  await popup.click();
  const panel = fast.locator('.rm-popover__panel:popover-open');
  await panel.waitFor();
  assert.equal((await state(panel))[0], 'on');
  await fast.keyboard.press('Escape');
  await panel.waitFor({state: 'hidden'});
  await fast.getByRole('button', { name: 'Show confirmation' }).click();
  await fast.getByRole('status').filter({ hasText: 'Alert saved' }).waitFor();
  await toggle.click();
  await openDialog(fast).click();
  assert.deepEqual(await state(dialog), [null, 'none', 'all']);
  await fast.keyboard.press('Escape');
  assert.deepEqual(errors, []);
  const reduced = await browser.newPage({ reducedMotion: 'reduce' });
  await reduced.goto(url);
  await openDialog(reduced).click();
  const reducedDialog = reduced.getByRole('dialog', { name: 'Edit gift alert' });
  assert.deepEqual(await state(reducedDialog), ['on', 'none', 'all']);
  await reduced.keyboard.press('Escape');
  await reducedDialog.waitFor({state: 'hidden'});
  if (process.env.MOTION_MEDIA) {
    await mkdir(process.env.MOTION_MEDIA, { recursive: true });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 760 }, reducedMotion: 'no-preference',
      recordVideo: { dir: process.env.MOTION_MEDIA, size: { width: 1280, height: 760 } },
    });
    const demo = await context.newPage();
    await demo.goto(url);
    await demo.getByRole('heading', { name: 'Component motion' }).waitFor();
    await openDialog(demo).click();
    await demo.screenshot({path: `${process.env.MOTION_MEDIA}/dialog.png`});
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', {name: /Alert actions/}).click();
    await demo.screenshot({path: `${process.env.MOTION_MEDIA}/menu.png`});
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await demo.getByRole('button', {name: 'Show confirmation'}).click();
    await demo.waitForTimeout(700);
    await demo.getByRole('switch', {name: 'Enable motion'}).click();
    await openDialog(demo).click();
    await demo.waitForTimeout(550);
    await demo.keyboard.press('Escape');
    await context.close();
    await demo.video().saveAs(`${process.env.MOTION_MEDIA}/remake-ui-motion.webm`);
  }
  console.log('Real component motion: scope, reduced-motion, focus, Escape, menu, popover, toast, and interruption passed.');
} finally { await browser.close(); }
