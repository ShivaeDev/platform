import { Effect } from "effect";
import { defineRule } from "@shivaedev/quality/rule.ts";
import { manifestFiles } from "#quality/manifestFiles.ts";

const PLATFORM = "@shivaedev/platform";

const TOOLING = new Set(
	[
		"browser-check",
		"build",
		"create-app",
		"deploy",
		"heavy-lock",
		"pr-watch",
		"quality",
		"releases",
		"script",
		"skills",
		"test",
		"test-kits",
		"test-sql",
		"test-story",
		"vitest-rerun",
	].map((name) => `@shivaedev/${name}`),
);

const PACKAGE = /^packages\/[^/]+\/package\.json$/u;

function messageFor(name: string, carried: boolean, unpublished: boolean): string {
	if (unpublished) {
		return `${PLATFORM} depends on ${name}, which is private, so npm has no version of it and an install of ${PLATFORM} would fail. Remove it from packages/platform/package.json until the package is published.`;
	}
	return carried
		? `${PLATFORM} depends on the tooling package ${name}. Remove it from packages/platform/package.json; an application takes tooling as a development dependency.`
		: `${name} is a runtime piece that ${PLATFORM} does not carry. Add it to the dependencies of packages/platform/package.json, or to TOOLING in script/quality/platformShell.ts when it never runs inside an application.`;
}

export const platformShell = defineRule({
	check: (inputs) =>
		Effect.map(manifestFiles(inputs), (manifests) => {
			const shell = manifests.find(({ fields }) => fields?.name === PLATFORM)?.fields?.dependencies ?? {};
			return manifests.flatMap(({ fields, path }) => {
				const name = fields?.name;
				if (!PACKAGE.test(path) || name === undefined || name === PLATFORM) {
					return [];
				}
				const carried = Object.hasOwn(shell, name);
				const unpublished = fields?.private === true;
				return (unpublished || TOOLING.has(name)) === carried ? [{ file: path, message: messageFor(name, carried, unpublished), subject: name }] : [];
			});
		}),
	description: `${PLATFORM} depends on every published runtime package in packages/, and on no tooling or private package.`,
	id: "manifests/platform-shell",
});
