---
"@shivaedev/client": minor
"@shivaedev/identity": patch
---

### Added

- `@shivaedev/client`: `startGuest()` from `@shivaedev/client/ui/startGuest.ts` makes a visitor a guest, and what runs after it is sent as that guest. A React screen runs `auth.actions.startGuest`. Delete your own Better Auth client with `anonymousClient()`, and the reload or new connection after it.

### Changed

- `@shivaedev/identity`: `startGuest` from `@shivaedev/identity/client/startGuest.ts` takes any Better Auth client, also one without `anonymousClient()`.

### Fixed

- `@shivaedev/identity`: A member who presses "Try it" stays signed in as themselves. They became a new guest.
- `@shivaedev/client`: A page with `prerendered: true` stays open, with what somebody typed, when they sign in or become a guest on it. It was made anew.
