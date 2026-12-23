---
"@shivaedev/build": patch
---

### Fixed

- `pnpm dev` restarts the server on the new generated client also when the machine is so busy that the generator starts late. Before, the server kept the old client until the next save.
