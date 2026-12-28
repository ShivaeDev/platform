---
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
"@shivaedev/quality": patch
---

### Added

- `@shivaedev/identity`: Let people make personal tokens for programs that cannot sign in, with the registration `personalTokens({ prefix })`.
- `@shivaedev/mcp`: Take a personal token as the bearer at `/mcp`, beside OAuth, in an app that registers `personalTokens`.
- `@shivaedev/mcp`: Show `PersonalTokensPanel`, where a person makes, copies and removes their tokens.

### Breaking

- `@shivaedev/mcp`: Rename `CopiedAddress` to `CopiedText`; import `@shivaedev/mcp/client/CopiedText.ts` and pass `text` instead of `address`.

### Fixed

- `@shivaedev/quality`: Let `manifests/application` read a `pnpm-lock.yaml` with a key longer than 1024 characters, as a package with many peers gets.
