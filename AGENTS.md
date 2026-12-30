# Project instructions

You are working on the Incubyte Software Craftsperson II assessment:
ACME Employee Salary Management System.

Read README.md and relevant docs/ before making changes.
The project uses React, TypeScript, Node.js (`node:http`) and PostgreSQL as
proposed defaults. Follow decisions recorded in the repository.

## Workflow
- Do not implement the whole application in one pass.
- Work on one requested phase or feature at a time.
- Before implementation, summarize the relevant business rules, files to
  change, test cases, and any important assumption or trade-off.
- If an ambiguity is material, flag it; do not silently invent requirements.
- Write meaningful failing tests before implementing core behavior.
- Implement the smallest correct solution, run tests and refactor.
- Use strict TypeScript, readable names, cohesive modules and practical SOLID
  principles. Avoid speculative abstractions and unrelated changes.
- Run relevant tests, lint, type checks and builds. Report actual results,
  including any failures, skipped checks or environment blockers.
- Review changes for correctness, security, concurrency, monetary precision
  and maintainability before calling the feature complete.
- Use short Conventional Commit subjects, for example `docs: define MVP scope`.
- Do not fabricate commits,
  test output, benchmarks, prompts or completed work.
- Update docs/ai-usage.md with actual AI contributions and human decisions.
- Stop at the end of the requested phase and summarize changes, tests,
  known limitations and next steps; do not automatically implement later phases.

## Non-negotiable domain rules
- Salary is gross annual base salary in an explicit ISO currency.
- Store money in integer minor units; use safe exact arithmetic and JSON strings.
- Never aggregate or rank raw salaries across different currencies.
- Salary updates and history records are transactional and version-checked.
- Employee profile edits cannot bypass salary revision history.
- Keep historical records; prefer deactivation to hard deletion.
- Protect all salary data on the server; demo data must be synthetic.
- Use server-side pagination; do not fetch all 10,000 employees into the UI.
- Core tests must be fast, deterministic and understandable.
- Keep optional features out until P0 functionality is complete.

## Documentation
The one-page requirements document must precede implementation.
Maintain architecture, trade-offs, actual AI usage, tests and measured
performance notes. Clearly distinguish proposed targets from verified results.
