import type { z } from 'zod'

import type { login, Session } from '../../../../shared/contracts'

export type Credentials = z.infer<typeof login>
export type CurrentUser = Pick<Session, 'id' | 'name' | 'email' | 'role'>
// A session restored from its HttpOnly cookie has no JavaScript access token.
export type BrowserSession = Session & { accessToken?: string }
