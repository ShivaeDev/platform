---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `appViteConfig` takes no list of addresses. `pnpm dev` sends `/rpc`, `/mcp` and everything under `/api/`, `/_platform` and `/.well-known` to your server. Delete the list: `appViteConfig([tailwindcss(), react()])`. Options such as `{ webPort: 5273 }` are now the second argument. Give a route of your own that Vite has to forward an address under `/api/`. `/health` answers on your server's own port.
