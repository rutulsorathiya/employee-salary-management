# Local performance check

Run `npm run benchmark` with the generated test database available. The script starts a loopback server, seeds an isolated test schema with 10,000 employees and authenticates once. It runs five warmups then 50 sequential requests per endpoint at concurrency one. The nearest-rank percentiles include HTTP, session lookup, PostgreSQL work and response parsing. They exclude login and setup.

Windows, Node 26.15.1, embedded PostgreSQL 18, milliseconds in one local run

| Path under /api | p50 | p95 |
| --- | ---: | ---: |
| employees | 21.0 | 28.4 |
| employees?search=EMP-00001 | 26.5 | 49.4 |
| analytics/summary | 51.6 | 73.7 |
| analytics/departments | 48.2 | 68.6 |

The reads met the proposed 500 ms target under these conditions. These measurements do not establish capacity under concurrent load. Measure again before adding a full-text index or caching aggregates.
