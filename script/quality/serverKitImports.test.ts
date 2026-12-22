import { expect } from "vitest";
import { serverKitImports } from "#quality/serverKitImports.ts";
import { repositoryHas, ruleKit } from "#quality/test-support/ruleKit.ts";

const SERVER_KITS = {
	barrel: 'export { fixture } from "../../../identity/src/test-support/fixture.ts";',
	direct: 'import { fixture } from "../../../identity/src/test-support/fixture.ts";',
	host: 'import { session } from "../../../identity/src/server/session.ts";\nimport { proxy } from "../../../test-sql/src/server/proxy.ts";',
	indirect: 'import { fixture } from "./barrel.ts";',
	types: 'import type { Fixture } from "../../../identity/src/test-support/fixture.ts";',
};

ruleKit.it(
	"a server kit that reaches identity's private kit, by value, type, re-export or a helper, is reported; public APIs and shared kits are not",
	[
		repositoryHas(
			{ content: "export const fixture = 1; export interface Fixture {}", path: "packages/identity/src/test-support/fixture.ts" },
			{ content: "export const session = 1;", path: "packages/identity/src/server/session.ts" },
			{ content: "export const proxy = 1;", path: "packages/test-sql/src/server/proxy.ts" },
			...Object.entries(SERVER_KITS).map(([name, content]) => ({ content, path: `packages/server/src/test-support/${name}.ts` })),
		),
	],
	function* ({ check }) {
		expect((yield* check(serverKitImports)).map(({ file }) => file).sort()).toStrictEqual(
			["barrel", "direct", "indirect", "types"].map((name) => `packages/server/src/test-support/${name}.ts`),
		);
	},
);
