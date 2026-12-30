import { ZodError } from 'zod'

const messages: Record<string, string> = {
  employeeCode: 'Use 1 to 32 letters, numbers or hyphens.',
  name: 'Enter a full name of up to 120 characters.',
  jobTitle: 'Enter a job title of up to 120 characters.',
  email: 'Enter a valid work email.',
  password: 'Enter your password.',
  country: 'Choose a country.',
  currency: 'Choose a currency.',
  departmentId: 'Choose a department.',
  reason: 'Enter a reason.',
}

export function fieldErrors(error: ZodError, form: HTMLFormElement) {
  const errors: Record<string, string> = {}

  for (const issue of error.issues) {
    const key = String(issue.path[0])
    const name = key === 'newSalaryMinor' ? 'salary' : key

    if (!form.elements.namedItem(name) || errors[name]) continue

    if (name === 'email' && !String(new FormData(form).get(name)).trim())
      errors[name] = 'Enter your work email.'
    else if (issue.code === 'too_big' && name === 'reason')
      errors[name] = 'Use 500 characters or fewer.'
    else if (issue.code === 'too_big' && name === 'password')
      errors[name] = 'Use 256 characters or fewer.'
    else errors[name] = messages[name] ?? issue.message
  }

  return errors
}

export function formError(error: unknown) {
  if (error instanceof ZodError) return 'Unable to validate this form. Please try again.'

  if (error instanceof TypeError)
    return 'Unable to reach the server. Check your connection and try again.'

  return error instanceof Error ? error.message : 'Unable to save changes. Please try again.'
}
