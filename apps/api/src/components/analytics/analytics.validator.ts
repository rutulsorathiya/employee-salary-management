import { z } from 'zod';

import { currency, filters } from '../../../../../shared/contracts.ts';

export const analyticsValidator = {
  dashboard: z.object({ query: z.strictObject({}) }),
  report: z.object({ query: filters }),
  distribution: z.object({ query: filters.extend({ currency }) }),
};
