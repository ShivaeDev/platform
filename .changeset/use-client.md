---
"@shivaedev/admin": minor
"@shivaedev/contract": minor
"@shivaedev/create-app": patch
"@shivaedev/identity": minor
"@shivaedev/react": minor
---

### Added

- `@shivaedev/react`: `useClient(Notes)` from `@shivaedev/react/client/useClient.ts` gives a component the typed client of a contract, so no component is handed one. Outside the app's frame it throws and says where to render it.
- `@shivaedev/react`: `<ActingFor subject={accountId}>` from the same module makes everything below it read and write for that account, in every contract with a `delegatedSubject`. It starts everything below afresh when the account changes, so a half-typed form is never saved for the next person.

### Changed

- `@shivaedev/create-app`: a new resource's screen gets its client with `useClient`.

### Breaking

- `@shivaedev/react`: name your module list in `Register`, so that `useClient` refuses a contract no module names. Then drop the `client` props:

  ```tsx
  declare module "@shivaedev/react/client/module.ts" {
  	interface Register {
  		readonly modules: typeof modules; // the list that clientApp gets
  	}
  }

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
