import { Button, MenuItem, Select, type SelectChangeEvent } from '@mui/material'

import { currency } from '../../../../shared/contracts'
import { useReferences } from '../hooks/useReferences'
import { useFilters } from '../hooks/useFilters'

export function Filters() {
  const { params, update, reset } = useFilters()
  const refs = useReferences()

  const select = (key: string, label: string) => ({
    displayEmpty: true,
    inputProps: { 'aria-label': label },
    value: params.get(key) ?? '',
    onChange: (e: SelectChangeEvent<string>) => update(key, e.target.value),
  })

  return (
    <div className="filters">
      <Select {...select('country', 'Country')}>
        <MenuItem value="">All countries</MenuItem>
        {refs.data?.countries.map((c) => (
          <MenuItem key={c.code} value={c.code}>
            {c.name}
          </MenuItem>
        ))}
      </Select>
      <Select {...select('departmentId', 'Department')}>
        <MenuItem value="">All departments</MenuItem>
        {refs.data?.departments.map((d) => (
          <MenuItem key={d.id} value={d.id}>
            {d.name}
          </MenuItem>
        ))}
      </Select>
      <Select {...select('currency', 'Currency')}>
        <MenuItem value="">All currencies</MenuItem>
        {currency.options.map((c) => (
          <MenuItem key={c} value={c}>
            {c}
          </MenuItem>
        ))}
      </Select>
      <Select {...select('status', 'Status')}>
        <MenuItem value="">Active</MenuItem>
        <MenuItem value="INACTIVE">Inactive</MenuItem>
      </Select>
      <Button onClick={reset}>Reset</Button>
    </div>
  )
}
