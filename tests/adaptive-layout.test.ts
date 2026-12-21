import { expect, test } from 'bun:test';
import { chooseLayout } from '../packages/adaptive-header/header';

test('prefers preserving controls when a single row fits', () => {
  expect(chooseLayout('balanced', () => true)).toBe('full');
  expect(chooseLayout('balanced', layout => layout !== 'full')).toBe('condensed');
});

test('priority resolves competing viable arrangements', () => {
  const fits = (layout: string) => ['compact', 'split'].includes(layout);
  expect(chooseLayout('balanced', fits)).toBe('compact');
  expect(chooseLayout('labels', fits)).toBe('split');
  expect(chooseLayout('actions', layout => layout === 'menu' || layout === 'split')).toBe('split');
});

test('keeps oversized content reachable when no candidate fits', () => {
  expect(chooseLayout('balanced', () => false)).toBe('scroll');
});
