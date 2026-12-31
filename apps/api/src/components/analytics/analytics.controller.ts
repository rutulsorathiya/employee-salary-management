import type { ValidatedHandler } from '../../middleware/validation.middleware.ts';
import type { AnalyticsService } from './analytics.service.ts';
import type { analyticsValidator } from './analytics.validator.ts';

export class AnalyticsController {
  private readonly analytics: AnalyticsService;

  constructor(analytics: AnalyticsService) {
    this.analytics = analytics;
  }

  readonly dashboard: ValidatedHandler<typeof analyticsValidator.dashboard> = async (_req, res) => {
    res.json(await this.analytics.dashboard());
  };

  readonly revisionTrends: ValidatedHandler<typeof analyticsValidator.report> = async (_req, res) => {
    res.json(await this.analytics.revisionTrends(res.locals.input.query));
  };

  readonly summary: ValidatedHandler<typeof analyticsValidator.report> = async (_req, res) => {
    const { query } = res.locals.input;

    res.json(await this.analytics.summary(query));
  };

  readonly countries: ValidatedHandler<typeof analyticsValidator.report> = async (_req, res) => {
    const { query } = res.locals.input;

    res.json(await this.analytics.breakdown(query, 'country'));
  };

  readonly departments: ValidatedHandler<typeof analyticsValidator.report> = async (_req, res) => {
    const { query } = res.locals.input;

    res.json(await this.analytics.breakdown(query, 'departmentId'));
  };

  readonly distribution: ValidatedHandler<typeof analyticsValidator.distribution> = async (_req, res) => {
    const { query } = res.locals.input;

    res.json(await this.analytics.distribution(query));
  };
}
