---
"@shivaedev/create-app": minor
---

### Breaking

- A new app no longer starts with `select.tsx`, `switch.tsx`, `tabs.tsx` and `textarea.tsx` in `src/client/ui`, which nothing in it used. `create-app update` deletes each one your app has not changed. If a screen imports one, bring it back with `git checkout HEAD -- src/client/ui/<name>.tsx` before you commit the update, and keep its entry under `quality.toolOwned` in `package.json`. To add one later, run `pnpm dlx shadcn@latest add <name>` and add that entry.
