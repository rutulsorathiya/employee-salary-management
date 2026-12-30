import { QueryClient } from '@tanstack/react-query'

import { employeeKeys, sessionKey } from '../constants/queryKeys'

export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
})

export function clearSession() {
  client.removeQueries({ predicate: (q) => q.queryKey[0] !== sessionKey[0] })
  client.setQueryData(sessionKey, null)
}

export function refreshEmployees() {
  return client.invalidateQueries({ queryKey: employeeKeys.all })
}
