import { describe, expect, test } from 'bun:test';
import { shippedLocale, resolveLocale } from '../demo/locale';

describe('shell locale resolution', () => {
  test('accepts only shipped locales, normalized from BCP-47 tags', () => {
    expect(shippedLocale('en')).toBe('en');
    expect(shippedLocale('es-ES')).toBe('es');
    expect(shippedLocale('EN_us')).toBe('en');
    expect(shippedLocale('pt-BR')).toBeUndefined();
    expect(shippedLocale('fr')).toBeUndefined();
    expect(shippedLocale(42)).toBeUndefined();
    expect(shippedLocale(null)).toBeUndefined();
  });

  test('an explicit ?lang= link wins over the stored choice', () => {
    expect(resolveLocale({ search: '?lang=en', stored: 'es', languages: ['es'] })).toBe('en');
    expect(resolveLocale({ search: '?lang=es&page=2', stored: 'en' })).toBe('es');
  });

  test('the stored choice wins over the browser language', () => {
    expect(resolveLocale({ stored: 'en', languages: ['es-ES'] })).toBe('en');
  });

  test('falls through unshipped browser languages to the first shipped one', () => {
    expect(resolveLocale({ languages: ['pt-BR', 'fr-FR', 'en-US'] })).toBe('en');
    expect(resolveLocale({ languages: ['zh-Hans', 'es'] })).toBe('es');
  });

  test('invalid stored and search values are ignored', () => {
    expect(resolveLocale({ search: '?lang=pt', stored: 'de', languages: ['en-GB'] })).toBe('en');
    expect(resolveLocale({ search: 'lang=', stored: '', languages: [] })).toBe('es');
  });

  test('defaults to Spanish when no source yields a shipped locale', () => {
    expect(resolveLocale({})).toBe('es');
    expect(resolveLocale({ languages: ['pt', 'fr', 'ja'] })).toBe('es');
  });
});
