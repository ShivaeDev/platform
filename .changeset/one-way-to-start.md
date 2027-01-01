---
"@shivaedev/server": minor
---

### Breaking

- `appHost` is gone, and so is an app without accounts. Start with `webHost` and return the `sessions` of `betterAuthMount` from `web`. The option `policy: "loopback"` has no successor.
- An app's description always has `auth` and `jobs`. Where one is missing, add `auth: AppAuth`, what you give to `betterAuthMount`, and `jobs: { runIn: "web" }`. The next deployment creates the tables of the jobs, and from then on the app removes expired sessions, old guests and deleted rows by itself.
- `@effect/platform-node`, `@effect/sql-pg`, `@shivaedev/jobs` and `better-auth` are required peers. An app made with `create-app` has them.
