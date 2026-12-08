import { expect } from "vitest";
import { github } from "#test/github.ts";
import { githubAnswersRepositoryFixture } from "#test/repositoryReadTraits.ts";
import type { RepositoryRead } from "#test/repositoryReadVerbs.ts";

const ROOT = "/repos/acme/widgets";
const PERMISSION = `${ROOT}/collaborators/alice/permission`;
const TREE = `${ROOT}/git/trees/feature%2Fwidgets?recursive=1`;

const oversized: ReadonlyArray<readonly [RepositoryRead, string, string, (answer: Record<string, unknown>) => unknown]> = [
	["permission", PERMISSION, "a 33-character permission", (answer) => ({ ...answer, permission: "w".repeat(33) })],
	["permission", PERMISSION, "a 256-character role name", (answer) => ({ ...answer, "role_name": "m".repeat(256) })],
	["user", "/users/alice", "a 40-character login", (answer) => ({ ...answer, login: "a".repeat(40) })],
	["user", "/users/alice", "a 2049-character avatar URL", (answer) => ({ ...answer, "avatar_url": `https://avatars.example/${"a".repeat(2025)}` })],
	["issue", `${ROOT}/issues/3`, "a 256-character label name", (answer) => ({ ...answer, labels: [{ name: "r".repeat(256) }] })],
	["commit", `${ROOT}/commits/feature%2Fwidgets`, "a 65-character sha", (answer) => ({ ...answer, sha: "f".repeat(65) })],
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
	"the typed permission read returns the permission when GitHub omits the user and role name",
	[githubAnswersRepositoryFixture(PERMISSION, "only its permission", ({ permission }) => ({ permission }))],
	function* ({ readRepository }) {
		expect(yield* readRepository("permission")).toStrictEqual({ permission: "write" });
	},
);

github.it(
	"the typed permission read returns a null user when GitHub answers one",
	[githubAnswersRepositoryFixture(PERMISSION, "a null user", (answer) => ({ ...answer, user: null }))],
	function* ({ readRepository }) {
		expect(yield* readRepository("permission")).toStrictEqual({ permission: "write", roleName: "maintain", user: null });
	},
);
