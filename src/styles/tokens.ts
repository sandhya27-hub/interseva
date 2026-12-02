/**
 * Interseva Design Tokens — Single Source of Truth
 *
 * Palette rationale:
 * Interseva is built for experienced engineers working through demanding technical
 * problems. Rather than high-glare pure white or hype-driven blue/violet SaaS
 * palettes, we pair a warm stone-paper canvas (#F6F5F0) and recessed architectural
 * surface (#ECEAE3) with near-black carbon ink (#141517) and graphite metadata
 * (#575A62). A single restrained pine-slate accent (#1E5B47) is reserved strictly
 * for scores, active focus states, and calibrated status indicators—conveying
 * precision, focus, and quiet confidence.
 */

export const colors = {
  canvas: '#F6F5F0',
  surface: '#ECEAE3',
  border: '#D6D3CA',
  'ink-muted': '#575A62',
  ink: '#141517',
  accent: '#1E5B47',
} as const;

export type ColorTokenName = keyof typeof colors;

export interface ColorTokenMeta {
  name: ColorTokenName;
  label: string;
  hex: string;
  cssVar: string;
  role: string;
}

export const colorCatalog: readonly ColorTokenMeta[] = [
  {
    name: 'canvas',
    label: 'Canvas',
    hex: colors.canvas,
    cssVar: '--color-canvas',
    role: 'Primary background field; warm off-white paper tone to reduce glare during long reading sessions.',
  },
  {
    name: 'surface',
    label: 'Surface',
    hex: colors.surface,
    cssVar: '--color-surface',
    role: 'Elevated structural containers, input wells, secondary buttons, and code blocks.',
  },
  {
    name: 'border',
    label: 'Border',
    hex: colors.border,
    cssVar: '--color-border',
    role: '1px architectural dividers, card frames, and resting input boundaries.',
  },
  {
    name: 'ink-muted',
    label: 'Ink Muted',
    hex: colors['ink-muted'],
    cssVar: '--color-ink-muted',
    role: 'Secondary metadata, captions, field helper text, and navigation breadcrumbs.',
  },
  {
    name: 'ink',
    label: 'Ink',
    hex: colors.ink,
    cssVar: '--color-ink',
    role: 'Primary headings, body prose, active controls, and high-contrast primary actions.',
  },
  {
    name: 'accent',
    label: 'Accent',
    hex: colors.accent,
    cssVar: '--color-accent',
    role: 'Restrained pine-slate accent reserved sparingly for scores, active status, and keyboard focus rings.',
  },
] as const;

export const fontFamilies = {
  display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
  sans: ['"Public Sans"', 'system-ui', 'sans-serif'],
  mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
} as const;

export interface TypeTokenSpec {
  size: string;
  lineHeight: string;
  letterSpacing: string;
  fontWeight: string;
  family: 'display' | 'sans' | 'mono';
  label: string;
  usage: string;
}

export const typeScale = {
  display: {
    size: '2.5rem', // 40px (5 * 8px)
    lineHeight: '1.1',
    letterSpacing: '-0.025em',
    fontWeight: '600',
    family: 'display',
    label: 'Display',
    usage: 'Primary page titles and hero statements',
  },
  h1: {
    size: '2rem', // 32px (4 * 8px)
    lineHeight: '1.2',
    letterSpacing: '-0.02em',
    fontWeight: '600',
    family: 'display',
    label: 'Heading 1',
    usage: 'Section openers and primary workspace headers',
  },
  h2: {
    size: '1.5rem', // 24px (3 * 8px)
    lineHeight: '1.25',
    letterSpacing: '-0.015em',
    fontWeight: '600',
    family: 'display',
    label: 'Heading 2',
    usage: 'Subsections and component group headings',
  },
  h3: {
    size: '1.125rem', // 18px (clean editorial step between 16 and 24)
    lineHeight: '1.35',
    letterSpacing: '-0.01em',
    fontWeight: '600',
    family: 'display',
    label: 'Heading 3',
    usage: 'Card titles, panel headers, and prompt headings',
  },
  body: {
    size: '1rem', // 16px (2 * 8px)
    lineHeight: '1.6',
    letterSpacing: '0em',
    fontWeight: '400',
    family: 'sans',
    label: 'Body',
    usage: 'Primary prose, feedback explanations, and form inputs',
  },
  'body-sm': {
    size: '0.875rem', // 14px
    lineHeight: '1.5',
    letterSpacing: '0em',
    fontWeight: '400',
    family: 'sans',
    label: 'Body Small',
    usage: 'Secondary descriptions, buttons, and table cells',
  },
  caption: {
    size: '0.75rem', // 12px
    lineHeight: '1.4',
    letterSpacing: '0.01em',
    fontWeight: '500',
    family: 'sans',
    label: 'Caption',
    usage: 'Field labels, domain/difficulty badges, and metadata',
  },
  code: {
    size: '0.875rem', // 14px
    lineHeight: '1.5',
    letterSpacing: '-0.01em',
    fontWeight: '400',
    family: 'mono',
    label: 'Code / Prompt',
    usage: 'Technical interview questions, inline identifiers, and tabular scores',
  },
  'code-sm': {
    size: '0.75rem', // 12px
    lineHeight: '1.5',
    letterSpacing: '0em',
    fontWeight: '500',
    family: 'mono',
    label: 'Code Small',
    usage: 'Token keys, numeric counters, and compact signatures',
  },
} as const satisfies Record<string, TypeTokenSpec>;

/**
 * 8px-based spacing scale.
 * Half-step '0.5' (4px) is reserved strictly for tight hairline icon/badge gaps.
 * All layout margins, component padding, and section rhythms use 8px multiples.
 */
export const spacing = {
  '0': '0px',
  px: '1px',
  '0.5': '4px',
  '1': '8px',
  '2': '16px',
  '3': '24px',
  '4': '32px',
  '5': '40px',
  '6': '48px',
  '7': '56px',
  '8': '64px',
  '10': '80px',
  '12': '96px',
  '16': '128px',
} as const;

export const radii = {
  none: '0px',
  sm: '4px',
  md: '8px',
  lg: '12px',
} as const;

export const layout = {
  maxContentWidth: '1120px',
  proseWidth: '68ch',
  headerHeight: '64px',
} as const;

export const motionTokens = {
  durationFast: '120ms',
  durationBase: '180ms',
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const;
