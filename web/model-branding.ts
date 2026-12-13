import type { CSSProperties } from 'react';
import type { ModelKey } from '../shared/types.js';

export const MODEL_LOGOS: Record<ModelKey, string> = {
  // Provider mark shown on the Doubao-Seedream 5.5 page in Volcano Ark.
  seedream: '/assets/images/models/seedream-doubao.png',
  // Black Blossom from https://cdn.openai.com/brand/openai-logos.zip.
  gpt: '/assets/images/models/openai-blossom.svg',
  // Gemini mark supplied for Nano Banana.
  nano: '/assets/images/models/nano-banana-gemini.png',
};

const BANNER_PALETTES = {
  seedream: {
    accent: '#594097',
    ink: '#211B36',
    muted: '#585166',
    paper: '#FBF8FE',
    glow: '#EBDDF9',
    wash: '#DFF5EE',
    border: '#E7E0EE',
    grid: '#59409713',
    dot: '#CBB8E9',
  },
  gpt: {
    accent: '#215C59',
    ink: '#183135',
    muted: '#4C6667',
    paper: '#F7FBFB',
    glow: '#DFF2ED',
    wash: '#E6E8FB',
    border: '#DCEBEA',
    grid: '#215C5913',
    dot: '#A9CFCA',
  },
  nano: {
    accent: '#8D4C26',
    ink: '#3F2A24',
    muted: '#725744',
    paper: '#FFFDF7',
    glow: '#FFF0C9',
    wash: '#F8DFDA',
    border: '#F2E5D4',
    grid: '#8D4C2613',
    dot: '#E8C295',
  },
} satisfies Record<ModelKey, Record<string, string>>;

export function getModelBannerStyle(model: ModelKey): CSSProperties {
  const palette = BANNER_PALETTES[model];
  return {
    '--banner-accent': palette.accent,
    '--banner-ink': palette.ink,
    '--banner-muted': palette.muted,
    '--banner-border': palette.border,
    '--banner-grid': palette.grid,
    '--banner-dot': palette.dot,
    borderColor: palette.border,
    background: `radial-gradient(ellipse at 96% 6%, ${palette.glow}, transparent 55%), radial-gradient(ellipse at 84% 105%, ${palette.wash}, transparent 57%), linear-gradient(105deg, #FFFFFF 8%, ${palette.paper} 80%)`,
  } as CSSProperties;
}
