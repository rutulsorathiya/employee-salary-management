import { validated } from '../../middleware/validation.middleware.ts';
import { currentAuth } from '../auth/auth.middleware.ts';
import type { EmployeeService } from './employee.service.ts';
import { employeeValidator } from './employee.validator.ts';

export function employeeController(employees: EmployeeService) {
  return {
    list: validated(employeeValidator.list, async ({ query }, res) => {
      res.json(await employees.list(query));
    }),

    create: validated(employeeValidator.create, async ({ body }, res) => {
      const employee = await employees.create(body, currentAuth(res).session.id);

      res.status(201).json(employee);
    }),

    find: validated(employeeValidator.find, async ({ params }, res) => {
      res.json(await employees.find(params.id));
    }),

    update: validated(employeeValidator.update, async ({ params, body }, res) => {
      res.json(await employees.update(params.id, body));
    }),
  };
}
