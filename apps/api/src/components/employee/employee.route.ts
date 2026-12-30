import { Router } from 'express';

import { employeeController } from './employee.controller.ts';
import type { EmployeeService } from './employee.service.ts';

export function employeeRoutes(employees: EmployeeService) {
  const router = Router();

  const controller = employeeController(employees);

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.get('/:id', controller.find);
  router.patch('/:id', controller.update);

  return router;
}
