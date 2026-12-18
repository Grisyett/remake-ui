export interface Appearance {
  density: 'compact' | 'normal' | 'spacious';
  radius: number;
  accent: string;
  dots: boolean;
  source: boolean;
}

export const defaultAppearance = (): Appearance => ({ density: 'normal', radius: 6, accent: '#6d8cf0', dots: false, source: false });

export function appearanceTokens(settings: Appearance): Record<string, string> {
  return {
    '--control-height-sm': `${settings.density === 'compact' ? 22 : settings.density === 'spacious' ? 34 : 28}px`,
    '--control-height-md': `${settings.density === 'compact' ? 26 : settings.density === 'spacious' ? 40 : 32}px`,
    '--radius-sm': `${Math.round(settings.radius / 2)}px`,
    '--radius-md': `${settings.radius}px`,
    '--color-accent': settings.accent,
    '--color-accent-hover': `color-mix(in srgb, ${settings.accent} 80%, white)`,
    '--color-accent-active': `color-mix(in srgb, ${settings.accent} 80%, black)`,
    '--color-text-accent': settings.accent,
    '--color-border-focus': settings.accent,
    '--color-border-selected': settings.accent,
  };
}
