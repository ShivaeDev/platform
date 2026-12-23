---
"@shivaedev/admin": minor
"@shivaedev/contract": minor
"@shivaedev/create-app": patch
"@shivaedev/identity": minor
"@shivaedev/quality": patch
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `useClient(Notes)` from `@shivaedev/react/client/useClient.ts` gives a component the typed client of a contract, so no component is handed one. Outside the app's frame, or for a contract that no client module names, it throws and says what to do.
- `@shivaedev/react`: `<ActingFor subject={accountId}>` from `@shivaedev/react/client/ActingFor.ts` makes everything below it read and write for that account, in every contract with a `delegatedSubject`. It starts everything below afresh when the account changes, so a half-typed form is never saved for the next person.

### Changed

- `@shivaedev/create-app`: a new resource's screen gets its client with `useClient`.

### Fixed

- `@shivaedev/quality`: `files/named-after-export` accepts a hook's file that repeats its folder, such as `client/useClient.ts`.

### Breaking

- `@shivaedev/react`: a component asks for its client instead of taking it as a prop:

  ```tsx
  // before
  function NoteList({ client }: { readonly client: ContractClient<typeof Notes> }) {
  	const notes = useQuery(client.list.query());

  // after
  function NoteList() {
  	const notes = useQuery(useClient(Notes).list.query());
  ```

  `clientModule` still hands its clients to loaders and `warm`. Replace `forSubject(client, id)` in a component with `<ActingFor subject={id}>` around it. The object that a `ConnectionProvider` gets needs `clientFor`, which every client from `makeClient` and `clientApp` has.
- `@shivaedev/admin`: `UsersView` and `JobsView` take no `api` and get their client themselves. Render them inside the app without props; `UsersViewProps`, `JobsViewProps` and `JobsViewClient` are gone, and `AdminJob` comes from `@shivaedev/admin/client/AdminJob.ts`.
- `@shivaedev/contract`: a `SubjectDeclaration` that you write by hand says with `delegated` whether its caller may name another account. `selfSubject` and `delegatedSubject` from `@shivaedev/identity` say it already.
