import { expect } from "vitest";
import { atMost } from "@shivaedev/test-story/server/outcomeMatchers.ts";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { releasePullRequest } from "#release/test-support/pullRequest.ts";
import { CREATE_APP_BREAKING, oversizedRelease, releasedShell } from "#release/test-support/traits.ts";

releasePullRequest.it(
	"the GitHub release leads with each migration step once, under the package that owns it, then the new quality rules",
	[releasedShell],
	function* ({ gitHub, publishNotes }) {
		yield* publishNotes({ "@shivaedev/create-app": "0.10.0", "@shivaedev/platform": "0.16.0", "@shivaedev/quality": "0.9.0" });

		const [release] = (yield* gitHub()).releases;
		yield* outcomes([
			[
				"checklist",
				release?.body.split("\n\n## @shivaedev/")[0],
				`## Migration checklist

### @shivaedev/create-app

- ${CREATE_APP_BREAKING}

### @shivaedev/quality

- Replace \`quality.config.js\` → \`quality.config.ts\`.
  The options stay the same.

### Quality rules

- \`imports/aliased\`: require aliases across folders.`,
			],
			["platform section", release?.body, expect.stringContaining(`### Breaking\n\n- \`@shivaedev/create-app\`: ${CREATE_APP_BREAKING}`)],
		]);
	},
);

releasePullRequest.it(
	"a GitHub release over GitHub's limit links the longest notes to their changelog and keeps the rest",
	[oversizedRelease],
	function* ({ gitHub, publishNotes }) {
		yield* publishNotes({ "@shivaedev/create-app": "0.10.0", "@shivaedev/platform": "0.15.1" });

		const [release] = (yield* gitHub()).releases;
		yield* outcomes([
			["length", release?.body.length, atMost(125_000)],
			[
				"body",
				release?.body,
				`## Migration checklist

### @shivaedev/create-app

- ${CREATE_APP_BREAKING}

## @shivaedev/create-app 0.10.0

These notes are too long for one GitHub release; read them in [CHANGELOG.md](https://github.com/example/workspace/blob/release-0123456789abcdef/packages/create-app/CHANGELOG.md).

## @shivaedev/platform 0.15.1

### Fixed

- Keep a saved draft.
`,
			],
		]);
	},
);
