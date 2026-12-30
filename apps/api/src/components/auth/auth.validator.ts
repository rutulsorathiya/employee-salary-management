import { z } from 'zod';

import { login } from '../../../../../shared/contracts.ts';

export const authValidator = {
  signIn: z.object({ body: login }),
};
