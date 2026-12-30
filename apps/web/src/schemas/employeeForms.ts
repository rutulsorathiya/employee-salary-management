import { createEmployee, profile, revision, salaryInput } from '../../../../shared/contracts.ts'

const newEmployeeForm = createEmployee.extend({ salaryMinor: salaryInput })
const revisionForm = revision.extend({ newSalaryMinor: salaryInput })

type Fields = Record<string, FormDataEntryValue>

export function parseNewEmployee(fields: Fields) {
  return newEmployeeForm.parse(fields)
}

export function parseProfile(fields: Fields, expectedVersion: number) {
  return profile.parse({ ...fields, expectedVersion })
}

export function parseRevision(form: FormData, expectedVersion: number) {
  return revisionForm.parse({
    expectedVersion,
    newSalaryMinor: form.get('salary'),
    reason: form.get('reason'),
  })
}
