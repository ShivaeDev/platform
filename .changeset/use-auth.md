---
"@shivaedev/admin": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `useAuth()` from `@shivaedev/react/client/useAuth.ts` gives a component what your app hands to `SessionApp` as `auth`, such as `signIn` and `signOut`, signed in or not. Its type is the `auth` of your `Register` declaration. Outside the app it throws and says what to do.

### Changed

- `@shivaedev/admin`: the sessions page signs out through `useAuth()`.

### Breaking

- `@shivaedev/react`: `auth` is gone from the route context. A component asks for it instead of taking it as a prop:

  ```tsx
  // before
  component: () => <ForgotPassword auth={root.useRouteContext().auth} />
  // after
  component: ForgotPassword
  // in ForgotPassword
  const request = useCreate(useAuth().requestPasswordReset, { initialValues: { email: "" } });
  ```
- `@shivaedev/react`: `sessionRouter` takes no `auth` any more. A screen that calls `useAuth()` needs `SessionApp` around it.
