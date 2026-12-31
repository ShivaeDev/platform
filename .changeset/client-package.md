---
"@shivaedev/client": minor
"@shivaedev/react": minor
"@shivaedev/admin": patch
"@shivaedev/mcp": patch
"@shivaedev/native": patch
"@shivaedev/test-kits": patch
---

### Added

- `@shivaedev/client`: The session, the host's address, the colour theme, tracing and the words for a failed call, without React. An app on Effect UI will stand on the same package.

### Breaking

- `@shivaedev/react`: What needs no React moved to `@shivaedev/client`. Add the package and change the imports: `react/client/<file>.ts` becomes `client/<file>.ts` for `AccountCommands`, `adapters/browserTracing`, `adapters/makeAuth`, `authAction`, `authSession`, `boundOperation`, `deviceStorage`, `hostOrigin`, `pageHidden`, `showTheme` and `unexpectedFailure`, and `react/<file>.ts` becomes `client/<file>.ts` for `AtomServices`, `can`, `returnPath` and `signInSearch`. The `client` that `makeAuth` returns has no `useSession` any more; read `session.atom`.

### Changed

- `@shivaedev/admin`: `@shivaedev/client` is a peer beside `@shivaedev/react`.
- `@shivaedev/mcp`: `@shivaedev/client` is a peer beside `@shivaedev/react`.
- `@shivaedev/native`: `@shivaedev/client` is a peer beside `@shivaedev/react`.
- `@shivaedev/test-kits`: `@shivaedev/client` is a peer beside `@shivaedev/react`.
