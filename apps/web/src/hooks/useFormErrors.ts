import { useState } from 'react'
import { ZodError } from 'zod'

import { useToast } from '../context/ToastContext'
import { ApiError } from '../services/api/apiError'
import { fieldErrors, formError } from '../utils/formError'

export function useFormErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const notify = useToast()

  function report(error: unknown, form: HTMLFormElement) {
    const fields = error instanceof ZodError ? fieldErrors(error, form) : {}

    if (error instanceof ApiError && error.field && form.elements.namedItem(error.field))
      fields[error.field] = error.message

    setErrors(fields)

    if (!Object.keys(fields).length) {
      notify(formError(error))
      return
    }

    const first = Array.from(form.elements).find(
      (element) => fields[element.getAttribute('name') ?? ''],
    )

    if (first instanceof HTMLElement) {
      // MUI Select submits a hidden input beside its focusable trigger.
      const control = first.parentElement?.querySelector<HTMLElement>('[role="combobox"]') ?? first

      control.focus()
    }
  }

  function clear(name: string) {
    if (errors[name]) setErrors((previous) => ({ ...previous, [name]: '' }))
  }

  function field(name: string) {
    return {
      name,
      error: Boolean(errors[name]),
      helperText: errors[name],
      onChange: () => clear(name),
    }
  }

  function nativeField(name: string) {
    return {
      name,
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? name + '-error' : undefined,
      onChange: () => clear(name),
    }
  }

  return { field, nativeField, errors, report, reset: () => setErrors({}), notify }
}
