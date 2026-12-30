import axios from 'axios'

export class ApiError extends Error {
  readonly status: number
  readonly field?: string

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (axios.isCancel(error)) return new ApiError(0, 'Request cancelled.')

  if (!axios.isAxiosError<{ message?: string; field?: string }>(error))
    return new ApiError(0, 'Unable to complete the request.')

  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT')
    return new ApiError(0, 'The request timed out. Please try again.')

  if (!error.response)
    return new ApiError(0, 'Unable to reach the server. Check your connection and try again.')

  const { status, headers, data } = error.response
  const retryAfter = headers['retry-after']

  if (status === 429 && retryAfter)
    return new ApiError(status, 'Too many requests. Retry in ' + retryAfter + ' seconds.')

  const message =
    typeof data?.message === 'string' ? data.message : 'Unable to complete the request.'

  return new ApiError(status, message, data?.field)
}
