import { Router } from 'express'
import { currency, filters } from '../../../../shared/contracts.ts'
import type { AnalyticsService } from '../services/analyticsService.ts'

const distributionFilters = filters.extend({ currency })

export function analyticsRoutes(analytics: AnalyticsService) {
  const router = Router()
  router.get('/summary', async (req, res) =>
    res.json(await analytics.summary(filters.parse(req.query))),
  )
  router.get('/countries', async (req, res) =>
    res.json(await analytics.breakdown(filters.parse(req.query), 'country')),
  )
  router.get('/departments', async (req, res) =>
    res.json(await analytics.breakdown(filters.parse(req.query), 'departmentId')),
  )
  router.get('/distribution', async (req, res) =>
    res.json(await analytics.distribution(distributionFilters.parse(req.query))),
  )
  return router
}
