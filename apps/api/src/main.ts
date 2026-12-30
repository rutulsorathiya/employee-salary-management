import { createApp } from './app.ts';
import { database } from './db-connections/postgres.connection.ts';

const db = database();

const port = Number(process.env.PORT || 3100);
const origin = process.env.APP_ORIGIN || 'http://localhost:5173';
const host = process.env.HOST || '127.0.0.1';

if (host !== '127.0.0.1' && !origin.startsWith('https://')) throw Error('Set HTTPS APP_ORIGIN for external access');

export const server = createApp(db, origin, process.env.JWT_SECRET).listen(port, host, () =>
  console.log('API listening on port ' + port + '. Allowed React origin: ' + origin),
);

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close(() => void db.end()));
