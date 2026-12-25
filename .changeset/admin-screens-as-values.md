---
"@shivaedev/admin": minor
---

### Breaking

- `adminScreen` takes the screen's components directly instead of a function that returns them. Before: `adminScreen(page, () => ({ component: View }))`. After: `adminScreen(page, { component: View })`. A view gets its client with `useClient(page.contract)`.
- `client/SessionsView.tsx` replaces `client/SessionsView.ts` and `client/SignedInSessions.tsx`. It takes no props, reads the sessions itself and signs out a person who ends their own session.
