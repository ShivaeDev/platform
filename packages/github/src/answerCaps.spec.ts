import { expect } from "vitest";
import { anotherAppsCheck, checksFromSeveralApps } from "#test/checkRunTraits.ts";
import { github } from "#test/github.ts";
import { comparedCommitAuthoredBy, comparedCommitShaOf, githubAnswersRepositoryFixture } from "#test/repositoryReadTraits.ts";
import type { RepositoryRead } from "#test/repositoryReadVerbs.ts";
import { HEAD, pullRequestHasComments } from "#test/writeTraits.ts";

const ROOT = "/repos/acme/widgets";
const PERMISSION = `${ROOT}/collaborators/alice/permission`;
const TREE = `${ROOT}/git/trees/feature%2Fwidgets?recursive=1`;

const oversized: readonly (readonly [RepositoryRead, string, string, (answer: Record<string, unknown>) => unknown])[] = [
	["permission", PERMISSION, "a 33-character permission", (answer) => ({ ...answer, permission: "w".repeat(33) })],
	["permission", PERMISSION, "a 256-character role name", (answer) => ({ ...answer, "role_name": "m".repeat(256) })],
	["user", "/users/alice", "a 40-character login", (answer) => ({ ...answer, login: "a".repeat(40) })],
	["user", "/users/alice", "a 2049-character avatar URL", (answer) => ({ ...answer, "avatar_url": `https://avatars.example/${"a".repeat(2025)}` })],
	["issue", `${ROOT}/issues/3`, "a 256-character label name", (answer) => ({ ...answer, labels: [{ name: "r".repeat(256) }] })],
	["issue", `${ROOT}/issues/3`, "a 33-character state reason", (answer) => ({ ...answer, "state_reason": "n".repeat(33) })],
	[
		"merged pull request",
		`${ROOT}/pulls/3`,
		"a 65-character head sha",
		(answer) => ({ ...answer, head: { ref: "feature/widgets", sha: "f".repeat(65) } }),
	],
	[
		"merged pull request",
		`${ROOT}/pulls/3`,
		"a 4097-character base ref",
		(answer) => ({ ...answer, base: { ref: "r".repeat(4097), sha: "base-sha" } }),
	],
	["commit", `${ROOT}/commits/feature%2Fwidgets`, "a 65-character sha", (answer) => ({ ...answer, sha: "f".repeat(65) })],
	[
		"commit",
		`${ROOT}/commits/feature%2Fwidgets`,
		"a changed file named with 4097 characters",
		(answer) => ({ ...answer, files: [{ additions: 1, changes: 1, deletions: 0, filename: "f".repeat(4097), sha: "file-sha", status: "added" }] }),
	],
	[
		"tree",
		TREE,
		"a 4097-character path",
		(answer) => ({ ...answer, tree: [{ mode: "100644", path: "p".repeat(4097), sha: "blob-sha", type: "blob" }] }),
	],
];
for (const [kind, path, change, changed] of oversized) {
	github.it(
		`the typed ${kind} read rejects GitHub's answer with ${change}`,
		[githubAnswersRepositoryFixture(path, change, changed)],
		function* ({ readRepository }) {
			expect(yield* readRepository(kind)).toBe("Schema mismatch");
		},
	);
}

github.it(
	"the typed permission read accepts a permission and role name at their caps",
	[
		githubAnswersRepositoryFixture(PERMISSION, "a 32-character permission and 255-character role name", (answer) => ({
			...answer,
			permission: "w".repeat(32),
			"role_name": "m".repeat(255),
		})),
	],
	function* ({ readRepository }) {
		expect(yield* readRepository("permission")).toMatchObject({ permission: "w".repeat(32), roleName: "m".repeat(255) });
	},
);

github.it(
	"the typed pull request read accepts a head ref at the 4096-character path cap",
	[
		githubAnswersRepositoryFixture(`${ROOT}/pulls/3`, "a 4096-character head ref", (answer) => ({
			...answer,
			head: { ref: "r".repeat(4096), sha: "head-sha" },
		})),
	],
	function* ({ readRepository }) {
		expect(yield* readRepository("merged pull request")).toMatchObject({ head: { ref: "r".repeat(4096), sha: "head-sha" } });
	},
);

github.it(
	"the typed compare read rejects GitHub's answer with a commit whose sha is 65 characters",
	[comparedCommitShaOf(65)],
	function* ({ readRepository }) {
		expect(yield* readRepository("compare")).toBe("Schema mismatch");
	},
);

github.it(
	"the typed compare read returns a commit author whose name and email are 1024 characters",
	[comparedCommitAuthoredBy(1024)],
	function* ({ readRepository }) {
		expect(yield* readRepository("compare")).toMatchObject({
			commits: [{ commit: { author: { email: `${"e".repeat(1012)}@example.org`, name: "n".repeat(1024) } } }],
		});
	},
);

github.it(
	"the typed compare read rejects a commit author whose name and email are 1025 characters",
	[comparedCommitAuthoredBy(1025)],
	function* ({ readRepository }) {
		expect(yield* readRepository("compare")).toBe("Schema mismatch");
	},
);

github.it(
	"lookup rejects a check-run listing whose details URL is 2049 characters",
	[checksFromSeveralApps, anotherAppsCheck("a 2049-character details URL", { detailsUrl: `https://ci.example/${"d".repeat(2030)}` })],
	function* ({ findCheck }) {
		expect(yield* findCheck({ appId: 7, headSha: HEAD, name: "Coverage" })).toBe("Schema mismatch");
	},
);

github.it(
	"lookup by app id returns that app's newest check beside another app's check named with 1024 characters",
	[checksFromSeveralApps, anotherAppsCheck("a 1024-character name", { name: "n".repeat(1024) })],
	function* ({ findCheck }) {
		expect(yield* findCheck({ appId: 7, headSha: HEAD })).toMatchObject({ id: 17, name: "Lint" });
	},
);

github.it(
	"lookup rejects a check-run listing with another app's check named with 1025 characters",
	[checksFromSeveralApps, anotherAppsCheck("a 1025-character name", { name: "n".repeat(1025) })],
	function* ({ findCheck }) {
		expect(yield* findCheck({ appId: 7, headSha: HEAD })).toBe("Schema mismatch");
	},
);

const oversizedCommenters: readonly (readonly [string, { readonly login: string; readonly type?: string }])[] = [
	["a 40-character login", { login: "r".repeat(40) }],
	["a 33-character user type", { login: "reviewer", type: "T".repeat(33) }],
];
for (const [change, user] of oversizedCommenters) {
	github.it(
		`a coverage report is refused when an existing comment's author has ${change}`,
		[pullRequestHasComments(`a review by an author with ${change}`, [{ body: "Review", id: 1, user }])],
		function* ({ postReport }) {
			expect(yield* postReport({ body: "Coverage: 80%", marker: "coverage" })).toBe("Schema mismatch");
		},
	);
}
