import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'

import { useFilters } from '../hooks/useFilters'

export function EmployeeSearch() {
  const { params, update } = useFilters()
  const value = params.get('search') ?? ''

  const [draft, setDraft] = useState(value)
  const [previousSearch, setPreviousSearch] = useState(value)

  // Reset the draft on URL navigation without remounting the focused input.
  if (previousSearch !== value) {
    setPreviousSearch(value)
    setDraft(value)
  }

  useEffect(() => {
    if (draft === value) return

    const timer = setTimeout(() => update('search', draft.trim()), 300)

    return () => clearTimeout(timer)
  }, [draft, update, value])

  return (
    <label className="search">
      <Search size={18} />
      <input
        type="search"
        aria-label="Search employees"
        placeholder="Search name, code or email"
        maxLength={120}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
    </label>
  )
}
