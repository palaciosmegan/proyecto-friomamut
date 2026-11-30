import { clsx } from 'clsx'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export interface DropdownOption {
  value: string
  label: string
}

interface DropdownProps {
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  className?: string
}

export const Dropdown = ({ value, options, onChange, className }: DropdownProps) => {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const rafRef = useRef<number | null>(null)
  const [pos, setPos] = useState({ left: 0, top: 0, minWidth: 0, ready: false })

  const selected = options.find(o => o.value === value) ?? options[0]

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return
    const r = trigger.getBoundingClientRect()
    const gap = 8
    const menuH = menu.offsetHeight
    const spaceBelow = window.innerHeight - r.bottom
    const dropUp = spaceBelow < menuH + gap && r.top > spaceBelow
    const top = dropUp ? r.top - menuH - gap : r.bottom + gap

    const minWidth = r.width
    const menuW = Math.max(menu.offsetWidth, minWidth)
    let left = r.left
    if (left + menuW > window.innerWidth - gap) left = window.innerWidth - gap - menuW
    if (left < gap) left = gap

    // Bail out of the state update (and its re-render) when nothing moved.
    setPos(prev =>
      prev.ready && prev.left === left && prev.top === top && prev.minWidth === minWidth
        ? prev
        : { left, top, minWidth, ready: true },
    )
  }, [])

  useLayoutEffect(() => {
    if (open) updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    // Coalesce scroll/resize bursts into one reposition per frame.
    const scheduleReposition = () => {
      if (rafRef.current != null) return
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null
        updatePosition()
      })
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    window.addEventListener('scroll', scheduleReposition, true)
    window.addEventListener('resize', scheduleReposition)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointerDown)
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      window.removeEventListener('scroll', scheduleReposition, true)
      window.removeEventListener('resize', scheduleReposition)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointerDown)
    }
  }, [open, updatePosition])

  const handleSelect = (v: string) => {
    onChange(v)
    setOpen(false)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        // Boton de barra de herramientas, no accion principal: el azul de
        // acento queda para "Guardar" y similares.
        className={clsx('btn btn-secondary appearance-none cursor-pointer', className)}
      >
        {selected?.label ?? ''}
        <svg
          className={clsx(
            'pointer-events-none shrink-0 transition-transform duration-200',
            open && 'rotate-180',
          )}
          xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"
        >
          <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
        </svg>
      </button>

      {open && createPortal(
        <ul
          ref={menuRef}
          role="listbox"
          // Menu de macOS: material oscuro, esquinas de 10px, margen interno
          // y la opcion resaltada con el azul de acento.
          className="fixed z-[100] max-h-[60vh] overflow-auto p-1 rounded-[10px] border border-white/10 bg-[rgba(28,32,42,0.92)] backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
          style={{ left: pos.left, top: pos.top, minWidth: pos.minWidth, visibility: pos.ready ? 'visible' : 'hidden' }}
        >
          {options.map(o => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onClick={() => handleSelect(o.value)}
              className={clsx(
                'flex items-center gap-2 cursor-pointer pl-2.5 pr-5 py-2 rounded-[8px] text-[16px] transition-colors',
                'hover:bg-[#0a84ff] hover:text-white',
                o.value === value ? 'text-white font-medium' : 'text-white/80',
              )}
            >
              {/* Tilde en la opcion actual, como en los menus de macOS */}
              <span className="w-3 text-xs" aria-hidden>{o.value === value ? '✓' : ''}</span>
              {o.label}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  )
}
