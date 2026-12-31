export const sessionKey = ['session'] as const
export const referencesKey = ['references'] as const

// All views affected by an employee or salary edit share one invalidation prefix.
const employees = ['employees'] as const

export const employeeKeys = {
  all: employees,
  list: (query: string) => [...employees, 'list', query] as const,
  detail: (id?: string) => [...employees, 'detail', id] as const,
  history: (id: string, page: number) => [...employees, 'history', id, page] as const,

  dashboard: [...employees, 'dashboard'] as const,
  analytics: (query: string) => [...employees, 'analytics', query] as const,
}
