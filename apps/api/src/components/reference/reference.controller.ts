import type { RequestHandler } from 'express';

import type { ReferenceRepository } from './reference.repository.ts';

export class ReferenceController {
  private readonly references: ReferenceRepository;

  constructor(references: ReferenceRepository) {
    this.references = references;
  }

  readonly countries: RequestHandler = async (_req, res) => {
    res.json(await this.references.countries());
  };

  readonly departments: RequestHandler = async (_req, res) => {
    res.json(await this.references.departments());
  };
}
