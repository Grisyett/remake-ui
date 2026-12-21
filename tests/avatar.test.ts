import { expect, test } from 'bun:test';
import { avatarColor, avatarInitials } from '../src/components/avatar';

test('uses display names or account handles without breaking Unicode characters', () => {
  expect(avatarInitials(' Ana García ', false)).toBe('AG');
  expect(avatarInitials('@luna', true)).toBe('LU');
  expect(avatarInitials('@@', true)).toBe('•');
  expect(avatarInitials('小明', true)).toBe('小明');
  expect(avatarInitials('@👩🏽‍💻me', true)).toBe('👩🏽‍💻M');
});

test('keeps the viewer palette stable', () => {
  expect(avatarColor('luna')).toBe('var(--color-chart-3)');
});
