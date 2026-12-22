import type { WorkspacePackage } from "#imports/workspace.ts";

const PREREQUISITES = new Set(["@shivaedev/test-story", "@shivaedev/test", "@shivaedev/types"]);

export function storyPrerequisites(packages: readonly WorkspacePackage[]): ReadonlySet<string> {
	return new Set(packages.filter(({ name }) => PREREQUISITES.has(name)).map(({ directory }) => directory));
}
