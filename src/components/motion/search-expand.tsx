import * as React from 'react'
import { Search, X } from 'lucide-react'
import { useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface SearchExpandProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel?: string
  collapsedWidthClass?: string
  expandedWidthClass?: string
  enableGlobalShortcut?: boolean
  className?: string
  onSubmit?: (value: string) => void
}

/**
 * H. Search Expand
 * Compact search control that expands smoothly when activated or focused.
 * Supports Escape to clear/blur and optional "/" or Ctrl/Cmd+K shortcut.
 */
export function SearchExpand({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  collapsedWidthClass = 'w-44',
  expandedWidthClass = 'w-64 sm:w-72',
  enableGlobalShortcut = false,
  className,
  onSubmit,
}: SearchExpandProps) {
  const prefersReducedMotion = useReducedMotion()
  const [focused, setFocused] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const isExpanded = focused || value.length > 0

  React.useEffect(() => {
    if (!enableGlobalShortcut) return
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [enableGlobalShortcut])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit?.(value)
      }}
      className={cn(
        'relative flex items-center',
        isExpanded ? expandedWidthClass : collapsedWidthClass,
        prefersReducedMotion ? '' : 'transition-[width] duration-200 ease-out',
        className
      )}
    >
      <Search
        className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-ink-tertiary"
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            if (value) {
              onChange('')
            } else {
              inputRef.current?.blur()
            }
          }
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={cn(
          'h-8 w-full rounded-md border border-line bg-surface pl-8 pr-12 text-[12.5px] text-ink shadow-sm transition-colors placeholder:text-ink-tertiary focus-visible:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263449]/20 [&::-webkit-search-cancel-button]:hidden',
          isExpanded && 'bg-surface'
        )}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange('')
            inputRef.current?.focus()
          }}
          aria-label="Clear search"
          className="absolute right-2 flex h-4 w-4 items-center justify-center rounded-sm text-ink-tertiary hover:bg-surface-subtle hover:text-ink"
        >
          <X className="h-3 w-3" />
        </button>
      ) : enableGlobalShortcut && !isExpanded ? (
        <kbd className="pointer-events-none absolute right-2 hidden rounded-sm border border-line bg-surface-subtle px-1 py-0.5 font-mono text-[10px] leading-none text-ink-tertiary sm:inline-block">
          Ctrl K
        </kbd>
      ) : null}
    </form>
  )
}
