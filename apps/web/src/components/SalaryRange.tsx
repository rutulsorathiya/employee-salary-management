import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@mui/material'

import { employeeQuery, toMinor } from '../../../../shared/contracts'

export function SalaryRange() {
  const [params, set] = useSearchParams()
  const [error, show] = useState('')

  const field = (key: string, label: string) => (
    <input
      aria-label={label}
      placeholder={label}
      defaultValue={params.has(key) ? (Number(params.get(key)) / 100).toFixed(2) : ''}
      name={key}
    />
  )

  return (
    <form
      className="filters"
      onSubmit={(e) => {
        e.preventDefault()

        const next = new URLSearchParams(params)

        try {
          new FormData(e.currentTarget).forEach((value, key) =>
            value ? next.set(key, toMinor(String(value))) : next.delete(key),
          )

          next.delete('page')
          employeeQuery.parse(Object.fromEntries(next))
          show('')
          set(next)
        } catch {
          show('Enter a valid salary range.')
        }
      }}
    >
      {params.get('currency')}
      {field('minSalaryMinor', 'Minimum')}
      {field('maxSalaryMinor', 'Maximum')}

      <Button type="submit">Apply range</Button>
      {error}
    </form>
  )
}
