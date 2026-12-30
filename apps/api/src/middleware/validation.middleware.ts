import type { Request, RequestHandler, Response } from 'express';
import type { z } from 'zod';

// Parse before dispatch. Express 5 forwards validation failures to the error handler.
export function validated<T>(
  schema: z.ZodType<T>,
  handle: (input: T, res: Response, req: Pick<Request, 'cookies'>) => Promise<void>,
): RequestHandler {
  return async (req, res) => {
    const input = schema.parse({ params: req.params, query: req.query, body: req.body });

    await handle(input, res, req);
  };
}
