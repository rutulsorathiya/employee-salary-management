import { z } from 'zod';

import { currency, filters } from '../../../../../shared/contracts.ts';

export const analyticsValidator = {
  report: z.object({ query: filters }),
  distribution: z.object({ query: filters.extend({ currency }) }),
};
