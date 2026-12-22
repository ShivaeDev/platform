import { expect, it } from "vitest";
import { pathWithQuery, repository } from "#repositoryPaths.ts";

it("keeps a hostile owner or repository name inside its own path segment", () => {
	expect(repository("acme/../evil", "widgets?admin#top")).toBe("/repos/acme%2F..%2Fevil/widgets%3Fadmin%23top");
});

it("asks for full pages and leaves out what the caller did not set", () => {
	expect(pathWithQuery("/repos/acme/widgets/issues", { query: { assignee: undefined, labels: "bug&state=all" } })).toBe(
		"/repos/acme/widgets/issues?per_page=100&labels=bug%26state%3Dall",
	);
});
