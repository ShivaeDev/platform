import { expect } from "vitest";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";
import { unreadable } from "#quality/unreadable.ts";

const BROKEN = {
	array: "[]",
	dependencies: '{"dependencies":[]}',
	development: '{"devDependencies":"effect"}',
	optional: '{"optionalDependencies":null}',
	peer: '{"peerDependencies":1}',
	text: "{",
};

ruleKit.it(
	"a missing root manifest and every manifest that the other rules could not read are reported",
	[
		repositoryHas(
			{ content: '{"dependencies":{"effect":"catalog:"}}', path: "examples/app/package.json" },
			...Object.entries(BROKEN).map(([name, content]) => ({ content, path: `packages/${name}/package.json` })),
		),
	],
	function* ({ check }) {
		expect((yield* check(unreadable)).map(({ file }) => file)).toStrictEqual([
			"package.json",
			...Object.keys(BROKEN).map((name) => `packages/${name}/package.json`),
		]);
	},
);
