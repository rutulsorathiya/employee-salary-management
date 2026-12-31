import { z } from 'zod'

export const amount = z
  .string()
  .regex(/^(0|[1-9]\d{0,10})$/, { error: 'Invalid salary amount', abort: true })

export const salaryInput = z
  .string()
  .trim()
  .min(1, 'Enter an annual salary.')
  .regex(/^\d{1,9}(\.\d{1,2})?$/, 'Use up to 9 digits and 2 decimal places, such as 50000.00.')
  .transform((value) => {
    const [units, cents = ''] = value.split('.')

    return (BigInt(units) * 100n + BigInt(cents.padEnd(2, '0'))).toString()
  })
  .pipe(amount)

export function toMinor(input: string) {
  return salaryInput.parse(input)
}

export const currency = z.enum(['INR', 'USD', 'GBP', 'EUR'])
const status = z.enum(['ACTIVE', 'INACTIVE'])
const name = z.string().trim().min(1).max(120)
const email = z.string().trim().toLowerCase().pipe(z.email().max(254))

export const login = z.strictObject({ email, password: z.string().min(1).max(256) })

const expectedVersion = z.int().positive().max(2147483646)
const country = z.string().regex(/^[A-Z]{2}$/)
const fields = z.strictObject({ name, email, jobTitle: name, departmentId: z.uuid(), country })

export const createEmployee = fields.extend({
  currency,
  salaryMinor: amount,
})

export const profile = fields
  .partial()
  .extend({ status: status.optional(), expectedVersion })
  .refine((input) => Object.keys(input).length > 1)

export const revision = z.strictObject({
  expectedVersion,
  newSalaryMinor: amount,
  reason: z.string().trim().min(1).max(500),
})

export const pagination = z.strictObject({
  page: z
    .string()
    .regex(/^[1-9]\d{0,6}$/)
    .transform(Number)
    .default(1),

  limit: z.enum(['10', '25', '50']).transform(Number).default(25),
})

export const filters = z.strictObject({
  country: country.optional(),
  departmentId: z.uuid().optional(),
  status: status.default('ACTIVE'),
  currency: currency.optional(),
})

export const employeeQuery = filters
  .extend({
    ...pagination.shape,
    search: name.optional(),
    minSalaryMinor: amount.optional(),
    maxSalaryMinor: amount.optional(),
    sortBy: z.enum(['name', 'employeeCode', 'salaryMinor']).default('name'),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  })
  .refine(
    (q) => q.currency || !(q.minSalaryMinor || q.maxSalaryMinor || q.sortBy === 'salaryMinor'),
    'Select a currency first',
  )
  .refine(
    (q) =>
      !q.minSalaryMinor ||
      !q.maxSalaryMinor ||
      BigInt(q.minSalaryMinor) <= BigInt(q.maxSalaryMinor),
    { path: ['maxSalaryMinor'], message: 'Maximum must be at least the minimum.' },
  )

export type Employee = z.infer<typeof createEmployee> & {
  id: string
  employeeCode: string
  status: z.infer<typeof status>
  version: number
}

export type Session = { id: string; name: string; email: string; role: 'HR'; csrfToken: string }
export type LoginResponse = Session & { accessToken: string }

export type Department = { id: string; name: string }
export type Country = { code: string; name: string }

export type Page<T> = {
  data: T[]
  pagination: { total: number; page: number; limit: number; totalPages: number }
}

export type Revision = {
  id: string
  employeeId: string
  employeeVersion: number
  previousSalaryMinor: string | null
  newSalaryMinor: string
  currency: string
  changedBy: string | null
  reason: string
  kind: 'INITIAL' | 'REVISION'
  createdAt: string
}

export type Metrics = {
  currency: string
  headcount: number
  totalMinor: string
  averageMinor: string | null
  medianMinor: string | null
  minMinor: string | null
  maxMinor: string | null
}

export type Summary = { headcount: number; salaryByCurrency: Metrics[] }

export type Distribution = {
  currency: string
  bands: { lowerInclusiveMinor: string; upperExclusiveMinor: string | null; count: number }[]
}

export type RevisionMonth = { month: string; count: number }

export type Dashboard = {
  active: number
  inactive: number
  departments: number
  countries: { name: string; count: number }[]
  payroll: { currency: string; totalMinor: string }[]
  recent: {
    id: string
    employeeId: string
    name: string
    reason: string
    createdAt: string
    currency: string
    previousSalaryMinor: string
    newSalaryMinor: string
  }[]
}
