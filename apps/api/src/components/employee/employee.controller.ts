import type { ValidatedHandler } from '../../middleware/validation.middleware.ts';
import { currentAuth } from '../auth/auth.middleware.ts';
import type { EmployeeService } from './employee.service.ts';
import type { employeeValidator } from './employee.validator.ts';

export class EmployeeController {
  private readonly employees: EmployeeService;

  constructor(employees: EmployeeService) {
    this.employees = employees;
  }

  readonly list: ValidatedHandler<typeof employeeValidator.list> = async (_req, res) => {
    const { query } = res.locals.input;

    res.json(await this.employees.list(query));
  };

  readonly create: ValidatedHandler<typeof employeeValidator.create> = async (_req, res) => {
    const { body } = res.locals.input;

    const employee = await this.employees.create(body, currentAuth(res).session.id);

    res.status(201).json(employee);
  };

  readonly find: ValidatedHandler<typeof employeeValidator.find> = async (_req, res) => {
    const { params } = res.locals.input;

    res.json(await this.employees.find(params.id));
  };

  readonly update: ValidatedHandler<typeof employeeValidator.update> = async (_req, res) => {
    const { params, body } = res.locals.input;

    res.json(await this.employees.update(params.id, body));
  };
}
