import { Router } from 'express';

import { validate } from '../../middleware/validation.middleware.ts';
import { EmployeeController } from './employee.controller.ts';
import type { EmployeeService } from './employee.service.ts';
import { employeeValidator } from './employee.validator.ts';

export class EmployeeRoute {
  readonly router = Router();

  constructor(employees: EmployeeService) {
    const controller = new EmployeeController(employees);

    this.router.get('/', validate(employeeValidator.list), controller.list);
    this.router.post('/', validate(employeeValidator.create), controller.create);
    this.router.get('/:id', validate(employeeValidator.find), controller.find);
    this.router.patch('/:id', validate(employeeValidator.update), controller.update);
  }
}
