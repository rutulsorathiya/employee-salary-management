# Local performance check

From the repository root, leave `npm start` running to keep the bundled database available. In another terminal run `npm run benchmark`. The [benchmark script](../scripts/benchmark.ts) uses the isolated [test fixture](../tests/fixture.ts). The script starts a loopback server, seeds an isolated test schema with 10,000 employees and authenticates once. It runs five warmups then 50 sequential requests per endpoint at concurrency one. The nearest-rank percentiles include HTTP, session lookup, PostgreSQL work and response parsing. They exclude login and setup.

Local run on 31 December 2026, Windows, Node 26.15.1 and embedded PostgreSQL 18. The default active filter includes 9,900 employees. Times are in milliseconds.

| Path under /api | p50 | p95 |
| --- | ---: | ---: |
| employees | 11.0 | 15.2 |
| employees?search=EMP-00001 | 31.7 | 51.2 |
| analytics/summary | 52.5 | 78.0 |
| analytics/departments | 26.7 | 58.8 |

All four p95 times were below 80 ms in this run. These measurements do not establish capacity under concurrent load. Measure again before adding a full-text index or caching aggregates.
