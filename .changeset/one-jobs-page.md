---
"@shivaedev/admin": minor
---

### Breaking

- `@shivaedev/admin`: `JobsPage` and its module `Jobs` retry a failed job and run a schedule now, and `JobsPageWithRetry` and `JobsWithRetry` are gone.
  - If your app uses `JobsPageWithRetry`, import `JobsPage` from `@shivaedev/admin/jobs/Page.ts` and `Jobs` from `@shivaedev/admin/Jobs.ts`.
  - Remove `retry` and `runScheduleNow` from `JobsView`. The view takes both from `api`.
  - If your app used `JobsPage`, nobody loses a button and nobody gets one until a role grants `RetryJobs`. To show **Retry job** and **Run now** to a role's people, add it to the role: `role("admin", [ReadJobs, RetryJobs])`, with `RetryJobs` from `@shivaedev/admin/permissions.ts`.
  - Render `JobsView` inside `SessionApp` or a `PermissionBoundary`, from which it reads what the viewer may do.
