import { expect, it } from "vitest";
import { withPeers } from "#frameworkCatalog.ts";

it("a release carries the version of each library that a package works with and the starter leaves out", () => {
	const starter = "catalog:\n  effect: 4.2.2\n\nsavePrefix: ''\n";
	const repository = 'catalog:\n  effect: 4.2.2\n  "@capacitor/core": 9.2.1\n  knip: 6.58.0\n';

	expect(withPeers(starter, repository, new Set(["effect", "@capacitor/core"]))).toBe(
		"catalog:\n  effect: 4.2.2\n  \"@capacitor/core\": 9.2.1\n\nsavePrefix: ''\n",
	);
});
