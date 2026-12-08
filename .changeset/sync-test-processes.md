---
"@shivaedev/quality": minor
"@shivaedev/test-story": minor
---

### Breaking

- `@shivaedev/test-story`: `isolatedGit(cwd, args, handed?)` moved from `server/adapters/isolatedGit.ts` to `server/isolatedGit.ts` and is now an Effect that runs git through `@shivaedev/command`. It succeeds with `{ exitCode, stderr, stdout }` whatever the exit code and requires `ChildProcessSpawner`. Import it from `@shivaedev/test-story/server/isolatedGit.ts`, `yield*` it in the kit, read `exitCode` where you read `status`, and give the kit `NodeServices.layer` from `@effect/platform-node` as its `layer`. `GitRun` is gone; use `CommandResult` from `@shivaedev/command/runCommand.ts`. `isolatedGitCommand` and `isolatedGitEnvironment` move to the same module unchanged.
- `@shivaedev/quality`: the git, fixture and executable helpers under `testing/adapters/` are now Effects that run their child through `@shivaedev/command` and require `ChildProcessSpawner`: `git`, `commitAll`, `mergeBranch` and `branchOff` from `git.ts`, `formatTree` and `qualityTree` from `qualityTree.ts`, `hookRepository`, `withQualityAt`, `withBareWorktree`, `withWorktree` and `commits` from `hookRepository.ts`, and `quality` from `cli.ts`. `yield*` them in the kit and give the kit a layer with `ChildProcessSpawner`, such as `NodeServices.layer`. A git command that exits non-zero fails with `CommandFailed` instead of throwing. `mergeBranch` answers `conflicted` only when git stopped the merge on conflicts; a merge git refuses to start, such as one of an unknown branch, fails with `CommandFailed` instead of reading as a conflict.
