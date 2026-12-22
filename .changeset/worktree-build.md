---
"@shivaedev/build": minor
---

### Breaking

- `appViteConfig` no longer reads `paths` from a tsconfig. An application that declares them moves each one to `imports` in its `package.json`, as `#` imports, which Vite, Node and TypeScript all follow.

### Fixed

- `vite build` works in a git worktree inside a checkout that has no packages installed. Vite used to find the checkout's `tsconfig.json` above the worktree and stopped at the package it extends.
