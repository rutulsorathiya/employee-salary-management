const messages = {
  ACCESS_DENIED: 'HR access required.',
  EMPLOYEE_NOT_FOUND: 'Employee not found.',
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  INVALID_CSRF: 'Refresh before submitting.',
  INVALID_ORIGIN: 'Request origin rejected.',
  PROFILE_VERSION_CONFLICT: 'This employee changed. Refresh before saving.',
  SALARY_UNCHANGED: 'Enter a different salary.',
  SALARY_VERSION_CONFLICT: 'Another user saved changes. Refresh and review the new salary.',
  SESSION_REQUIRED: 'Please sign in.',
};

export type FailureCode = keyof typeof messages;

export class Failure extends Error {
  readonly code: FailureCode;

  constructor(code: FailureCode) {
    super(messages[code]);
    this.code = code;
  }
}
