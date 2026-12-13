import { useLayoutEffect, useRef, useState } from 'react'
import {
  applyTheme,
  markThemesSeen,
  readSeenThemes,
  readTheme,
  THEMES,
  type Theme,
} from '../lib/themes'
import Icon from './Icon'
import './theme-picker.css'

export default function ThemePicker() {
  const [active, setActive] = useState(readTheme)
  const [seenThemes, setSeenThemes] = useState(readSeenThemes)
  const dialog = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const shownThemes = useRef<string[] | null>(null)
  const newThemes = seenThemes.length
    ? THEMES.filter(({ id }) => !seenThemes.includes(id))
    : []

  useLayoutEffect(() => {
    applyTheme(active)
  }, [active])

  useLayoutEffect(() => {
    const picker = dialog.current
    const hasUnseenThemes = THEMES.some(({ id }) => !seenThemes.includes(id))
    if (!picker || picker.open || !hasUnseenThemes) return

    // Give the modal a focus target to return to when it closes.
    trigger.current?.focus()
    picker.showModal()
    shownThemes.current = markThemesSeen(seenThemes)
  }, [seenThemes])

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="icon-button theme-button"
        aria-label="Choose theme"
        aria-haspopup="dialog"
        title={`Choose theme (${active.name})`}
        onClick={() => dialog.current?.showModal()}
      >
        <Icon name="palette" size={20} />
      </button>
      <dialog
        ref={dialog}
        className="theme-dialog"
        aria-labelledby="theme-dialog-title"
        aria-describedby={newThemes.length ? 'theme-announcement' : undefined}
        onClose={() => {
          if (!shownThemes.current) return
          setSeenThemes(shownThemes.current)
          shownThemes.current = null
        }}
      >
        <div className="theme-dialog-header">
          <h2 id="theme-dialog-title">Choose theme</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close theme picker"
            onClick={() => dialog.current?.close()}
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        {newThemes.length > 0 && (
          <p className="theme-announcement" id="theme-announcement">
            {newThemes.length === 1
              ? 'New theme available'
              : 'New themes available'}
          </p>
        )}
        <ul className="theme-presets">
          {THEMES.map((theme) => {
            const isNew = newThemes.includes(theme)
            return (
              <li key={theme.id}>
                <button
                  type="button"
                  className="theme-option"
                  aria-pressed={theme.id === active.id}
                  aria-labelledby={`theme-name-${theme.id}`}
                  aria-describedby={`theme-description-${theme.id}${isNew ? ` theme-new-${theme.id}` : ''}`}
                  onClick={() => {
                    setActive(theme)
                    dialog.current?.close()
                  }}
                >
                  <ThemePreview id={theme.id} />
                  <span className="theme-option-label">
                    <span className="theme-option-title">
                      <strong id={`theme-name-${theme.id}`}>
                        {theme.name}
                      </strong>
                      {isNew && (
                        <span
                          className="theme-new"
                          id={`theme-new-${theme.id}`}
                        >
                          New
                        </span>
                      )}
                    </span>
                    <span id={`theme-description-${theme.id}`}>
                      {theme.description}
                    </span>
                  </span>
                  {theme.id === active.id && <Icon name="check" size={15} />}
                </button>
              </li>
            )
          })}
        </ul>
      </dialog>
    </>
  )
}

function ThemePreview({ id }: { id: Theme['id'] }) {
  if (id === 'chronicle') {
    return (
      <span
        className="theme-preview theme-preview-chronicle"
        aria-hidden="true"
      >
        <span className="theme-preview-head">
          <b>Logtime</b>
          <i />
        </span>
        <span className="theme-preview-chronicle-board">
          <span className="theme-preview-chronicle-slots">
            {[24, 52, 75, 42, 58, 32, 55, 0, 0, 0, 0, 0].map((fill, index) => (
              <i key={index} style={{ backgroundSize: `${fill}% 2px` }} />
            ))}
          </span>
          <span className="theme-preview-chronicle-seal">
            <span className="theme-preview-total">64.0</span>
          </span>
        </span>
      </span>
    )
  }

  return id === 'dark' ? (
    <span className="theme-preview theme-preview-ledger" aria-hidden="true">
      <span className="theme-preview-head">
        <b>logtime</b>
        <i />
      </span>
      <span className="theme-preview-total">64.0</span>
      <span className="theme-preview-ruler" />
      <span className="theme-preview-bars">
        {[24, 46, 34, 76, 48, 84, 39, 62].map((height, index) => (
          <i key={index} style={{ height: `${height}%` }} />
        ))}
      </span>
    </span>
  ) : (
    <span className="theme-preview theme-preview-showcase" aria-hidden="true">
      <span className="theme-preview-head">
        <b>logtime</b>
        <i />
      </span>
      <span className="theme-preview-paper">
        <span className="theme-preview-total">64.0</span>
        <i className="theme-preview-note" />
      </span>
      <span className="theme-preview-tiles">
        {[35, 65, 42, 78, 53].map((fill, index) => (
          <span key={index} style={{ backgroundSize: `100% ${fill}%` }}>
            <i />
          </span>
        ))}
      </span>
    </span>
  )
}
