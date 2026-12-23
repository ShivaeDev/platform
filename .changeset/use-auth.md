---
"@shivaedev/admin": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `useAuth()` from `@shivaedev/react/client/useAuth.ts` gives a component what your app hands to `SessionApp` as `auth`, such as `signIn` and `signOut`, signed in or not. Its type is the `auth` of your `Register` declaration. Outside the app it throws and says what to do.

### Changed

- `@shivaedev/admin`: the sessions page signs out with the `auth` that your app gives to `SessionApp`, no longer with the one in the route context.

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
- `@shivaedev/react`: `useSignOut()` takes nothing. It signs out with the `auth` that your app gives to `SessionApp`:

  ```tsx
  // before
  const signOut = useSignOut(auth.signOut);
  // after
  const signOut = useSignOut();
  ```
