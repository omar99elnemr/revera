/**
 * Accessibility utilities for ARIA labels, focus management, and keyboard navigation.
 */

/** Generate a unique ID for ARIA relationships */
let idCounter = 0
export function generateId(prefix = 'reserva'): string {
  return `${prefix}-${++idCounter}`
}

/** Trap focus within a container element (for modals/dialogs) */
export function trapFocus(container: HTMLElement) {
  const focusableSelectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ')

  const focusableElements = container.querySelectorAll<HTMLElement>(focusableSelectors)
  const firstFocusable = focusableElements[0]
  const lastFocusable = focusableElements[focusableElements.length - 1]

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return

    if (e.shiftKey) {
      if (document.activeElement === firstFocusable) {
        e.preventDefault()
        lastFocusable?.focus()
      }
    } else {
      if (document.activeElement === lastFocusable) {
        e.preventDefault()
        firstFocusable?.focus()
      }
    }
  }

  container.addEventListener('keydown', handleKeyDown)
  firstFocusable?.focus()

  return () => container.removeEventListener('keydown', handleKeyDown)
}

/** Screen reader only text (visually hidden but accessible) */
export const srOnly: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  borderWidth: 0,
}

/** Announce a message to screen readers via a live region */
export function announce(message: string, priority: 'polite' | 'assertive' = 'polite') {
  let announcer = document.getElementById('reserva-announcer')
  if (!announcer) {
    announcer = document.createElement('div')
    announcer.id = 'reserva-announcer'
    announcer.setAttribute('aria-live', priority)
    announcer.setAttribute('aria-atomic', 'true')
    Object.assign(announcer.style, srOnly)
    document.body.appendChild(announcer)
  }
  announcer.setAttribute('aria-live', priority)
  announcer.textContent = ''
  // Force reflow so screen reader picks up the change
  requestAnimationFrame(() => {
    announcer!.textContent = message
  })
}

/** Common ARIA props for interactive table rows */
export function tableRowProps(label: string, onClick?: () => void) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': label,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onClick?.()
      }
    },
  }
}
