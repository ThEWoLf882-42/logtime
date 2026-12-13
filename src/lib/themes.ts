import { readSetting, saveSetting } from './storage'

export const THEMES = [
  {
    id: 'dark',
    name: 'Original',
    description: 'Focused dark ledger with a cobalt timeline',
    browserColor: '#121211',
  },
  {
    id: 'showcase',
    name: 'Showcase',
    description: 'Editorial type, graph paper, and sticky-note days',
    browserColor: '#e9e9ec',
  },
  {
    id: 'chronicle',
    name: 'Chronicle',
    description: 'Bronze-trimmed day slots and a radial progress seal',
    browserColor: '#0c141b',
  },
] as const

export type Theme = (typeof THEMES)[number]

export function readTheme(): Theme {
  const saved = readSetting('theme')
  return THEMES.find(({ id }) => id === saved) ?? THEMES[0]
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme.id
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme.browserColor)
  saveSetting('theme', theme.id)
}
