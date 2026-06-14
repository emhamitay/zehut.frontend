import { useEffect, useRef, useState } from 'react'
import { listUsers, type AuthUser } from '../lib/api'

type Props = {
  value: AuthUser | null
  onChange: (user: AuthUser | null) => void
  placeholder?: string
  className?: string
}

export function UserPicker({ value, onChange, placeholder = 'חפש משתמש...', className = '' }: Props) {
  const [users, setUsers] = useState<AuthUser[]>([])
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listUsers().then(setUsers).catch(() => {})
  }, [])

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const filtered = users.filter((u) =>
    u.username.toLowerCase().includes(query.toLowerCase()),
  )

  function select(user: AuthUser) {
    onChange(user)
    setQuery(user.username)
    setOpen(false)
  }

  function handleInput(e: React.ChangeEvent<HTMLInputElement>) {
    setQuery(e.target.value)
    setOpen(true)
    if (value && e.target.value !== value.username) {
      onChange(null)
    }
  }

  return (
    <div ref={ref} className={`relative ${className}`}>
      <input
        type="text"
        value={query}
        onChange={handleInput}
        onFocus={() => setOpen(true)}
        placeholder={placeholder}
        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-ring"
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full rounded-md border border-border bg-card shadow-lg">
          {filtered.map((u) => (
            <li
              key={u.id}
              onMouseDown={(e) => {
                e.preventDefault()
                select(u)
              }}
              className={`cursor-pointer px-3 py-2 text-sm hover:bg-muted/50 ${
                value?.id === u.id ? 'bg-muted/30 font-medium' : ''
              }`}
            >
              {u.username}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
