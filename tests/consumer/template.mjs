import assert from 'node:assert/strict';

export async function checkTemplateEditor(browser) {
  const page = await browser.newPage({ hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(3500);
  await page.goto((process.env.CONSUMER_URL ?? 'http://127.0.0.1:4399') + '/?template');
  const single = page.getByLabel('Single line');
  const multi = page.getByLabel('Message');
  const choices = page.getByRole('listbox');
  const detail = page.locator('.rm-template__popup[role="status"]');
  const selection = node => node.evaluate(el => [el.selectionStart, el.selectionEnd]);
  const setCaret = (node, offset) => node.evaluate((el, pos) => { el.focus(); el.setSelectionRange(pos, pos); }, offset);

  const session = await page.context().newCDPSession(page);
  async function checkAccessibility(field, expanded) {
    const name = await field.getAttribute('aria-label');
    const { nodes } = await session.send('Accessibility.getFullAXTree');
    const node = nodes.find(n => !n.ignored && n.name?.value === name);
    const props = Object.fromEntries(node.properties.map(({ name, value }) => [name, value]));
    assert.equal(props.focused?.value, true);
    if (field === single) {
      assert.equal(node.role.value, 'combobox');
      assert.equal(props.expanded?.value, expanded);
    } else {
      assert.equal(node.role.value, 'textbox');
      assert.equal(props.multiline?.value, true);
      assert.equal(await field.getAttribute('aria-expanded'), null);
    }
    if (expanded) {
      assert.equal(props.autocomplete?.value, 'list');
      assert.equal(props.hasPopup?.value, 'listbox');
      assert.equal(props.controls?.relatedNodes[0]?.idref, await choices.getAttribute('id'));
      const option = choices.locator('[aria-selected=true]');
      assert.equal(props.activedescendant?.relatedNodes[0]?.idref, await option.getAttribute('id'));
      assert.doesNotMatch(JSON.stringify(nodes), /hidden-value|not-authorized/);
    } else {
      assert.equal(props.controls, undefined);
      assert.equal(props.activedescendant, undefined);
    }
  }

  await single.fill('{{ ');
  await choices.waitFor();
  assert.equal(await choices.getByRole('option').count(), 50);
  await single.press('Tab');
  assert.ok(await multi.evaluate(el => document.activeElement === el));
  await single.fill('Hi {{ event.');
  await choices.waitFor();
  assert.equal(await choices.getByRole('option').count(), 6);
  assert.doesNotMatch(await choices.innerText(), /hidden-value|not-authorized/);
  assert.match(await choices.innerText(), /event.total\s+0/);
  assert.match(await choices.innerText(), /event.flag\s+false/);
  assert.match(await choices.innerText(), /event.code\s+••••/);
  assert.match(await choices.innerText(), /event.type\s+string/);
  await single.press('ArrowUp');
  await checkAccessibility(single, true);
  assert.match(await choices.locator('[aria-selected=true]').innerText(), /event.empty/);
  await single.press('ArrowDown');
  await single.press('Enter');
  const inserted = 'Hi {{ event.name }}';
  assert.equal(await single.inputValue(), inserted);
  assert.equal(await page.locator('output').textContent(), inserted);
  assert.deepEqual(await selection(single), [inserted.length, inserted.length]);
  await single.press('Control+z');
  assert.equal(await single.inputValue(), 'Hi {{ event.');
  await single.press('Control+y');
  assert.equal(await single.inputValue(), inserted);
  await setCaret(single, 7);
  await detail.getByText('event.name · Alice').waitFor();
  await checkAccessibility(single, false);
  await page.getByText('Revoke').click();
  await detail.getByText('event.name · Example').waitFor();
  await single.press('Escape');
  await detail.waitFor({ state: 'hidden' });
  await single.fill('{{ event.empty }} {{ unknown }}');
  await setCaret(single, 7);
  await detail.getByText(/No sample/).waitFor();
  await setCaret(single, 23);
  await detail.getByText(/Unknown variable/).waitFor();
  await setCaret(single, 0);
  await single.press('End');
  const mark = page.locator('mark').first();
  assert.equal(await mark.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
  const box = await mark.boundingBox();
  await page.mouse.move(box.x + 16, box.y + box.height / 2);
  await detail.getByText(/No sample/).waitFor();
  await page.mouse.move(0, 0);
  await page.touchscreen.tap(box.x + 16, box.y + box.height / 2);
  await detail.getByText(/No sample/).waitFor();
  await single.fill('{{ event.f');
  await choices.getByRole('option', { name: /Flag/ }).tap();
  assert.equal(await single.inputValue(), '{{ event.flag }}');
  await single.fill('A {{ event.na }} and B');
  await setCaret(single, 13);
  await single.press('Control+Space');
  await choices.getByRole('option', { name: /Name/ }).click();
  assert.equal(await single.inputValue(), 'A {{ event.name }} and B');
  await single.press('Control+z');
  assert.equal(await single.inputValue(), 'A {{ event.na }} and B');
  assert.deepEqual(await selection(single), [13, 13]);
  await single.fill('{{ event.');
  await single.press('Escape');
  await choices.waitFor({ state: 'hidden' });
  await checkAccessibility(single, false);
  await single.press('Control+Space');
  await choices.waitFor();
  const toggle = page.getByText('Toggle readonly');
  await toggle.click();
  await choices.waitFor({ state: 'hidden' });
  assert.equal(await single.evaluate(el => el.readOnly), true);
  assert.equal(await single.getAttribute('aria-autocomplete'), null);
  await single.press('Control+Space');
  await single.press('Enter');
  await toggle.click();
  assert.equal(await choices.count(), 0);
  assert.equal(await single.inputValue(), '{{ event.');
  await single.press('Control+Space');
  await choices.waitFor();
  await single.press('Tab');
  assert.ok(await multi.evaluate(el => document.activeElement === el));
  assert.equal(await single.inputValue(), '{{ event.');
  await multi.fill('line\n{{ event.f');
  await choices.getByRole('option', { name: /Flag/ }).waitFor();
  await checkAccessibility(multi, true);
  await multi.press('Tab');
  await checkAccessibility(multi, false);
  assert.equal(await multi.inputValue(), 'line\n{{ event.flag }}');
  await multi.press('End');
  await multi.press('Enter');
  await multi.dispatchEvent('compositionstart');
  await multi.evaluate(el => {
    el.value += '東京';
    el.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
  });
  await multi.dispatchEvent('compositionend');
  assert.equal(await multi.inputValue(), 'line\n{{ event.flag }}\n東京');
  await multi.press('Control+z');
  assert.equal(await multi.inputValue(), 'line\n{{ event.flag }}\n');
  await multi.fill('{{ event.na');
  await choices.waitFor();
  await multi.dispatchEvent('compositionstart');
  await choices.waitFor({ state: 'hidden' });
  await multi.evaluate(input => {
    input.value = 'é';
    input.dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
    if (!input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true }))) {
      throw new Error('IME commit intercepted');
    }
  });
  await page.getByText('Replace').click();
  await multi.dispatchEvent('compositionend');
  assert.equal(await multi.inputValue(), 'New document');

  await multi.fill(('{{ event.total }}\n').repeat(18));
  await multi.evaluate(el => { el.scrollTop = 130; });
  await page.waitForFunction(() => {
    const el = document.querySelector('textarea');
    return el.scrollTop > 0 && el.scrollTop === el.closest('.rm-template').querySelector('pre').scrollTop;
  });
  await single.fill('A'.repeat(70) + '{{ event.empty }}');
  await single.press('End');
  await page.waitForFunction(() => {
    const el = document.querySelector('input');
    return el.scrollLeft > 0 && Math.abs(el.scrollLeft - el.closest('.rm-template').querySelector('pre').scrollLeft) <= 1;
  });
  await single.fill('x'.repeat(105) + '{{ event.');
  await choices.waitFor();
  await single.press('Enter');
  assert.equal(await single.inputValue(), 'x'.repeat(105) + '{{ event.');
  await single.fill('{{ event.');
  await choices.getByRole('option', { name: /Name/ }).waitFor();
  await page.getByText('Switch').click();
  await choices.waitFor({ state: 'hidden' });
  await single.focus();
  await single.press('End');
  await single.press('Control+Space');
  await choices.getByRole('option', { name: /Record B/ }).waitFor();
  assert.equal(await choices.getByRole('option').count(), 1);
  await single.press('Control+z');
  assert.equal(await single.inputValue(), '{{ event.');
  await page.close();
  assert.deepEqual(errors, []);
}
