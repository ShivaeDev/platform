---
"@shivaedev/react": minor
---

### Added

- `prerenderPages(modules, { ...routing, auth })` from `@shivaedev/react/client/prerender.ts` renders every marketing page to static HTML at build time, using the same function that builds `SessionApp`'s signed-out router, and returns each page's `path`, `head` and `body`. It refuses a marketing page and names the route when the page has a path parameter, a loader, a `beforeLoad`, a parent that requires a signed-in viewer or a permission, a request to the server, or a render that throws.
- `SessionApp` takes `checking`, the screen it shows while the auth owner's first session check has not answered. A marketing location renders its page at once instead, loading its routes before it renders so the browser hydrates the prerendered markup without a mismatch and keeps it once the check answers signed out.
- `SessionBoundary` takes `pending`: while it is true the boundary renders `signedOut` and wipes no stored results.
- `react-dom` is an optional peer, needed only by `prerenderPages`.

### Breaking

- `SessionApp`'s `session` no longer treats `undefined` as signed out: `undefined` now means the auth owner has not answered yet, and only `null` means signed out. An app that gated `SessionApp` behind its own "checking your session" screen passes the session through instead and moves the screen into `checking`:

  ```tsx
  const session = useQuery(auth.session.atom);
  <SessionApp {...routing} checking={<p role="status">Checking your session…</p>} session={Option.getOrUndefined(session.data)} />;
  ```

  `session.data` is empty until the first check answers and holds `null` once it answers signed out. An app that passed `undefined` for a signed-out visitor passes `null`.
