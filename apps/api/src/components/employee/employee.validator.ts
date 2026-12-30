import { z } from 'zod';

import { createEmployee, employeeQuery, profile } from '../../../../../shared/contracts.ts';

export const employeeParams = z.object({ id: z.uuid() });

export const employeeValidator = {
  list: z.object({ query: employeeQuery }),
  create: z.object({ body: createEmployee }),
  find: z.object({ params: employeeParams }),
  update: z.object({ params: employeeParams, body: profile }),
};
