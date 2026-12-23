---
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: An app that names its sign-in in its description, `auth: AppAuth`, has its expired sessions removed every day at midnight UTC in the process that runs its jobs. The Jobs page that the host serves lists it as "Sweep expired auth sessions" with its **Run now** button. Delete your own schedule named `sweep-expired-auth-sessions` when you add the line, because the framework uses that name.
