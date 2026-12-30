import { reviseSalary } from './repositories/salaries.ts'
import { revision } from '../../../shared/contracts.ts'
import { Router } from 'express'
import { z } from 'zod'
import type { Db } from './database.ts'
import { employees } from './repositories/employees.ts'
import { employeeQuery, pagination, createEmployee, profile } from '../../../shared/contracts.ts'
export function employeeRoutes(db: Db) {
  const repo = employees(db)
  const router = Router()
  router.get('/countries', async (_req, res) => res.json(await repo.countries()))
  router.get('/departments', async (_req, res) => res.json(await repo.departments()))
  router.get('/employees', async (req, res) =>
    res.json(await repo.list(employeeQuery.parse(req.query))),
  )
  router.post('/employees', async (req, res) =>
    res.status(201).json(await repo.create(createEmployee.parse(req.body), res.locals.session.id)),
  )
  router.get('/employees/:id', async (req, res) =>
    res.json(await repo.find(z.uuid().parse(req.params.id))),
  )
  router.patch('/employees/:id', async (req, res) =>
    res.json(await repo.update(z.uuid().parse(req.params.id), profile.parse(req.body))),
  )
  router.get('/employees/:id/salary-history', async (req, res) =>
    res.json(await repo.history(z.uuid().parse(req.params.id), pagination.parse(req.query))),
  )
  router.patch('/employees/:id/salary', async (req, res) =>
    res.json(
      await reviseSalary(
        db,
        z.uuid().parse(req.params.id),
        revision.parse(req.body),
        res.locals.session.id,
      ),
    ),
  )
  return router
}
