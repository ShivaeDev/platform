import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { changeset, releasePullRequest } from "#release/test-support/pullRequest.ts";
import { missed } from "#release/test-support/traits.ts";

const DRAFT = changeset("platform", "patch", "### Fixed\n\n- Keep a saved draft.");
const APPROVED = ["@shivaedev/create-app@0.9.1", "@shivaedev/platform@0.15.1"];
const APPROVED_NOTES = `No breaking changes or new or stricter quality rules in this release.

## @shivaedev/create-app 0.9.1

### Changed

- Generated apps use the latest released starter dependencies.

## @shivaedev/platform 0.15.1

### Fixed

- Keep a saved draft.
`;

releasePullRequest.it(
	"an approved release publishes exactly the versions it raised, with their notes, and leaves a later changeset to the next release",
	[missed],
	function* ({ foreignMachine, gitHub, main, merges, onRelease, publications, publish, pushMain, run, setCiRun }) {
		yield* foreignMachine();
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		yield* setCiRun("completed", "success");
		yield* pushMain(".changeset/later.md", changeset("webhooks", "minor", "### Added\n\n- Follow the later feature."));
		expect(yield* run()).toBe("held: CI succeeded");
		const before = yield* main();
		yield* merges();
		yield* pushMain("README.md", "Documentation merged right after the release.\n");

		expect(yield* publish(before)).toBe("published");

		const published = yield* main();
		yield* outcomes([
			["npm", publications, APPROVED],
			["GitHub release", gitHub, { releases: [{ body: APPROVED_NOTES, tagName: `release-${published}`, targetCommitish: published }] }],
			["next release", run, "updated"],
			["webhooks notes", () => onRelease("packages/webhooks/CHANGELOG.md"), expect.stringContaining("- Follow the later feature.")],
			["platform version", () => onRelease("packages/platform/package.json"), expect.stringContaining('"version": "0.15.1"')],
		]);
	},
);

releasePullRequest.it(
	"when npm refuses a package, the entry points wait, and publishing the same push again finishes the release and its notes once",
	[missed],
	function* ({ gitHub, main, merges, npmRefusesNextUpload, publications, publish, pushMain, run }) {
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* pushMain(".changeset/later.md", changeset("webhooks", "minor", "### Added\n\n- Follow the later feature."));
		yield* run();
		const before = yield* main();
		yield* merges();
		yield* npmRefusesNextUpload();
		const released = [...APPROVED, "@shivaedev/webhooks@0.39.0"];
		const releases = [{ body: expect.stringMatching(/## @shivaedev\/create-app 0\.9\.1.*## @shivaedev\/webhooks 0\.39\.0/su) }];

		yield* outcomes([
			["publishing", () => publish(before), "failed: Publishing @shivaedev/webhooks@0.39.0 failed with exit 1."],
			["npm gets", publications, []],
			["publishing again", () => publish(before), "published"],
			["npm has", publications, released],
			["GitHub releases", gitHub, { releases }],
			["publishing once more", () => publish(before), "published"],
			["npm still has", publications, released],
			["GitHub releases still", gitHub, { releases }],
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

releasePullRequest.it(
	"a package that the build left out is refused before npm gets anything",
	[],
	function* ({ main, merges, publications, publish, pushMain, run }) {
		yield* pushMain("packages/create-app/package.json", '{"name":"@shivaedev/create-app","version":"0.9.0","files":["dist","CHANGELOG.md"]}\n');
		yield* pushMain(".changeset/draft.md", DRAFT);
		yield* run();
		const before = yield* main();
		yield* merges();

		yield* outcomes([
			["publish", () => publish(before), "failed: The build left out packages/create-app/dist."],
			["npm", publications, []],
		]);
	},
);
