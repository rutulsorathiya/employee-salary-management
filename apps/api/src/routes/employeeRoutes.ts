import { Router } from 'express'
import { z } from 'zod'
import {
  employeeQuery,
  pagination,
  createEmployee,
  profile,
  revision,
} from '../../../../shared/contracts.ts'
import { currentAuth } from '../middleware/requireHR.ts'
import type { EmployeeService } from '../services/employeeService.ts'
import type { SalaryService } from '../services/salaryService.ts'

const employeeId = z.uuid()

export function employeeRoutes(employees: EmployeeService, salaries: SalaryService) {
  const router = Router()
  router.get('/', async (req, res) =>
    res.json(await employees.list(employeeQuery.parse(req.query))),
  )
  router.post('/', async (req, res) => {
    const employee = await employees.create(
      createEmployee.parse(req.body),
      currentAuth(res).session.id,
    )
    res.status(201).json(employee)
  })
  router.get('/:id', async (req, res) =>
    res.json(await employees.find(employeeId.parse(req.params.id))),
  )
  router.patch('/:id', async (req, res) =>
    res.json(await employees.update(employeeId.parse(req.params.id), profile.parse(req.body))),
  )
  router.get('/:id/salary-history', async (req, res) =>
    res.json(await employees.history(employeeId.parse(req.params.id), pagination.parse(req.query))),
  )
  router.patch('/:id/salary', async (req, res) =>
    res.json(
      await salaries.revise(
        employeeId.parse(req.params.id),
        revision.parse(req.body),
        currentAuth(res).session.id,
      ),
    ),
  )
  return router
}
