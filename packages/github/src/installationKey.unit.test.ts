import { expect, it } from "vitest";
import { installationKey } from "#installationKey.ts";

it("gives the same scope written in another order the same key", () => {
	expect(
		installationKey(7, {
			permissions: Object.fromEntries([
				["metadata", "read"],
				["issues", "write"],
			] as const),
			repositories: ["widgets", "api"],
			repositoryIds: [20, 10],
		}),
	).toStrictEqual(
		installationKey(7, { permissions: { issues: "write", metadata: "read" }, repositories: ["api", "widgets"], repositoryIds: [10, 20] }),
	);
});

it("treats empty permissions as no scope, and an empty list of repositories as a scope of its own", () => {
	expect(installationKey(7, { permissions: {} })).toStrictEqual({ id: 7 });
	expect(installationKey(7, { repositories: [] })).toStrictEqual({ id: 7, scope: { repositories: [] } });
});
