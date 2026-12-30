import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useFilters } from '../hooks/useFilters'

export function EmployeeSearch() {
  const { params, update } = useFilters()
  const value = params.get('search') ?? ''
  const [draft, setDraft] = useState(value)
  useEffect(() => {
    setDraft(value)
  }, [value])
  useEffect(() => {
    if (draft === value) return
    const timer = setTimeout(() => update('search', draft.trim()), 300)
    return () => clearTimeout(timer)
  }, [draft, params])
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
