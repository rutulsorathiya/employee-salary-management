import { Router } from 'express';

import { salaryController } from './salary.controller.ts';
import type { SalaryService } from './salary.service.ts';

export function salaryRoutes(salaries: SalaryService) {
  const router = Router();

  const controller = salaryController(salaries);

  router.get('/:id/salary-history', controller.history);
  router.patch('/:id/salary', controller.revise);

  return router;
}
