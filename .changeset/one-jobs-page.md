---
"@shivaedev/admin": minor
---

### Breaking

- `@shivaedev/admin`: `JobsPage` and its module `Jobs` retry a failed job and run a schedule now, and `JobsPageWithRetry` and `JobsWithRetry` are gone.
  - If your app uses `JobsPageWithRetry`, import `JobsPage` from `@shivaedev/admin/jobs/Page.ts` and `Jobs` from `@shivaedev/admin/Jobs.ts`.
  - Remove `retry` and `runScheduleNow` from `JobsView`. The view takes both from `api`.
  - Add `RetryJobs` from `@shivaedev/admin/permissions.ts` to each role whose people may retry jobs and run schedules. Without it a person sees the jobs but no buttons.
  - Render `JobsView` inside `SessionApp` or a `PermissionBoundary`, from which it reads what the viewer may do.
