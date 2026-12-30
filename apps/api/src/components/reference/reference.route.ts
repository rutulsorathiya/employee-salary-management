import { Router } from 'express';

import { ReferenceController } from './reference.controller.ts';
import type { ReferenceRepository } from './reference.repository.ts';

export class ReferenceRoute {
  readonly router = Router();

  constructor(references: ReferenceRepository) {
    const controller = new ReferenceController(references);

    this.router.get('/countries', controller.countries);
    this.router.get('/departments', controller.departments);
  }
}
