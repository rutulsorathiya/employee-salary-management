import { validated } from '../../middleware/validation.middleware.ts';
import type { AnalyticsService } from './analytics.service.ts';
import { analyticsValidator } from './analytics.validator.ts';

export function analyticsController(analytics: AnalyticsService) {
  return {
    summary: validated(analyticsValidator.report, async ({ query }, res) => {
      res.json(await analytics.summary(query));
    }),

    countries: validated(analyticsValidator.report, async ({ query }, res) => {
      res.json(await analytics.breakdown(query, 'country'));
    }),

    departments: validated(analyticsValidator.report, async ({ query }, res) => {
      res.json(await analytics.breakdown(query, 'departmentId'));
    }),

    distribution: validated(analyticsValidator.distribution, async ({ query }, res) => {
      res.json(await analytics.distribution(query));
    }),
  };
}
