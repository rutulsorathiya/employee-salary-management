import { ZodError } from 'zod';
import type { ErrorRequestHandler } from 'express';

import { Failure, type FailureCode } from '../errors.ts';

const statusByCode: Record<FailureCode, number> = {
  ACCESS_DENIED: 403,
  EMPLOYEE_NOT_FOUND: 404,
  INVALID_CREDENTIALS: 401,
  INVALID_CSRF: 403,
  INVALID_ORIGIN: 403,
  PROFILE_VERSION_CONFLICT: 409,
  SALARY_UNCHANGED: 400,
  SALARY_VERSION_CONFLICT: 409,
  SESSION_REQUIRED: 401,
};

const duplicateFields: Record<string, { field: string; message: string }> = {
  employees_email_key: { field: 'email', message: 'This work email is already in use.' },
  employees_employee_code_key: { field: 'employeeCode', message: 'This employee ID is already in use.' },
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof Failure) {
    res
      .status(statusByCode[err.code])
      .json({ code: err.code, message: err.message, field: err.code === 'SALARY_UNCHANGED' ? 'salary' : undefined });
    return;
  }

  if (err.code === '23505') {
    const duplicate = duplicateFields[err.constraint] ?? { message: 'Employee code or email already exists.' };

    res.status(409).json({ code: 'DUPLICATE_EMPLOYEE', ...duplicate });
    return;
  }

  if (err instanceof ZodError || err.code === '23503' || err.status === 400 || err.status === 413) {
    res.status(400).json({ code: 'INVALID_INPUT', message: 'Check the submitted fields.' });
    return;
  }

  console.error('Unexpected request failure', {
    requestId: res.getHeader('X-Request-Id'),
    name: err.name,
    code: err.code,
  });

  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Unable to complete the request.' });
};
