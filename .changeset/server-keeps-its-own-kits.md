---
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/server`: The type `AppLocalHostOptions` is gone. Pass the options to `appHost` with `policy: "loopback"`, which checks them.
- `@shivaedev/test-kits`: The kit for a host in a process of its own is gone: `hostProcess`, `processChild`, `processReadouts` and `HostProcessError`. A story that needs one starts it with `startCommand` from `@shivaedev/command/runCommand.ts`. `hostTime` stays.
- `@shivaedev/test-sql`: `disconnectProxy` is gone. To take the database away from a running app, put a small TCP proxy of your own between the two in the story kit.
