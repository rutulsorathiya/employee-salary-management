import { ZodError } from 'zod'
import type { ErrorRequestHandler } from 'express'
export class Failure extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}
export const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof Failure) {
    res.status(err.status).json({ code: err.code, message: err.message })
    return
  }
  if (err.code === '23505') {
    res
      .status(409)
      .json({ code: 'DUPLICATE_EMPLOYEE', message: 'Employee code or email already exists.' })
    return
  }
  if (err instanceof ZodError || err.code === '23503' || err.status === 400 || err.status === 413) {
    res.status(400).json({ code: 'INVALID_INPUT', message: 'Check the submitted fields.' })
    return
  }
  console.error('Unexpected request failure', err.name, err.code)
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Unable to complete the request.' })
}
