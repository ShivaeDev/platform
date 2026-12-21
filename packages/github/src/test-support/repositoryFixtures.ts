const user = { "avatar_url": "https://avatars.example/alice", "html_url": "https://github.com/alice", id: 7, login: "alice", type: "User" };
const issue = {
	body: null,
	"closed_at": null,
	"created_at": "2026-10-11T12:00:00Z",
	"html_url": "https://github.com/acme/widgets/issues/3",
	id: 30,
	labels: [{ name: "ready" }],
	number: 3,
	state: "open",
	title: "Ship widgets",
	"updated_at": "2026-10-12T12:00:00Z",
	user,
};
const mergedPullRequest = {
	base: { ref: "main", sha: "base-sha" },
	"closed_at": "2026-10-13T12:00:00Z",
	"created_at": "2026-10-11T12:00:00Z",
	draft: false,
	head: { ref: "feature/widgets", sha: "head-sha" },
	"html_url": "https://github.com/acme/widgets/pull/3",
	"merge_commit_sha": "merge-sha",
	merged: true,
	"merged_at": "2026-10-13T12:00:00Z",
	number: 3,
	state: "closed",
	title: "Ship widgets",
	"updated_at": "2026-10-13T12:00:00Z",
	user,
};
const draftPullRequest = {
	...mergedPullRequest,
	"closed_at": null,
	draft: true,
	"html_url": "https://github.com/acme/widgets/pull/4",
	"merge_commit_sha": null,
	merged: false,
	"merged_at": null,
	number: 4,
	state: "open",
};
const file = { additions: 2, changes: 3, deletions: 1, filename: "new.ts", "previous_filename": "old.ts", sha: "file-sha", status: "renamed" };
export const fixtureCommit = {
	author: null,
	commit: { author: null, committer: null, message: "Ship widgets", tree: { sha: "tree-sha", url: "https://api.github.com/tree" } },
	committer: null,
	"html_url": "https://github.com/acme/widgets/commit/head",
	parents: [{ sha: "base-sha", url: "https://api.github.com/commit/base" }],
	sha: "head-sha",
};
const ROOT = "/repos/acme/widgets";
export const repositoryFixtures = new Map<string, unknown>([
	["/users/alice", user],
	["/user", user],
	[`${ROOT}/issues/3`, issue],
	[`${ROOT}/pulls/3`, mergedPullRequest],
	[`${ROOT}/pulls/4`, draftPullRequest],
	[
		`${ROOT}/issues?per_page=100&state=all`,
		[
			issue,
			{
				...issue,
				"closed_at": "2026-10-12T12:00:00Z",
				"html_url": "https://github.com/acme/widgets/issues/5",
				id: 50,
				number: 5,
				state: "closed",
				"state_reason": "not_planned",
			},
		],
	],
	[`${ROOT}/pulls/3/files?per_page=100`, [file]],
	[`${ROOT}/pulls/3/files?per_page=100&page=2`, [{ ...file, filename: "binary.png", "previous_filename": undefined, status: "added" }]],
	[
		`${ROOT}/compare/main...feature%2Fwidgets`,
		{ "ahead_by": 1, "behind_by": 0, commits: [fixtureCommit], files: [file], status: "ahead", "total_commits": 1 },
	],
	[
		`${ROOT}/git/trees/feature%2Fwidgets?recursive=1`,
		{
			sha: "tree-sha",
			tree: [{ mode: "160000", path: "vendor/widgets", sha: "submodule-sha", type: "commit" }],
			truncated: true,
			url: "https://api.github.com/tree",
		},
	],
	[`${ROOT}/commits?per_page=100&sha=feature%2Fwidgets`, [fixtureCommit]],
	[`${ROOT}/commits/feature%2Fwidgets`, { ...fixtureCommit, files: [file], stats: { additions: 2, deletions: 1, total: 3 } }],
	[`${ROOT}/collaborators/alice/permission`, { permission: "write", "role_name": "maintain", user }],
]);
