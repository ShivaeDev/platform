import { Effect } from "effect";
import { expect } from "vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { script } from "#test/callers.ts";
import { DIFF } from "#test/fakeGitHub.ts";
import { enterprise, github } from "#test/github.ts";
import { answers, checkRuns, listLeadsElsewhere } from "#test/traits.ts";

const ONE = { number: 1, title: "Pull request 1" };
const PULL = "/repos/acme/widgets/pulls/1";
const PULLS_PATH = "/repos/acme/widgets/pulls";
const PULLS = `GET ${PULLS_PATH}`;
const WITH_TOKEN = "with alice's token 1";

github.it("a pull request arrives decoded, and unchanged it is not downloaded again", [], function* ({ callsSent, read }) {
	yield* outcomes([
		["first read", () => read(), ONE],
		["second read", () => read(), ONE],
		["requests", () => callsSent(), [`GET ${PULL} 200 ${WITH_TOKEN}`, `GET ${PULL} 304 ${WITH_TOKEN}`]],
	]);
});

const refusals = answers(
	"pull",
	"404, three kinds of 403 and a pull request without a number",
	{ body: { message: "Not Found" }, status: 404 },
	{
		body: { "documentation_url": "https://docs.github.com/rest/rate-limit", message: "Resource not accessible by integration" },
		status: 403,
	},
	{ body: { message: "This conversation has been locked" }, status: 403 },
	{ body: { message: "Repository access blocked" }, status: 403 },
	{ body: { title: "Pull request 1" } },
);

github.it(
	"a missing record, a missing permission, a locked conversation, another refusal and an unexpected record each fail as what they are",
	[refusals],
	function* ({ read }) {
		yield* outcomes([
			["missing", () => read(), "not found"],
			["no permission", () => read(), `permission denied at ${PULL}`],
			["locked", () => read(), `conversation locked at ${PULL}`],
			["refused otherwise", () => read(), 'forbidden: {"message":"Repository access blocked"}'],
			["unexpected record", () => read(), "Schema mismatch"],
		]);
	},
);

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
const closedIssue = {
	...issue,
	closedAt: "2026-10-12T12:00:00Z",
	htmlUrl: "https://github.com/acme/widgets/issues/5",
	id: 50,
	number: 5,
	state: "closed",
	stateReason: "not_planned",
};
const pullRequest = {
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
const tree = {
	sha: "tree-sha",
	tree: [{ mode: "160000", path: "vendor/widgets", sha: "submodule-sha", type: "commit" }],
	truncated: true,
	url: "https://api.github.com/tree",
};

github.it("each typed read returns its record, and a diff comes back as GitHub's text", [], function* ({ call, readTyped }) {
	yield* outcomes([
		["issue", () => readTyped("issue"), issue],
		["closed issues", () => readTyped("closed issues"), [{ hasNext: false, items: [closedIssue], skipped: 0 }]],
		["pull request", () => readTyped("pull request"), pullRequest],
		["files", () => readTyped("files"), [{ hasNext: false, items: [file], skipped: 0 }]],
		["commit", () => readTyped("commit"), { ...commit, files: [file], stats: { additions: 2, deletions: 1, total: 3 } }],
		["commits", () => readTyped("commits"), [{ hasNext: false, items: [commit], skipped: 0 }]],
		["comparison", () => readTyped("comparison"), { aheadBy: 1, behindBy: 0, commits: [commit], files: [file], status: "ahead", totalCommits: 1 }],
		["tree", () => readTyped("tree"), tree],
		["permission", () => readTyped("permission"), { permission: "write", roleName: "maintain", user }],
		["diff", () => call("diff"), DIFF],
	]);
});

github.it(
	"taking the first item of a list asks for one page, and taking all of it asks for each page",
	[],
	function* ({ call, callsSent, listFirst }) {
		yield* outcomes([
			["first item", () => listFirst(), [1]],
			["requests", () => callsSent(), [`${PULLS} 200 ${WITH_TOKEN}`]],
			["whole list", () => call("list"), [1, 2, 3, 4, 5]],
			[
				"requests",
				() => callsSent().pipe(Effect.map((sent) => sent.slice(1))),
				[`${PULLS} 304 ${WITH_TOKEN}`, `${PULLS}?page=2 200 ${WITH_TOKEN}`, `${PULLS}?page=3 200 ${WITH_TOKEN}`],
			],
		]);
	},
);

github.it(
	"an unchanged list read again still asks for every page, and follows a link that GitHub has moved",
	[],
	function* ({ call, callsSent, movePage }) {
		yield* call("list");

		yield* outcomes([
			["unchanged list", () => call("list"), [1, 2, 3, 4, 5]],
			[
				"requests",
				() => callsSent().pipe(Effect.map((sent) => sent.slice(3))),
				[`${PULLS} 304 ${WITH_TOKEN}`, `${PULLS}?page=2 304 ${WITH_TOKEN}`, `${PULLS}?page=3 304 ${WITH_TOKEN}`],
			],
		]);

		yield* movePage(1, 3);
		yield* outcomes([
			["list with a moved link", () => call("list"), [1, 2, 5]],
			["requests", () => callsSent().pipe(Effect.map((sent) => sent.slice(6))), [`${PULLS} 304 ${WITH_TOKEN}`, `${PULLS}?page=3 304 ${WITH_TOKEN}`]],
		]);
	},
);

github.it("a list never leaves GitHub's own origin, by a link or by a redirect", [listLeadsElsewhere], function* ({ call, callsSent }) {
	yield* outcomes([
		["linked elsewhere", () => call("list"), `cross-origin next link on ${PULLS_PATH}`],
		["redirected elsewhere", () => call("list"), `transport failure at ${PULLS_PATH}: fetch failed, unexpected redirect`],
		["requests", () => callsSent(), [`${PULLS} 200 ${WITH_TOKEN}`, `${PULLS} 302 ${WITH_TOKEN}`]],
	]);
});

const names = ["lint", "test", "build", "docs"].map((name) => ({ name }));
const fiveRuns = checkRuns("five check runs, the second without a name", [names[0], {}, ...names.slice(1)]);

github.it(
	"a bounded list says that it was cut and counts the entries it could not read, or fails on them unless the caller skips them",
	[fiveRuns],
	function* ({ listCheckRuns }) {
		yield* outcomes([
			["two pages", () => listCheckRuns(2, { onDecodeError: "skip" }), { items: names.slice(0, 3), skipped: 1, truncated: true }],
			["every page", () => listCheckRuns(3, { onDecodeError: "skip" }), { items: names, skipped: 1, truncated: false }],
			["without skipping", () => listCheckRuns(3), "Schema mismatch"],
			["no such list in the answer", () => listCheckRuns(3, { arrayKey: "runs", onDecodeError: "skip" }), "Schema mismatch"],
		]);
	},
);

github.it("a pacing check hears of the budget before each page and can stop the list", [], function* ({ callsSent, listPaced, pacingChecks }) {
	yield* outcomes([
		["list", () => listPaced(3), "unavailable: enough for this hour"],
		["checks", () => pacingChecks(), ["core", "core", "core"]],
		["requests", () => callsSent(), [`${PULLS} 200 ${WITH_TOKEN}`, `${PULLS}?page=2 200 ${WITH_TOKEN}`]],
	]);
});

github.it("every kind of call fails on an answer over its caller's limit, also when the stored answer is", [], function* ({ call, read, readTyped }) {
	const over = "body over 8 bytes";
	yield* outcomes([
		["read", () => call("read", 8), over],
		["list", () => call("list", 8), over],
		["write", () => call("write", 8), over],
		["diff", () => call("diff", 8), over],
		["GraphQL", () => call("graphql", 8), over],
		["typed read", () => readTyped("issue", 8), over],
		["typed list", () => readTyped("files", 8), over],
		["read within the limit", () => read(), ONE],
		["stored answer", () => call("read", 8), over],
	]);
});

const overOneMebibyte = answers("pull", "more than 1 MiB", { body: "x".repeat(1024 * 1024) });

github.it("a call without a limit of its own stops at the application's limit, or at 1 MiB", [overOneMebibyte], function* ({ readAs }) {
	yield* outcomes([
		["no limit set", () => readAs("a script", script({})), "body over 1 MiB"],
		["application limit", () => readAs("a script limited to 8 bytes", script({}, 8)), "body over 8 bytes"],
	]);
});

enterprise.it(
	"every kind of call to a GitHub Enterprise address keeps its path, and GraphQL goes to /api/graphql",
	[],
	function* ({ call, requests }) {
		for (const kind of ["read", "list", "diff", "write", "graphql", "artifact"] as const) {
			yield* call(kind);
		}

		const root = "/api/v3/repos/acme/widgets";
		expect(yield* requests()).toStrictEqual([
			"POST /api/v3/app/installations/7/access_tokens 201 with the App's JWT",
			`GET ${root}/pulls/1 200 ${WITH_TOKEN}`,
			`GET ${root}/pulls 200 ${WITH_TOKEN}`,
			`GET ${root}/pulls?page=2 200 ${WITH_TOKEN}`,
			`GET ${root}/pulls?page=3 200 ${WITH_TOKEN}`,
			`GET ${root}/pulls/1 200 ${WITH_TOKEN}`,
			`POST ${root}/issues 201 ${WITH_TOKEN}`,
			`POST /api/graphql 200 ${WITH_TOKEN}`,
			`GET ${root}/actions/artifacts/7/zip 302 ${WITH_TOKEN}`,
			"GET /storage/archive.zip?signature=signed 200 with no credential",
		]);
	},
);

const hidden = [{ message: "bob is hidden" }];
const partialAnswers = answers(
	"graphql",
	"partial data, then only errors, then another shape",
	{ body: { data: { nodes: [{ login: "alice" }, null] }, errors: hidden } },
	{ body: { data: null, errors: hidden } },
	{ body: { data: { nodes: "nobody" } } },
);

github.it(
	"a GraphQL answer with errors gives the data GitHub has and the errors, and fails without data or in another shape",
	[partialAnswers],
	function* ({ call }) {
		yield* outcomes([
			["partial data", () => call("graphql"), { data: { nodes: [{ login: "alice" }, null] }, errors: hidden }],
			["only errors", () => call("graphql"), "GraphQL refused: bob is hidden"],
			["another shape", () => call("graphql"), "Schema mismatch"],
			["no errors", () => call("graphql"), { data: { nodes: [{ login: "alice" }, { login: "bob" }] }, errors: [] }],
		]);
	},
);
