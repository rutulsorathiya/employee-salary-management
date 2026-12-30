import { useSearchParams } from 'react-router-dom'

export function useFilters() {
  const [params, set] = useSearchParams()

  function update(key: string, value: string) {
    const copy = new URLSearchParams(params)

    if (key !== 'page') copy.delete('page')

    if (key === 'currency') {
      copy.delete('minSalaryMinor')
      copy.delete('maxSalaryMinor')

      if (copy.get('sortBy') === 'salaryMinor') copy.delete('sortBy')
    }

    if (value) copy.set(key, value)
    else copy.delete(key)

    set(copy, { replace: key === 'search' })
  }

  return { params, update, reset: () => set({}) }
}
