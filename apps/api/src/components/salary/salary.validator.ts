import { z } from 'zod';

import { pagination, revision } from '../../../../../shared/contracts.ts';
import { employeeParams } from '../employee/employee.validator.ts';

export const salaryValidator = {
  history: z.object({ params: employeeParams, query: pagination }),
  revise: z.object({ params: employeeParams, body: revision }),
};
