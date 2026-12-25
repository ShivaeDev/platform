---
"@shivaedev/heavy-lock": minor
---

### Breaking

- `withHeavyLock` needs `command`, the text that waiting commands show. Without it they showed the arguments of the running process, whatever stood in them. Write `withHeavyLock(effect, { command: "pnpm build" })`.
