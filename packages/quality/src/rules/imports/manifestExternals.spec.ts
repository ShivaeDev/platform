import { importsManifest } from "#rules/imports/manifest.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const DECLARED = {
	dependencies: { aliased: "npm:other@1.0.0", shipped: "1.0.0" },
	devDependencies: { "@types/shapes": "1.0.0", "build-tool": "1.0.0" },
};

const USES = {
	content: [
		'import "aliased";',
		'import "shipped/part.js";',
		'import type { Shape } from "shapes";',
		'import "node:fs";',
		'import "path";',
		'import "virtual:pages";',
		'import "host-runtime";',
		'import "build-tool";',
		'import "missing";',
	].join("\n"),
	path: "src/start.ts",
};

const HOST = { content: 'declare module "host-runtime" { export const register: () => void; }', path: "src/host.d.ts" };

function manifest(more: object) {
	return { content: JSON.stringify({ name: "kit", ...DECLARED, ...more }), path: "package.json" };
}

ruleStory.it(
	"imports/manifest reports an external package a published package does not declare or only develops with, and accepts aliases, declared types, built-ins and modules a host or bundler supplies",
	[repositoryHas(manifest({}), HOST, USES, { content: 'import "build-tool";', path: "src/start.test.ts" })],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(
			findings.map(({ file, line, subject }) => `${file}:${line} ${subject ?? ""}`),
			(actual) => actual.toEqual(["src/start.ts:8 build-tool", "src/start.ts:9 missing"]),
		);
	},
);

ruleStory.it(
	"imports/manifest accepts an external package from any dependency field of a private package, which nobody installs",
	[repositoryHas(manifest({ private: true }), HOST, USES)],
	function* ({ check }) {
		const findings = yield* check(importsManifest);

		yield* assertThat(
			findings.map(({ subject }) => subject),
			(actual) => actual.toEqual(["missing"]),
		);
	},
);
