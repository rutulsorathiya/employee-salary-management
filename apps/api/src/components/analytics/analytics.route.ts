import { Router } from 'express';

import { analyticsController } from './analytics.controller.ts';
import type { AnalyticsService } from './analytics.service.ts';

export function analyticsRoutes(analytics: AnalyticsService) {
  const router = Router();

  const controller = analyticsController(analytics);

  router.get('/summary', controller.summary);
  router.get('/countries', controller.countries);
  router.get('/departments', controller.departments);
  router.get('/distribution', controller.distribution);

  return router;
}
