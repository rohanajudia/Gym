import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

/** The app is always dark, so there is one value per color. */
export const colorModes = ['dark'];

const INK = '#f7f6f3', SOFT = '#bdbbb6', RED = '#dc1f2e', DARK = '#141414';
const HEAVY = { fontFamily: 'var(--font-family-heading)', fontStyle: 'italic', fontWeight: '800', fontSize: '24px', lineHeight: '1.2' };

/** Astryx's neutral theme with the app's look: one red accent, black surfaces, Barlow, and controls sized for a thumb. Run `npm run theme` after a change. */
export const gymTheme = defineTheme({
  name: 'gym',
  extends: neutralTheme,
  typography: {
    scale: { base: 16, ratio: 1.25 },
    body: { family: 'Barlow', fallbacks: '"Segoe UI", sans-serif' },
    heading: { family: 'Barlow Condensed', fallbacks: '"Arial Narrow", sans-serif', weight: '700' },
  },
  tokens: {
    '--font-size-sm': '0.875rem',
    '--font-size-xs': '0.8125rem',
    '--size-element-sm': '40px',
    '--size-element-md': '48px',
    '--size-element-lg': '64px',
    '--radius-inner': '10px',
    '--radius-element': '12px',
    '--radius-container': '20px',
    '--radius-page': '26px',
    '--color-accent': RED,
    '--color-on-accent': '#ffffff',
    '--color-accent-muted': '#dc1f2e33',
    '--color-text-accent': '#ff5c55',
    '--color-icon-accent': '#ff5c55',
    '--color-neutral': '#ffffff1a',
    '--color-background-body': '#0a0a0c',
    '--color-background-surface': '#17171a',
    '--color-background-card': '#17171a',
    '--color-background-popover': '#1a1a1e',
    '--color-background-muted': '#ffffff17',
    '--color-background-inverted': INK,
    '--color-text-primary': INK,
    '--color-text-secondary': SOFT,
    '--color-text-disabled': '#77767b',
    '--color-icon-primary': INK,
    '--color-icon-secondary': SOFT,
    '--color-border': '#ffffff1f',
    '--color-border-emphasized': '#6b6b73',
    '--color-border-control': '#6b6b73',
    '--color-track': '#6b6b73',
    '--focus-outline-color': '#ffffff',
    '--focus-outline-width': '3px',
  },
  components: {
    button: {
      base: { fontWeight: '600', whiteSpace: 'normal' },
      'size:lg': { ...HEAVY, borderRadius: '16px' },
      'variant:ghost': { textDecoration: 'underline', textUnderlineOffset: '4px' },
    },
    // White marks what is chosen. Red is kept for the main action and for progress.
    'segmented-control': { base: { borderRadius: '14px', backgroundColor: 'var(--color-background-muted)' } },
    'segmented-control-item': {
      // A long label wraps to a second line instead of being cut off on a small phone.
      base: { fontWeight: '600', whiteSpace: 'normal', lineHeight: '1.2', paddingInline: '4px', '--color-text-secondary': INK },
      'size:md': { height: '44px' },
      selected: { backgroundColor: INK, color: DARK },
    },
    'toggle-button': {
      base: { fontWeight: '600', borderRadius: '24px', paddingInline: '20px', backgroundColor: 'var(--color-neutral)' },
      'isPressed:true': { backgroundColor: INK, color: DARK },
    },
    switch: { base: { width: '52px', height: '32px' } },
    'switch-thumb': { base: { width: '24px', height: '24px', backgroundColor: '#ffffff' } },
    'switch-label': { base: { color: INK, fontWeight: '600' } },
    tab: { base: { fontWeight: '600' } },
    'tab-indicator': { selected: { backgroundColor: RED, height: '3px' } },
    'progress-bar': { base: { '--color-background-muted': '#ffffff1f' } },
    'progress-bar-track': { base: { height: '12px' } },
    toast: { base: { backgroundColor: INK, color: DARK } },
  },
});
