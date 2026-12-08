---
"@shivaedev/email": minor
---

### Breaking

- `@shivaedev/email`: `defineEmailQueue` requires its third argument, `{ name }`, and no longer falls back to the `transactional-email` queue name. Migrate by passing the queue name: an application that relied on the default passes `{ name: "transactional-email" }` to keep its existing pg-boss queue.
