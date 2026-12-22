---
"@shivaedev/agent-claude-code": minor
"@shivaedev/build": minor
"@shivaedev/identity": minor
"@shivaedev/mcp": minor
"@shivaedev/native": minor
"@shivaedev/quality": minor
"@shivaedev/server": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/agent-claude-code`: The `@anthropic-ai/claude-agent-sdk` peer moves from 0.3.335 to 0.3.347. Install `@anthropic-ai/claude-agent-sdk@0.3.347`. The SDK now ends a run as failed when auto mode could not check one of its actions; set `CLAUDE_CODE_DISABLE_UNCHECKED_ACTIONS_ERROR=1` to keep the old outcome.
- `@shivaedev/build`: The `vite` peer moves from 8.4.1 to 8.4.3. Install `vite@8.4.3`.
- `@shivaedev/identity`: The `better-auth` and `@better-auth/oauth-provider` peers move from 1.7.29 to 1.7.30. Install both at 1.7.30.
- `@shivaedev/mcp`: The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.
- `@shivaedev/native`: The `@capgo/capacitor-updater` peer moves from 8.54.0 to 8.54.3. Install `@capgo/capacitor-updater@8.54.3`. Its native half reaches phones with your next store build.
- `@shivaedev/server`: The `better-auth` peer moves from 1.7.29 to 1.7.30. Install `better-auth@1.7.30`.
- `@shivaedev/test-kits`: The `better-auth` peer moves from 1.7.29 to 1.7.30 and the `@capgo/capacitor-updater` peer from 8.54.0 to 8.54.3. Install `better-auth@1.7.30` and `@capgo/capacitor-updater@8.54.3`.

### Added

- `@shivaedev/quality`: The Biome preset turns on Biome 2.6.10's and 2.6.11's new nursery rules that fit an Effect codebase: `noAmd`, `noBreakInNestedLoop`, `noCollectionBracketAccess`, `noDuplicateExports`, `noDuplicateIfBranches`, `noMutableExports`, `noNegatedComparison`, `noTailwindLegacyImportant`, `noUnknownAtRuleDescriptor`, `noUnsafeMemberAccess`, `useConsistentBooleanProps`, `useConsistentDefaultExportStyle`, `useConsistentExistenceIndexCheck`, `useConsistentGenericConstructors`, `useElseIf`, `useNegativeIndex`, `usePackageJsonValidOs`, `usePromiseParamNames`, `useRegexIgnoreCase`, `useSetHas` and `useSetMethods`. Run `pnpm format` to apply the fixes Biome offers, then fix the rest by hand. `noUnsafeMemberAccess` reports most often: give the result of `JSON.parse` a type before reading from it, or decode it with a Schema. `useConsistentBooleanProps` asks for the shorthand, `<Field disabled />`.

### Changed

- `@shivaedev/quality`: Quality runs Biome 2.6.11. Its formatter puts a union type on one line when it fits, and `useRegexpExec` now also reports `text.match(new RegExp(...))`. Run `pnpm format`.
- `@shivaedev/quality`: A fast `quality lint` now also checks the order and conflicts of Tailwind classes. Biome no longer needs its slow project scan for these rules.
