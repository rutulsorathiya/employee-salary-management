import { ZodError } from 'zod'

export function formError(error: unknown) {
  if (error instanceof ZodError)
    return error.issues.map((i) => i.path.join('.') + ' ' + i.message).join(' · ')

  return (error as Error).message
}
