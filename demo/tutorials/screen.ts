import type { guides } from './tours.json';

export type Guide = typeof guides[number];

export function demoUrl(guide: Guide, locale: string, instance: string) {
  const origin = location.hostname === 'remakelive.github.io' || import.meta.env.DEV
    ? location.origin : 'https://remakelive.github.io';
  const url = new URL('/TikTools-app/demo/', origin);
  url.search = new URLSearchParams({
    scenario: guide.scenario, route: guide.route, locale, instance, framed: '1',
    theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
    preview: '1', tour: guide.id,
  }).toString();
  return url.href;
}
