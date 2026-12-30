import { Router } from 'express'
import { currency, filters } from '../../../shared/contracts.ts'
import type { Db } from './database.ts'
import { analytics } from './repositories/analytics.ts'
export function reports(db: Db) {
  const router = Router()
  const repo = analytics(db)
  router.get('/summary', async (req, res) => res.json(await repo.summary(filters.parse(req.query))))
  router.get('/countries', async (req, res) =>
    res.json(await repo.breakdown(filters.parse(req.query), 'country')),
  )
  router.get('/departments', async (req, res) =>
    res.json(await repo.breakdown(filters.parse(req.query), 'departmentId')),
  )
  router.get('/distribution', async (req, res) =>
    res.json(await repo.distribution(filters.extend({ currency }).parse(req.query))),
  )
  return router
}
