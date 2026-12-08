import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { collectedBehindMain } from "#release/test-support/collectedBehindMain.ts";
import { releasePullRequest } from "#release/test-support/pullRequest.ts";
import { repository } from "#release/test-support/repository.ts";

repository.it(
	"the publishing gate refuses changesets merged after the collected release and names their commit",
	[collectedBehindMain],
	function* ({ check }) {
		const answer = yield* check();

		expect(answer).toContain("Release leaves pending changesets outside its notes: later.md.");
		expect(answer).toMatch(/[a-f\d]+ Replace platform API/u);
		expect(answer).toContain("Let the release PR regenerate before merging or publishing.");
	},
);

const PENDING = '---\n"@shivaedev/platform": patch\n---\n\n### Fixed\n\n- Keep a saved draft.\n';
const OPENCODE = '{"name":"@shivaedev/agent-opencode","version":"0.1.0"}\n';
const LATER = '---\n"@shivaedev/agent-opencode": minor\n---\n\n### Added\n\n- Run the OpenCode provider.\n';

releasePullRequest.it(
	"a frozen release passes the merge queue and squash publishing gates, leaving a later input for a package it does not release to a new PR",
	[],
	function* ({ pushMain, run, git, setCiRun, check, close, readGitHub, publish, publishedPackages, publishedFile }) {
		yield* pushMain("packages/agent-opencode/package.json", OPENCODE);
		yield* pushMain("packages/platform/index.js", 'export const feature = "frozen";\n');
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain("packages/agent-opencode/index.js", 'export const provider = "later";\n');
		yield* pushMain(".changeset/later.md", LATER);
		yield* outcomes([
			["maintainer", () => run(), "held: CI succeeded"],
			["frozen head", () => git("rev-parse", "origin/release/next"), head],
		]);
		const base = yield* git("rev-parse", "origin/main");
		yield* git("switch", "-c", "merge-group", base);
		yield* git("merge", "--no-ff", "--no-edit", "origin/release/next");

		const queued = yield* check(base);
		expect(queued.changesets.map(({ name }) => name)).toStrictEqual(["draft.md", "release-starter-pins.md"]);
		expect(queued.releases.map(({ name, to }) => [name, to])).toStrictEqual([
			["@shivaedev/create-app", "0.9.1"],
			["@shivaedev/platform", "0.15.1"],
		]);
		expect(yield* git("show", "HEAD:.changeset/later.md")).toBe(LATER.trim());
		yield* git("switch", "main");
		yield* git("merge", "--squash", "origin/release/next");
		yield* git("commit", "-m", "Release approved versions");

		expect((yield* check(base)).releases).toStrictEqual(queued.releases);
		const commit = yield* git("rev-parse", "HEAD");
		const failure = yield* publish(base);
		expect(failure).toBeUndefined();
		yield* outcomes([
			["published head", () => git("rev-parse", "HEAD"), commit],
			["published code", () => publishedFile("@shivaedev/platform", "index.js"), 'export const feature = "frozen";\n'],
			[
				"published versions",
				() => publishedPackages().pipe(Effect.map((packages) => packages.toSorted((left, right) => left.name.localeCompare(right.name)))),
				[
					{ name: "@shivaedev/create-app", version: "0.9.1" },
					{ name: "@shivaedev/platform", version: "0.15.1" },
				],
			],
		]);
		const published = (yield* readGitHub()).requests.find(({ endpoint }) => endpoint.endsWith("/releases"));
		expect(published?.body).toMatchObject({ "tag_name": `release-${commit}`, "target_commitish": commit });
		expect(published?.body?.body).toContain("Keep a saved draft.");
		expect(published?.body?.body).not.toContain("Run the OpenCode provider.");
		yield* git("switch", "main");
		yield* git("push", "origin", "main");
		yield* close();

		expect(yield* run()).toBe("updated");
		const next = yield* check();
		expect(next.changesets).toStrictEqual([{ name: "later.md", text: LATER }]);
		expect(next.releases.map(({ name, to }) => [name, to])).toStrictEqual([["@shivaedev/agent-opencode", "0.2.0"]]);
		const pull = yield* readGitHub();
		expect(pull.open).toBe(true);
	},
);

releasePullRequest.it(
	"a frozen release regenerates when main adds a changeset for a package it releases, instead of shipping that change without its note",
	[],
	function* ({ pushMain, run, git, setCiRun }) {
		yield* pushMain("packages/platform/index.js", 'export const feature = "frozen";\n');
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		const head = yield* git("rev-parse", "origin/release/next");
		yield* pushMain("packages/platform/index.js", 'export const feature = "later";\n');
		yield* pushMain(".changeset/later.md", '---\n"@shivaedev/platform": minor\n---\n\n### Added\n\n- Use the later feature.\n');

		expect(yield* run()).toBe("updated");
		yield* outcomes([
			["release head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(head)],
			["release notes", () => git("show", "origin/release/next:packages/platform/CHANGELOG.md"), expect.stringContaining("Use the later feature.")],
		]);
	},
);

releasePullRequest.it(
	"a later dependency regenerates an invalid frozen release on the same PR and merges after fresh approval",
	[],
	function* ({ pushMain, run, git, setCiRun, check, readGitHub }) {
		yield* pushMain("packages/agent-opencode/package.json", '{"name":"@shivaedev/agent-opencode","version":"0.1.0"}\n');
		yield* pushMain(".changeset/draft.md", PENDING);
		yield* run();
		yield* setCiRun("completed", "success");
		const frozen = yield* git("rev-parse", "origin/release/next");
		yield* pushMain(
			"packages/agent-opencode/package.json",
			'{"name":"@shivaedev/agent-opencode","version":"0.1.0","dependencies":{"@shivaedev/platform":"workspace:*"}}\n',
		);
		yield* pushMain(".changeset/opencode.md", '---\n"@shivaedev/agent-opencode": minor\n---\n\n### Added\n\n- Run the OpenCode provider.\n');

		expect(yield* run()).toBe("updated");
		yield* outcomes([
			["replacement head", () => git("rev-parse", "origin/release/next"), expect.not.stringContaining(frozen)],
			["same open PR", () => readGitHub(), { created: 1, open: true }],
			["fresh approval required", () => run(), "unchanged"],
		]);
		yield* setCiRun("completed", "success");
		expect(yield* run()).toBe("held: CI succeeded");
		const base = yield* git("rev-parse", "origin/main");
		yield* git("switch", "--detach", base);
		yield* git("merge", "--no-commit", "--no-ff", "origin/release/next");

		const plan = yield* check(base);
		expect(plan.releases.map(({ name, to }) => [name, to])).toStrictEqual([
			["@shivaedev/agent-opencode", "0.2.0"],
			["@shivaedev/create-app", "0.9.1"],
			["@shivaedev/platform", "0.15.1"],
		]);
	},
);
