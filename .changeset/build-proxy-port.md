---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `appViteConfig` no longer takes an `apiPort` option. The dev server's proxy reaches the application host at the port in `PORT`, then 3000, the same setting the host listens on. An app that passed `apiPort` sets `PORT` in the environment that starts `pnpm dev` instead, such as `.env.local`, and drops the option.
