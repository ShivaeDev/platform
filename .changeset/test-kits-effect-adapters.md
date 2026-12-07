---
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/test-kits`: `storedProviderAccounts(auth, userId)` from `identity/adapters/providerAccounts.ts` returns an Effect instead of a Promise. Replace `yield* Effect.promise(() => storedProviderAccounts(auth, userId))` with `yield* storedProviderAccounts(auth, userId)`.
- `@shivaedev/test-kits`: the IPC helpers in `host/adapters/process.ts` and `collectHostReadouts` in `host/adapters/processReadouts.ts` return Effects that fail with `HostProcessError` instead of Promises; `receiveHostMessage` and `sendHostMessage` take the failure's `operation` in place of an `AbortSignal`, and `waitForSignal(signal, announcement)` replaces `waitForHostStart`. `hostProcess`, `hostProcessReadouts` and the helpers in `host/processChild.ts` keep their signatures.
