import { createEmployee, profile, revision, toMinor } from '../../../../shared/contracts.ts'

type Fields = Record<string, FormDataEntryValue>

export function parseNewEmployee(fields: Fields) {
  return createEmployee.parse({ ...fields, salaryMinor: toMinor(String(fields.salaryMinor)) })
}

export function parseProfile(fields: Fields, expectedVersion: number) {
  return profile.parse({ ...fields, expectedVersion })
}

export function parseRevision(form: FormData, expectedVersion: number) {
  return revision.parse({
    expectedVersion,
    newSalaryMinor: toMinor(String(form.get('salary'))),
    reason: form.get('reason'),
  })
}
