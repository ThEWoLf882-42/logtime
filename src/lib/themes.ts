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
    description: 'Editorial type, paper textures, and playful day tiles',
    browserColor: '#e9e9ec',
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
