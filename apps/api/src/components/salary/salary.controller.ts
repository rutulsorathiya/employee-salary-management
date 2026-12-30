import { validated } from '../../middleware/validation.middleware.ts';
import { currentAuth } from '../auth/auth.middleware.ts';
import type { SalaryService } from './salary.service.ts';
import { salaryValidator } from './salary.validator.ts';

export function salaryController(salaries: SalaryService) {
  return {
    history: validated(salaryValidator.history, async ({ params, query }, res) => {
      res.json(await salaries.history(params.id, query));
    }),

    revise: validated(salaryValidator.revise, async ({ params, body }, res) => {
      const result = await salaries.revise(params.id, body, currentAuth(res).session.id);

      res.json(result);
    }),
  };
}
