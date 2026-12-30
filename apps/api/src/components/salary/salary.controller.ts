import type { ValidatedHandler } from '../../middleware/validation.middleware.ts';
import { currentAuth } from '../auth/auth.middleware.ts';
import type { SalaryService } from './salary.service.ts';
import type { salaryValidator } from './salary.validator.ts';

export class SalaryController {
  private readonly salaries: SalaryService;

  constructor(salaries: SalaryService) {
    this.salaries = salaries;
  }

  readonly history: ValidatedHandler<typeof salaryValidator.history> = async (_req, res) => {
    const { params, query } = res.locals.input;

    res.json(await this.salaries.history(params.id, query));
  };

  readonly revise: ValidatedHandler<typeof salaryValidator.revise> = async (_req, res) => {
    const { params, body } = res.locals.input;

    const result = await this.salaries.revise(params.id, body, currentAuth(res).session.id);

    res.json(result);
  };
}
