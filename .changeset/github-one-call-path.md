---
"@shivaedev/github": minor
---

### Breaking

- `read`, `write` and `graphql` from `@shivaedev/github/read.ts`, `write.ts` and `graphql.ts` are removed; the `GitHub` service's methods are the one way to call GitHub. Replace `read(path, Schema, limit)` with `github.read(path, limit).pipe(Effect.flatMap((response) => response.decode(Schema)))`, and do the same for `github.write(method, path, body, limit)` and `github.graphql(query, variables, options)`. Decode a 204 write with `Schema.Void`.
- `withInstallation` from `@shivaedev/github/withInstallation.ts` is removed. Select the client with `(yield* GitHubApp).installation(id, { scope })` and provide it as `GitHub` with `Effect.provideService(effect, GitHub, client)`.
- `listPages`, `listBounded`, `decodedPages` and `decodePages` (`decodePages.ts`) no longer take a number as their last argument. Pass `{ responseByteLimit }` instead.
- `renderRows`, `renderSections` (`markdownRows.ts`) and their `MarkdownBudgetTooSmall` error are removed. Join rendered rows yourself and bound the body where it is posted.
- `parseRepositoryAddress` (`repositoryAddress.ts`) and its `GitHubAddressInvalid` error are removed, with no replacement.
- `plainText` and `details` are removed from `markdown.ts`. `tableCell(text)` escapes text the same way, after flattening line endings and protecting pipes.
