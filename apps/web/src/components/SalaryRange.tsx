import { useSearchParams } from 'react-router-dom'
import { Button } from '@mui/material'
import { z } from 'zod'

import { employeeQuery, salaryInput } from '../../../../shared/contracts'
import { useFormErrors } from '../hooks/useFormErrors'

const optionalSalary = z.preprocess(
  (value) => (value === '' ? undefined : value),
  salaryInput.optional(),
)
const salaryRange = z.object({ minSalaryMinor: optionalSalary, maxSalaryMinor: optionalSalary })

export function SalaryRange() {
  const [params, set] = useSearchParams()
  const { errors, nativeField, report, reset } = useFormErrors()

  const field = (key: string, label: string) => (
    <div>
      <input
        aria-label={label}
        placeholder={label}
        defaultValue={params.has(key) ? (Number(params.get(key)) / 100).toFixed(2) : ''}
        {...nativeField(key)}
        onChange={reset}
      />
      {errors[key] && (
        <span className="field-error" id={key + '-error'}>
          {errors[key]}
        </span>
      )}
    </div>
  )

  return (
    <form
      noValidate
      className="filters"
      onSubmit={(e) => {
        e.preventDefault()

        const next = new URLSearchParams(params)

        try {
          const values = salaryRange.parse(Object.fromEntries(new FormData(e.currentTarget)))

          for (const [key, value] of Object.entries(values)) {
            if (value === undefined) next.delete(key)
            else next.set(key, value)
          }

          next.delete('page')
          employeeQuery.parse(Object.fromEntries(next))
          reset()
          set(next)
        } catch (error) {
          report(error, e.currentTarget)
        }
      }}
    >
      {params.get('currency')}
      {field('minSalaryMinor', 'Minimum')}
      {field('maxSalaryMinor', 'Maximum')}

      <Button type="submit">Apply range</Button>
    </form>
  )
}
