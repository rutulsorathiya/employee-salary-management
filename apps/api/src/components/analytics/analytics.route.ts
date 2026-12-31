import { Router } from 'express';

import { validate } from '../../middleware/validation.middleware.ts';
import { AnalyticsController } from './analytics.controller.ts';
import type { AnalyticsService } from './analytics.service.ts';
import { analyticsValidator } from './analytics.validator.ts';

export class AnalyticsRoute {
  readonly router = Router();

  constructor(analytics: AnalyticsService) {
    const controller = new AnalyticsController(analytics);

    this.router.get('/dashboard', validate(analyticsValidator.dashboard), controller.dashboard);
    this.router.get('/revision-trends', validate(analyticsValidator.report), controller.revisionTrends);
    this.router.get('/summary', validate(analyticsValidator.report), controller.summary);
    this.router.get('/countries', validate(analyticsValidator.report), controller.countries);
    this.router.get('/departments', validate(analyticsValidator.report), controller.departments);
    this.router.get('/distribution', validate(analyticsValidator.distribution), controller.distribution);
  }
}
