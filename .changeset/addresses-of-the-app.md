---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `appViteConfig` takes no list of addresses. `pnpm dev` sends `/rpc`, `/mcp` and everything under `/api/`, `/_platform` and `/.well-known` to your server. Delete the list: `appViteConfig([tailwindcss(), react()])`. Give a route of your own that Vite has to forward an address under `/api/`. `/health` answers on your server's own port. The app's route `/auth/confirm` can go: name `/api/auth/verify-email` in the `paths` of `authEmailQueue` instead, and Better Auth opens the home page afterwards, or the `callbackURL` of the request.
