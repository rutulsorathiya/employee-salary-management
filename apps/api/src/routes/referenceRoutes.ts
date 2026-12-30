import { Router } from 'express'
import type { ReferenceRepository } from '../repositories/referenceRepository.ts'

export function referenceRoutes(references: ReferenceRepository) {
  const router = Router()
  router.get('/countries', async (_req, res) => res.json(await references.countries()))
  router.get('/departments', async (_req, res) => res.json(await references.departments()))
  return router
}
