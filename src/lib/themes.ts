import { readSetting, saveSetting } from './storage'

export const THEMES = [
  {
    id: 'dark',
    name: 'Original',
    description: 'Compact ledger with a cobalt timeline',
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
export type OriginalMode = 'dark' | 'light'

export function readSeenThemes(): string[] {
  try {
    const seen: unknown = JSON.parse(readSetting('seenThemes', 'null'))
    if (Array.isArray(seen)) {
      return seen.filter((id): id is string => typeof id === 'string')
    }
  } catch {
    // Recover from invalid browser storage using the older picker flag.
  }

  if (readSetting('themePickerSeen') !== '1') return []

  // The original one-time picker launched with these two themes.
  return ['dark', 'showcase', readTheme().id]
}

export function markThemesSeen(previous: string[]) {
  const seen = [...new Set([...previous, ...THEMES.map(({ id }) => id)])]
  saveSetting('seenThemes', JSON.stringify(seen))
  return seen
}

export function readTheme(): Theme {
  const saved = readSetting('theme')
  return THEMES.find(({ id }) => id === saved) ?? THEMES[0]
}

export function readOriginalMode(): OriginalMode {
  // Before the theme picker, Original's light mode was saved as the theme ID.
  return readSetting('theme') === 'light' ||
    readSetting('originalMode') === 'light'
    ? 'light'
    : 'dark'
}

export function applyTheme(theme: Theme, originalMode: OriginalMode) {
  const isOriginalLight = theme.id === 'dark' && originalMode === 'light'
  document.documentElement.dataset.theme = isOriginalLight ? 'light' : theme.id
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', isOriginalLight ? '#f3f1ec' : theme.browserColor)
  saveSetting('originalMode', originalMode)
  saveSetting('theme', theme.id)
}
