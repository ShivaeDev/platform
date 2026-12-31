---
"@shivaedev/create-app": patch
"@shivaedev/deploy": patch
---

### Fixed

- `@shivaedev/create-app`: a new app's Railway description names the database's disk `postgres-volume`, as Railway does. With the old name, the first apply left a second, empty disk.
- `@shivaedev/deploy`: the README uses the disk's name on Railway, and [Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) says how to write its region and size into the description, so that the next plan does not want to clear them.
