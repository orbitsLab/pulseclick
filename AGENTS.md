<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Optimistic UI Requirement
All user interactions across the application (checkboxes, radio buttons, settings, habit checks, task operations) MUST be optimistic with 0ms visual latency and automatic rollback on error. Refer to [OPTIMISTIC_UI.md](OPTIMISTIC_UI.md) for architectural patterns and never write blocking asynchronous handlers that delay UI updates on network responses.
