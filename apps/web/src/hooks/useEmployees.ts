import { skipToken, useQuery } from '@tanstack/react-query'

import { employeeKeys } from '../constants/queryKeys'
import { getEmployee, getEmployees, getSalaryHistory } from '../services/api/employeeService'

export function useEmployees(query: string) {
  return useQuery({
    queryKey: employeeKeys.list(query),
    queryFn: () => getEmployees(query),
  })
}

export function useEmployee(id?: string) {
  return useQuery({
    queryKey: employeeKeys.detail(id),
    queryFn: id ? () => getEmployee(id) : skipToken,
  })
}

export function useSalaryHistory(id: string, page: number) {
  return useQuery({
    queryKey: employeeKeys.history(id, page),
    queryFn: () => getSalaryHistory(id, page),
  })
}
