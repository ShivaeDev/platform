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

There are no warnings and no switches: you repair a finding. Old code that a new rule reports is [recorded as debt](#start-with-old-debt), and a file that has to break a rule is [allowed by name](#allow-something-for-good), with a reason.

## Repair a finding

Let Quality do the mechanical part first. `quality fix` formats, sorts every `package.json` and applies Biome's fixes, also the ones Biome calls unsafe, so read the diff before you commit. `quality fix src/value.ts` touches only what you name.

For the rest, do what the finding says, and check that one rule alone. This also prints everything that the rule accepts:

```sh
quality lint --rule effect/failure-honesty
```

Never record a finding in code you just wrote. If a rule reads your code wrongly, do not work around it: report it to Platform with the file, the lines and what the rule should have seen.

**A lint that passes on your machine can fail in CI,** because it leaves the slow checks out. `quality lint --full` runs everything now.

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

`quality ci` is the whole gate. It runs `lint`, `typecheck` and `build` at the same time and `test` after them, so none of the first three may need what another one writes. If `package.json` has a `generate` script, every lint runs it first. Give a script that asks questions or changes a database another name. With `--coverage`, `quality ci` also writes `coverage/`, which you keep out of Git.

`quality setup` installs a pre-commit hook and the [merge driver](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/debt-and-hooks.md#merge-two-branches) for old debt. The hook checks only the staged files with the quick rules, so it does not replace `quality ci`.

[Vitest](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/vitest.md) shows the setup for tests, and how the name of a test file decides where it runs.

## Start with old debt

A repository that adopts Quality, or upgrades it, has findings that nobody can repair in one day. Repair what you can, then record the rest:

```sh
quality baseline write
```

This writes `quality-baseline.jsonl`: how many findings each file may have for each rule. From then on, one more finding fails. `--rule <id>` records only that rule and leaves the others as they are.

**When you repair some of it, lower the count in the same commit** with `quality baseline prune`. A count that stays too high lets the next finding in. `prune` never raises a count, so in a review a count that goes up means that somebody wrote new debt. Ask why.

[Debt and hooks](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/debt-and-hooks.md) shows how parallel branches change the same file without conflicts, and what to do beside another hook.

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

If a rule allows this, `quality lint --rule <id>` prints the entry to copy below its findings. Some rules, such as those for Effect code, never do.

To keep Biome out of a folder, such as a logo you may not alter:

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

- `entries`: files that are started by their path, such as a script that another one spawns. No import reaches them, so they would count as unused.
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

## Say where code runs

Folders say it. `src/client/` runs in the browser, `src/server/` on the server, and everything else in `src/` may run in both, so it can import neither of them.

A package that runs in one place only says so in `package.json` instead:

```json
{
	"quality": {
		"runtime": "server"
	}
}
```

**A package with neither the folders nor this field is not checked,** unless it has a `bin`, which makes it server code.

When your architecture forbids more than that, [declare a boundary](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/boundaries.md). A check that no boundary can express is a [rule of your own](https://github.com/ShivaeDev/platform/blob/main/packages/quality/docs/local-rules.md).
