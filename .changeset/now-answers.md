---
"@shivaedev/react": minor
---

### Breaking

- `useNow` takes a question about the time in place of an interval and answers it: `useNow((now) => logicalDay(new Date(now), timeZone))`. It asks every minute and renders only when the answer has changed, so a page that needs the day renders at midnight and no longer every minute. Move what you compute from `now` into the function. An answer that is an array or an object counts as changed when its content differs. A running clock passes `"1 second"` as the second argument: `useNow((now) => Math.floor((now - startedAt) / 1000), "1 second")`.
