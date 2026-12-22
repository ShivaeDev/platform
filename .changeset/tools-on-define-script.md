---
"@shivaedev/browser-check": patch
"@shivaedev/build": minor
"@shivaedev/create-app": patch
"@shivaedev/native": patch
"@shivaedev/pr-watch": minor
"@shivaedev/releases": patch
"@shivaedev/skills": patch
---

### Changed

- `@shivaedev/browser-check`: A failure of `browser-check` ends with the message of each cause.
- `@shivaedev/build`: A failure of `shivaedev-build` begins with `shivaedev-build: ` and ends with the message of each cause.
- `@shivaedev/create-app`: A failure of `create-app` with a cause prints the message of each cause in place of a stack trace.
- `@shivaedev/native`: A failure of `shivaedev-native` begins with `shivaedev-native: ` and ends with the message of each cause.
- `@shivaedev/pr-watch`: A failure of `pr-watch` begins with `pr-watch: `.
- `@shivaedev/releases`: A failure of `releases` begins with `releases: ` and ends with the message of each cause.
- `@shivaedev/skills`: A failure of `shivaedev-skills` ends with the message of each cause.

### Breaking

- `@shivaedev/build`: `command.ts` is now `generateCommand.ts` and no longer exports `buildCommand`. Import `generateCommand`, its only subcommand.
- `@shivaedev/pr-watch`: `program.ts` exports `watchArguments` and `runWatch` in place of `watchCommand`, and `waitCommand.ts` exports `waitArguments` and `runWait` in place of `waitCommand`. Build the command with `Command.make(name, watchArguments, (input) => runWatch(input, emit, diagnostic))`.
