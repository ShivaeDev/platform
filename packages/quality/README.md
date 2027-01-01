# @shivaedev/quality

One command checks a whole repository: formatting, lint, Effect code, imports, tests, names, documents and dead code. You adopt the policy as it is, so nobody chooses rules, and every finding says what to change.

```sh
quality lint
```

```text
error effect/failure-honesty (1)
  Keep failures typed and observable: no forked forever/orDie loops, retry({ while }) without times or a pacing Schedule, blanket catch-to-success, or FileSystem option/orElseSucceed. Catch a named reason, use a Schedule that paces retries or model an explicit unavailable state. In test-support/, a blanket catch whose handler derives its value from the caught error is a readout translation and is accepted. No config exceptions or inline suppressions.
  src/server/loadRates.ts:5  Catch turns every failure into success. Catch a named reason with catchTag or catchIf, collect failures with Effect.validate or Effect.partition, or model an unavailable state.
```

There are no warnings and no switches. You repair a finding. Two exits exist: old code that a new rule reports is recorded as debt, and a file that cannot follow a rule is allowed by name, with a reason.

## Repair a finding

1. Read both parts. The text under the rule's name says what the rule wants. The line with the file says what is wrong there and how to repair it.
2. Change the code, then check that rule alone. This also prints everything that the rule accepts:

   ```sh
   quality lint --rule effect/failure-honesty
   ```

3. Let Quality do the mechanical part:

   ```sh
   quality fix
   ```

   It formats, sorts every `package.json` and applies Biome's fixes, also the ones Biome calls unsafe. A fix that can change what the code does is left to you, and the finding stays. Read the diff before you commit. `quality fix src/value.ts` touches only the files and folders you name.

A lint on your machine skips the slow checks, and its last line says so. CI runs all of them, so a lint that passes here can fail there. `quality lint --full` runs everything now.

Do not record a finding in code you just wrote. The baseline is for old code that a new rule reports, when a repository adopts or upgrades Quality.

If a rule reads your code wrongly, do not work around it. Report it to Platform with the file, the lines and what the rule should have seen.

## Connect a repository

An app from create-app has all of this. In another repository, install the package at the root:

```sh
pnpm add --save-dev @shivaedev/quality @effect/platform-node @effect/platform-node-shared effect
```

It needs Node 24 or later. Add `biome.json`:

```json
{
	"extends": ["@shivaedev/quality/biome/preset.json"]
}
```

And `tsconfig.json`, here for a React app:

```json
{
	"extends": "@shivaedev/quality/tsconfig/app.json",
	"include": ["src"]
}
```

`tsconfig/base.json` is the same without React and the browser. A package that publishes its build adds `tsconfig/package.json` for the build:

```json
{
	"extends": ["./tsconfig.json", "@shivaedev/quality/tsconfig/package.json"],
	"compilerOptions": { "outDir": "dist", "rootDir": "src" },
	"include": ["src"]
}
```

Then the scripts in `package.json`:

```json
{
	"scripts": {
		"format": "quality fix",
		"lint": "quality lint",
		"ready": "quality ci",
		"setup": "pnpm install && quality setup",
		"typecheck": "tsc --noEmit"
	}
}
```

`quality ci` runs the `generate` script if there is one, then checks the peer dependencies and runs `lint`, `typecheck` and `build` at the same time, and `test` once all of them pass. The tests are the slowest part, and repairing another step means running them again. No script may need what another one writes. With `--coverage` it also writes `coverage/lcov.info` and `coverage/junit.xml`; keep `coverage/` out of Git.

`quality setup` installs a pre-commit hook and the [merge driver](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/debt-and-hooks.md#merge-two-branches) for old debt. The hook checks only the staged files, with Biome and the comment rules, so a commit takes about a second. It does not replace `quality ci`.

An app on Platform sets up Vitest through [`@shivaedev/build`](https://github.com/ShivaeDev/platform/tree/main/packages/build#readme). Any other repository uses [`testProjects`](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/vitest.md).

## Start with old debt

A repository that adopts Quality, or upgrades it, has findings that nobody can repair in one day. Repair what you can, then record the rest:

```sh
quality baseline write
```

This writes `quality-baseline.jsonl`: how many findings each file may have for each rule. From then on, one more finding fails and one fewer passes. `--rule <id>` records only that rule and leaves the others as they are.

When you repair some of it, lower the count in the same commit. A count that stays too high lets the next finding in:

```sh
quality baseline prune
```

`prune` removes what is repaired, and it takes the entries of moved files along. It never raises a count, so in a review a count that goes up means that somebody wrote it by hand or with `write`. Ask why.

Parallel branches change the same baseline. The [debt guide](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/debt-and-hooks.md) shows the merge driver that keeps them free of conflicts.

## Allow something for good

Some code has to break a rule, such as the one migration that moves accounts from an older sign-in. Name the file and the reason in `quality.config.ts`:

```ts
import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	exceptions: [
		{
			files: ["src/server/migrations/0007_accounts.ts"],
			reason: "This migration moves the accounts of the old sign-in into Better Auth's tables.",
			rules: ["boundaries/auth-sql"],
		},
	],
});
```

If a rule allows this, `quality lint --rule <id>` prints the entry to copy below its findings. The rules for Effect code, suppressions and several others do not. An entry that no longer matches a finding fails the lint, so exceptions do not outlive their reason.

Findings of Biome work the same way, with the id that the report prints, such as `biome/lint/security/noDangerouslySetInnerHtml`. Do not turn a rule off in `biome.json`; Quality reports that. To keep Biome out of a folder, such as a logo you may not alter:

```ts
import { defineConfig } from "@shivaedev/quality/config.ts";

export default defineConfig({
	exceptions: [
		{
			files: ["**", "!public/brand"],
			reason: "The brand's terms forbid any change to these files.",
			rules: ["biome/files/includes"],
		},
	],
});
```

## Tell Quality what it cannot see

Without a config, Quality reads every source file. Some facts it cannot find out alone:

```ts
import { defineConfig } from "@shivaedev/quality/config.ts";

const levels = [{ glob: "content/", reason: "The names are content ids." }];
const browserTests = [{ glob: "e2e/", reason: "Playwright runs against the whole app." }];

export default defineConfig({
	entries: ["src/test-support/deployProcess.ts"],
	nonEffectFolders: ["src/game/engine"],
	rules: {
		"files/ascii": { options: { files: ["src/game/dialogue/**/*.ts"] } },
		"files/folder-names": { options: { content: levels } },
		"files/other-names": { options: { content: levels } },
		"tests/colocated": { options: { suites: browserTests } },
		"tests/follow": { options: { suites: browserTests } },
	},
});
```

- `entries`: files that are started by their path, such as a script that another one spawns or the input of a bundler call. No import reaches them, so they would count as unused.
- `nonEffectFolders`: code that is deliberately not Effect, such as a game engine. The `effect/*` rules are off there, all others stay on.
- `files/ascii`: files that may hold only ASCII characters. No file is checked until you name some. Give a `forbidden` character a `message` to say what to write instead.
- `content`: files whose names follow their own format, in snake_case.
- `suites`: tests that cover the whole app and so sit beside no file.

A file that a registry such as shadcn owns stands in `package.json`. Quality leaves it alone until you change it and remove the entry:

```json
{
	"quality": {
		"toolOwned": [
			{
				"glob": "src/client/ui/button.tsx",
				"reason": "shadcn owns this stock component."
			}
		]
	}
}
```

Files that Git ignores are never reported. If `package.json` has a `generate` script, every lint runs it first, so a fresh checkout works. Give a script that asks questions or changes a database another name.

## Say where code runs

Folders say it. `src/client/` runs in the browser, `src/server/` on the server, and everything else in `src/` may run in both. Client code cannot import server code, and shared code can import neither. A file that calls `defineModule` is server code wherever it is.

A package that runs in one place only says so in `package.json` instead:

```json
{
	"quality": {
		"runtime": "server"
	}
}
```

A package with a `bin` is server code without saying it. A package with neither folders nor this field has no such rule.

## Declare a boundary

When your architecture forbids more than that, write a fence. It stands in `quality.fences.config.ts` beside the `package.json` it protects:

```ts
import { fence } from "@shivaedev/quality/imports/fence.ts";
import { external, folders, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

export default [
	fence("ui-never-imports-server")
		.because("The UI ships to browsers.")
		.from(folders("packages/ui/src"))
		.mayNotImport(packages("server"))
		.demonstratedBy({
			illegal: ["packages/ui/src/app.ts", "packages/server/src/db.ts"],
			legal: ["packages/ui/src/app.ts", external("effect")],
		}),
];
```

Paths start at the root of the repository, and `packages("server")` is the workspace package with that name, with or without its scope. The reason is what somebody reads when they run into the fence.

- `mayNotImport` looks at direct imports.
- `mayNotReach` also follows the imports of the imported files. Take it for "this never ends up in the browser".

`files`, `modules` for npm packages, `scopes`, `workspace` and `anything` select too, `anyOf` joins them, and `.except(...)` takes something out: `anything.except(modules("effect"))`.

The two examples prove that the fence says what you mean. The illegal one must cross this fence and no other, the legal one none. The import need not exist, but its files must. Type imports count. Tests and `test-support/` are outside every fence.

A check that no fence can express is a [rule of your own](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/local-rules.md).

## When the run stops

Exit code 1 means findings. Exit code 2 means that Quality could not check, and the last lines say why. The usual reasons:

- `dependencies are out of date`: the lockfile changed since the last install. Run `pnpm install`.
- The `generate` script failed. Its own output stands above the message.
- The config names a file, a pattern or a rule that no longer exists. Remove it.
- The run reached its memory limit. The message says how to raise it.

`quality --help` lists every command and option.

## Read more

- [Debt and hooks](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/debt-and-hooks.md): the baseline file, merging it, and the hook beside another hook.
- [Local rules](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/local-rules.md): write and test a rule for one repository.
- [Vitest](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/vitest.md): the test projects, database connections and coverage.
- [`@shivaedev/test-story`](https://github.com/ShivaeDev/platform/tree/main/packages/test-story#readme): what the `tests/*` rules want from a test.
