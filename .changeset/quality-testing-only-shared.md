---
"@shivaedev/quality": minor
---

### Breaking

- The modules of `@shivaedev/quality/testing` that only Quality's own tests used are gone: `adapters/hookPath.ts`, `adapters/hookRepository.ts`, `adapters/linkWorkspace.ts`, `adapters/qualityTree.ts`, `adapters/writePackageExports.ts`, `packageExports.ts` and `storySpecFiles.ts`. Seed files with `seedTree` or `defaultTree` from `adapters/tree.ts`, or with the traits of `makeRuleStory`.
- `findingsIn` is gone from `@shivaedev/quality/testing/scanned.ts`. Check a rule with `check` of `makeRuleStory`, or with `check` of `ruleChecks` in a kit of your own.
- `branchOff` is gone from `@shivaedev/quality/testing/adapters/git.ts`. Call `git` and `commitAll` from the same module.
- `CLI_EXIT` is gone from `@shivaedev/quality/testing/adapters/cli.ts`. The command exits with 0 when it passes, 1 when it rejects and 2 when it cannot run.
- `ownsParameters.ts` in `@shivaedev/quality/rules/effect` and the type `RuntimeDeclarationProblem` in `@shivaedev/quality/imports/runtime.ts` are gone. Nothing replaces them.
