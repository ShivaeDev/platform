---
"@shivaedev/deploy": patch
---

### Changed

- `@shivaedev/deploy`: `webService` and `workerService` start the app with `node src/server/main.ts` and no longer through `pnpm start` and `pnpm worker`, so each process needs about 50 MB less. An app whose scripts hold more than that writes its own `startCommand`. One that sets `start: "pnpm start"` itself deletes that line.
