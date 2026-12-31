import type { z } from 'zod';

import type { filters, Summary, Distribution } from '../../../../../shared/contracts.ts';
import type { AnalyticsGroup, AnalyticsRepository } from './analytics.repository.ts';

type Filters = z.infer<typeof filters>;

export function analyticsService(repo: AnalyticsRepository) {
  async function groups(input: Filters, group: AnalyticsGroup) {
    const rows = await repo.groups(input, group);
    const items = new Map<string, Summary>();

    for (const { key, ...metrics } of rows) {
      const summary: Summary = items.get(key) ?? { headcount: 0, salaryByCurrency: [] };

      summary.headcount += metrics.headcount;
      summary.salaryByCurrency.push(metrics);
      items.set(key, summary);
    }

    return items;
  }

  return {
    dashboard: repo.dashboard,
    revisionTrends: repo.revisionTrends,

    async summary(input: Filters): Promise<Summary> {
      const all = await groups(input, 'overall');

      return (
        all.get('all') ?? {
          headcount: 0,
          salaryByCurrency: input.currency
            ? [
                {
                  currency: input.currency,
                  headcount: 0,
                  totalMinor: '0',
                  minMinor: null,
                  maxMinor: null,
                  averageMinor: null,
                  medianMinor: null,
                },
              ]
            : [],
        }
      );
    },

    async breakdown(input: Filters, group: Exclude<AnalyticsGroup, 'overall'>) {
      return Array.from(await groups(input, group), ([key, summary]) => ({ [group]: key, summary }));
    },

    async distribution(input: Filters & { currency: string }): Promise<Distribution> {
      const step = input.currency === 'INR' ? 50000000n : 2500000n;
      const lower = [0n, 1n, 2n, 3n, 4n, 6n].map((n) => String(n * step));
      const counts = await repo.distribution(input, lower);

      return {
        currency: input.currency,

        bands: lower.map((value, i) => ({
          lowerInclusiveMinor: value,
          upperExclusiveMinor: lower[i + 1] ?? null,
          count: counts.get(i + 1) ?? 0,
        })),
      };
    },
  };
}

export type AnalyticsService = ReturnType<typeof analyticsService>;
