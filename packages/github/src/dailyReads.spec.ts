import { expect } from "vitest";
import { github } from "#test/github.ts";
import { dailyRepositoryReads, githubAnswers, githubAnswersRepositoryFixture } from "#test/repositoryReadTraits.ts";
import type { RepositoryList, RepositoryRead } from "#test/repositoryReadVerbs.ts";

const user = { avatarUrl: "https://avatars.example/alice", htmlUrl: "https://github.com/alice", id: 7, login: "alice", type: "User" };
const file = { additions: 2, changes: 3, deletions: 1, filename: "new.ts", previousFilename: "old.ts", sha: "file-sha", status: "renamed" };
const commit = {
	author: null,
	commit: { author: null, committer: null, message: "Ship widgets", tree: { sha: "tree-sha", url: "https://api.github.com/tree" } },
	committer: null,
	htmlUrl: "https://github.com/acme/widgets/commit/head",
	parents: [{ sha: "base-sha", url: "https://api.github.com/commit/base" }],
	sha: "head-sha",
};
const issue = {
	body: null,
	closedAt: null,
	createdAt: "2026-10-11T12:00:00Z",
	htmlUrl: "https://github.com/acme/widgets/issues/3",
	id: 30,
	labels: [{ name: "ready" }],
	number: 3,
	state: "open",
	title: "Ship widgets",
	updatedAt: "2026-10-12T12:00:00Z",
	user,
};
const mergedPullRequest = {
	base: { ref: "main", sha: "base-sha" },
	closedAt: "2026-10-13T12:00:00Z",
	createdAt: "2026-10-11T12:00:00Z",
	draft: false,
	head: { ref: "feature/widgets", sha: "head-sha" },
	htmlUrl: "https://github.com/acme/widgets/pull/3",
	mergeCommitSha: "merge-sha",
	merged: true,
	mergedAt: "2026-10-13T12:00:00Z",
	number: 3,
	state: "closed",
	title: "Ship widgets",
	updatedAt: "2026-10-13T12:00:00Z",
	user,
};
const reads: ReadonlyArray<readonly [RepositoryRead, unknown]> = [
	["issue", issue],
	["merged pull request", mergedPullRequest],
	[
		"draft pull request",
		{
			...mergedPullRequest,
			closedAt: null,
			draft: true,
			htmlUrl: "https://github.com/acme/widgets/pull/4",
			mergeCommitSha: null,
			merged: false,
			mergedAt: null,
			number: 4,
			state: "open",
		},
	],
	["user", user],
	["authenticated user", user],
	["permission", { permission: "write", roleName: "maintain", user }],
	["compare", { aheadBy: 1, behindBy: 0, commits: [commit], files: [file], status: "ahead", totalCommits: 1 }],
	["commit", { ...commit, files: [file], stats: { additions: 2, deletions: 1, total: 3 } }],
	[
		"tree",
		{
			sha: "tree-sha",
			tree: [{ mode: "160000", path: "vendor/widgets", sha: "submodule-sha", type: "commit" }],
			truncated: true,
			url: "https://api.github.com/tree",
		},
	],
];
for (const [kind, expected] of reads) {
	github.it(`the typed ${kind} read returns decoded GitHub data`, [dailyRepositoryReads], function* ({ readRepository }) {
		expect(yield* readRepository(kind)).toStrictEqual(expected);
	});
	github.it(`the typed ${kind} read enforces its caller's byte cap`, [dailyRepositoryReads], function* ({ readRepository }) {
		expect(yield* readRepository(kind, 8)).toBe("body over 8 bytes");
	});
}
const missing: ReadonlyArray<readonly [string, RepositoryRead, string]> = [
	["issue", "issue", "/repos/acme/widgets/issues/3"],
	["pull request", "merged pull request", "/repos/acme/widgets/pulls/3"],
];
for (const [label, kind, path] of missing) {
	github.it(
		`GitHub's 404 for ${path} fails the typed ${label} read as not found`,
		[githubAnswers(path, { body: { message: "Not Found" }, status: 404 })],
		function* ({ readRepository }) {
			expect(yield* readRepository(kind)).toBe("not found");
		},
	);
}

const ISSUE = "/repos/acme/widgets/issues/3";
const closedNotPlanned = githubAnswersRepositoryFixture(ISSUE, "closed as not planned", (answer) => ({
	...answer,
	"closed_at": "2026-10-12T12:00:00Z",
	state: "closed",
	"state_reason": "not_planned",
}));

github.it("an issue GitHub closed as not planned reads with that state reason", [closedNotPlanned], function* ({ readRepository }) {
	expect(yield* readRepository("issue")).toStrictEqual({ ...issue, closedAt: "2026-10-12T12:00:00Z", state: "closed", stateReason: "not_planned" });
});

const openWithNullReason = githubAnswersRepositoryFixture(ISSUE, "an open issue with a null state reason", (answer) => ({
	...answer,
	"state_reason": null,
}));

github.it("an open issue GitHub sends with a null state reason reads with a null state reason", [openWithNullReason], function* ({ readRepository }) {
	expect(yield* readRepository("issue")).toStrictEqual({ ...issue, stateReason: null });
});

const lists: ReadonlyArray<readonly [RepositoryList, unknown]> = [
	[
		"issues",
		[
			{
				hasNext: false,
				items: [
					issue,
					{
						...issue,
						closedAt: "2026-10-12T12:00:00Z",
						htmlUrl: "https://github.com/acme/widgets/issues/5",
						id: 50,
						number: 5,
						state: "closed",
						stateReason: "not_planned",
					},
				],
				skipped: 0,
			},
		],
	],
	["commits", [{ hasNext: false, items: [commit], skipped: 0 }]],
	[
		"files",
		[
			{ hasNext: true, items: [file], skipped: 0 },
			{ hasNext: false, items: [{ additions: 2, changes: 3, deletions: 1, filename: "binary.png", sha: "file-sha", status: "added" }], skipped: 0 },
		],
	],
];
for (const [kind, expected] of lists) {
	github.it(`the typed ${kind} list returns decoded GitHub pages`, [dailyRepositoryReads], function* ({ listRepository }) {
		expect(yield* listRepository(kind)).toStrictEqual(expected);
	});
	github.it(`the typed ${kind} list enforces its caller's page byte cap`, [dailyRepositoryReads], function* ({ listRepository }) {
		expect(yield* listRepository(kind, 8)).toBe("body over 8 bytes");
	});
}
