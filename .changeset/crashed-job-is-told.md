---
"@shivaedev/create-app": patch
"@shivaedev/skills": patch
"@shivaedev/test-kits": minor
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-kits`: `runUntilIdle()` and `timePasses()` tell the story about every job whose last attempt failed, so a story about an email that never arrived shows the error that stopped it.
- `@shivaedev/test-story`: `StoryTell` from `@shivaedev/test-story/server/StoryTell.ts` lets a helper that has no `story.tell` tell a line in the running story.

### Breaking

- `@shivaedev/test-kits`: `runUntilIdle()` also returns jobs that failed and wait for their retry, and each returned job has a `state` of `"failed"` or `"retry"`. A story that expects no failure and now gets one had a job that crashed unseen: fix the job. A story that wants only final failures keeps those with `state === "failed"`.

### Changed

- `@shivaedev/create-app`: In a new app, a story whose worker runs a job that crashes fails with the job's error. `startWorker()` sends its emails to a story's `inbox()` instead of logging them. The app's story kit can run the worker with `workerFinishesJobs()` and read a person's emails with `emailsTo(name)`.
- `@shivaedev/skills`: The story-testing skill says which helper to use for an email, a job and a refusal.
