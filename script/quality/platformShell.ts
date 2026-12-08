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

function messageFor(name: string, carried: boolean): string {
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
				return TOOLING.has(name) === carried ? [{ file: path, message: messageFor(name, carried), subject: name }] : [];
			});
		}),
	description: `${PLATFORM} depends on every runtime package in packages/ and on no tooling package.`,
	id: "manifests/platform-shell",
});
