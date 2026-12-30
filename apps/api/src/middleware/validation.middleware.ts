import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';

export type ValidatedHandler<S extends z.ZodType> = RequestHandler<
  Request['params'],
  unknown,
  unknown,
  Request['query'],
  { input: z.output<S> }
>;

export function validate<S extends z.ZodType>(schema: S): ValidatedHandler<S> {
  return (req, res, next) => {
    res.locals.input = schema.parse({ params: req.params, query: req.query, body: req.body });

    next();
  };
}
