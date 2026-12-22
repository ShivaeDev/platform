import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeset, releasePullRequest } from "#release/test-support/pullRequest.ts";
import { missed } from "#release/test-support/traits.ts";

const DRAFT = changeset("platform", "patch", "### Fixed\n\n- Keep a saved draft.");
const APPROVED = ["@shivaedev/create-app@0.9.1", "@shivaedev/platform@0.15.1"];

releasePullRequest.it(
	"an approved release publishes exactly the versions it raised, with their notes, and leaves a later changeset to the next release",
	[missed],
	function* ({ foreignMachine, gitHub, main, merges, onRelease, publications, publish, pushMain, run, setCiRun }) {
		yield* foreignMachine();
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* pushMain(".changeset/later.md", changeset("react", "minor", "### Added\n\n- Follow the later feature."));
		expect(yield* run()).toBe("held: CI succeeded");
		const before = yield* main();
		yield* merges();
		yield* pushMain("README.md", "Documentation merged right after the release.\n");

		expect(yield* publish(before)).toBe("published");

		yield* outcomes([
			["npm", publications, APPROVED],
			[
				"GitHub release",
				gitHub,
				{
					releases: [
						{
							body: expect.stringMatching(
								/^No breaking changes or new or stricter quality rules in this release\.\n\n## @shivaedev\/create-app 0\.9\.1\n\n### Changed\n\n- Generated apps use .*\n\n## @shivaedev\/platform 0\.15\.1\n\n### Fixed\n\n- Keep a saved draft\.\n$/u,
							),
							targetCommitish: yield* main(),
						},
					],
				},
			],
			["next release", run, "updated"],
			["react notes", () => onRelease("packages/react/CHANGELOG.md"), expect.stringContaining("- Follow the later feature.")],
			["platform version", () => onRelease("packages/platform/package.json"), expect.stringContaining('"version": "0.15.1"')],
		]);
	},
);

releasePullRequest.it(
	"publishing the same push again ships only what npm misses, and nothing once npm has it all",
	[],
	function* ({ gitHub, main, merges, publications, publish, pushMain, run }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		const before = yield* main();
		yield* merges();
		yield* publish(before);

		yield* outcomes([
			["second attempt", () => publish(before), "published"],
			["npm", publications, APPROVED],
			["GitHub releases", gitHub, { releases: [{ body: expect.stringContaining("## @shivaedev/platform 0.15.1") }] }],
		]);
	},
);

releasePullRequest.it(
	"a push that raises no public version publishes nothing, even when npm misses a version of main",
	[missed],
	function* ({ gitHub, main, publications, publish, pushMain }) {
		const before = yield* main();
		yield* pushMain("packages/platform/package.json", '{"name":"@shivaedev/platform","version":"0.14.0"}\n');
		yield* pushMain("packages/create-app/package.json", '{"name":"@shivaedev/create-app","version":"0.9.0","description":"New"}\n');
		yield* pushMain("packages/app/package.json", '{"name":"@shivaedev/app","version":"1.0.0","private":true}\n');

		yield* outcomes([
			["publish", () => publish(before), "published"],
			["npm", publications, []],
			["GitHub releases", gitHub, { releases: [] }],
		]);
	},
);

releasePullRequest.it(
	"a version raised without its notes is refused before npm gets anything",
	[],
	function* ({ main, publications, publish, pushMain }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		const before = yield* main();
		yield* pushMain("packages/platform/package.json", '{"name":"@shivaedev/platform","version":"0.15.1"}\n');

		yield* outcomes([
			[
				"publish",
				() => publish(before),
				"failed: A release needs deleted pending changesets from the base; restore versions and run releases apply.",
			],
			["npm", publications, []],
		]);
	},
);
