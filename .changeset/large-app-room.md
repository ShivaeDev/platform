---
"@shivaedev/admin": patch
"@shivaedev/contract": patch
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/admin`: Read the calls of an admin page without comparing it with all of Effect's `RpcGroup`, so that the type check of a large app has room.
- `@shivaedev/contract`: Read the calls of a contract without comparing it with all of Effect's `RpcGroup`, so that the type check of a large app has room.
- `@shivaedev/server`: Give the type check of a large app room with any number of checkers. An app with about 200 operations could fail with TS2589 at its `satisfies AppDescription` when eight or more shared the work.
