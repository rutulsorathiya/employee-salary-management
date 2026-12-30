import assert from 'node:assert/strict'
import test from 'node:test'

import { ApiError, normalizeApiError } from '../apps/web/src/services/api/apiError.ts'

test('Axios errors preserve field feedback and rate limit guidance', () => {
  const duplicate = normalizeApiError({
    isAxiosError: true,
    response: { status: 409, data: { message: 'Already in use.', field: 'email' }, headers: {} },
  })
  assert.ok(duplicate instanceof ApiError)
  assert.equal(duplicate.status, 409)
  assert.equal(duplicate.field, 'email')
  assert.equal(duplicate.message, 'Already in use.')

  const limited = normalizeApiError({
    isAxiosError: true,
    response: { status: 429, headers: { 'retry-after': '12' } },
  })
  assert.equal(limited.message, 'Too many requests. Retry in 12 seconds.')
})

test('Axios timeout and network failures give actionable messages without exposing request details', () => {
  const timeout = normalizeApiError({ isAxiosError: true, code: 'ECONNABORTED' })
  assert.match(timeout.message, /timed out/i)
  const network = normalizeApiError({
    isAxiosError: true,
    code: 'ERR_NETWORK',
    config: { data: 'private' },
  })
  assert.match(network.message, /connection/i)
  assert.equal('config' in network, false)
})
