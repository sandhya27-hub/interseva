import type {Config} from 'tailwindcss';
import {
  colors,
  fontFamilies,
  layout,
  motionTokens,
  radii,
  spacing,
  typeScale,
} from './src/styles/tokens';

const fontSize = Object.fromEntries(
  Object.entries(typeScale).map(([key, spec]) => [
    key,
    [
      spec.size,
      {
        lineHeight: spec.lineHeight,
        letterSpacing: spec.letterSpacing,
        fontWeight: spec.fontWeight,
      },
    ],
  ]),
) as Record<
  keyof typeof typeScale,
  [string, {lineHeight: string; letterSpacing: string; fontWeight: string}]
>;

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      ...colors,
    },
    fontFamily: {
      display: [...fontFamilies.display],
      sans: [...fontFamilies.sans],
      mono: [...fontFamilies.mono],
    },
    fontSize,
    spacing: {
      ...spacing,
    },
    borderRadius: {
      ...radii,
    },
    maxWidth: {
      none: 'none',
      full: '100%',
      content: layout.maxContentWidth,
      prose: layout.proseWidth,
    },
    extend: {
      height: {
        header: layout.headerHeight,
      },
      transitionDuration: {
        fast: motionTokens.durationFast,
        base: motionTokens.durationBase,
      },
      transitionTimingFunction: {
        settle: motionTokens.easing,
      },
    },
  },
};

export default config;
