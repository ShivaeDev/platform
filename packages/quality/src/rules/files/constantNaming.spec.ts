import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const NAMED = {
	"src/a/limits.ts": "export const MAX_ITEMS = 10; export const MIN_DEPTH = -4; export const RETRY_LIMIT = 3;",
	"src/a/statuses.ts": "export const STATUSES = ['open', 'closed'] as const; export type Status = (typeof STATUSES)[number];",
	"src/b/limits.ts": "export const MAX_ITEMS = 10, MIN_ITEMS = 1;",
	"src/b/statuses.ts": "export const STATUSES = ['open'] as const; export type Status = Extract<(typeof STATUSES)[number], string>;",
	"src/defaults.ts": "export const DEFAULT_ITEMS = 10; export const DEFAULT_DEPTH = 4;",
	"src/items/max.ts": "export const MAX_ITEMS = 10;",
	"src/keys.ts": "export const PROFILE_KEY = KEY; export const REPORTS_KEY = { KEY };",
	"src/messages.ts": "export const messages = { saved: 'Saved', retry: ['Retry', null, true, -1] } as const;",
	"src/migration.ts": "export const MIGRATION_DIRECTORY = 'migrations'; export const MIGRATION_PATTERN = /^[0-9]+/u;",
	"src/profileKey.ts": "const KEY = 'profile'; export { KEY as PROFILE_KEY };",
	"src/timeouts.ts": "export const INSPECT_TIMEOUT_MILLIS = 30; export const REMOTE_TIMEOUT_MILLIS = 50;",
};

const MISNAMED = {
	"src/a/defaults.ts": ["export const DEFAULT_DEPTH = 4; export const TIMEOUT = 30;", "every constant must fit the name"],
	"src/a/Limits.ts": ["export const MAX_ITEMS = 10, MIN_DEPTH = 4;", "Put MAX_/MIN_ constants in limits.ts"],
	"src/b/limits.ts": ["export const MAX_ITEMS = 10; export const TIMEOUT = 30;", "every constant must fit the name"],
	"src/constants.ts": [
		"export const PROFILE_KEY = 'profile'; export const DEFAULT_DEPTH = 4;",
		'"constants" holds only plain-data constants. Name the module in camelCase after a word each constant carries, such as timeouts.ts for INSPECT_TIMEOUT_MILLIS and REMOTE_TIMEOUT_MILLIS, or split it. Put MAX_/MIN_ constants in limits.ts and DEFAULT_ constants in defaults.ts; every constant must fit the name.',
	],
	"src/max-items.ts": ["export const MAX_ITEMS = 10;", "Name the module in camelCase"],
	"src/ProfileKey.ts": ["export const PROFILE_KEY = 'profile';", "Shared words: profile, key."],
	"src/test-support/constants.ts": ["export const REQUEST_KEY = 'request'; export const DEFAULT_TIMEOUT = 30;", "or split it."],
} as const;

const COMPUTED = ["() => 5", "Duration.seconds(5)", "Effect.succeed(5)", "new Set([5])", "[Schema.Number]", "{ inspect: Duration.seconds(5) }"].map(
	(value, index) => ({ content: `export const TIMEOUTS = ${value};`, path: `src/case${index}/timeouts.ts` }),
);

ruleStory.it(
	"files/named-after-export accepts a constants module named for a word every constant shares, as limits or as defaults",
	[repositoryHas(...Object.entries(NAMED).map(([path, content]) => ({ content, path })))],
	function* ({ check }) {
		yield* assertThat(yield* check(namedAfterExport), (actual) => actual.toEqual([]));
	},
);

ruleStory.it(
	"files/named-after-export refuses a constants module whose name misses a constant, with shared words and the limits and defaults advice",
	[repositoryHas(...Object.entries(MISNAMED).map(([path, [content]]) => ({ content, path })))],
	function* ({ check }) {
		const findings = yield* check(namedAfterExport);

		yield* outcomes(
			Object.entries(MISNAMED).map(
				([path, [, reason]]) =>
					[path, findings.filter(({ file }) => file === path).map(({ message }) => message), [expect.stringContaining(reason)]] as const,
			),
		);
	},
);

ruleStory.it("files/named-after-export treats a computed value as a runtime export", [repositoryHas(...COMPUTED)], function* ({ check }) {
	const findings = yield* check(namedAfterExport);

	yield* outcomes(
		COMPUTED.map(
			({ path }) =>
				[
					path,
					findings.filter(({ file }) => file === path).map(({ message }) => message),
					[expect.stringContaining('"timeouts" does not name its export TIMEOUTS.')],
				] as const,
		),
	);
});
