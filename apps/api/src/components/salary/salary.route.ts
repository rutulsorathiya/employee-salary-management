import { Router } from 'express';

import { validate } from '../../middleware/validation.middleware.ts';
import { SalaryController } from './salary.controller.ts';
import type { SalaryService } from './salary.service.ts';
import { salaryValidator } from './salary.validator.ts';

export class SalaryRoute {
  readonly router = Router();

  constructor(salaries: SalaryService) {
    const controller = new SalaryController(salaries);

    this.router.get('/:id/salary-history', validate(salaryValidator.history), controller.history);
    this.router.patch('/:id/salary', validate(salaryValidator.revise), controller.revise);
  }
}
