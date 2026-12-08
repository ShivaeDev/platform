import { expect } from "@effect/vitest";
import { rpcBoundary } from "#rules/effect/rpcBoundary.ts";
import { ruleCases } from "#test/ruleCases.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";

const repository = ruleCases.repository();

for (const statement of [
	'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";',
	'import * as Host from "@shivaedev/server/hostBoundary.ts";',
	'export { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts";',
	'import { rpcBoundaryHandlers } from "@shivaedev/errors/rpcBoundaryHandlers.ts";',
]) {
	const module = statement.split('"')[1];
	ruleCases.it(
		`effect/rpc-boundary reports ${statement} in a handler module with its repair`,
		[repository.has({ content: ['import { Effect } from "effect";', statement].join("\n"), path: "src/notes/handlers.ts" })],
		function* ({ check }) {
			const findings = yield* check(rpcBoundary);

			expect(findings).toStrictEqual([
				{
					file: "src/notes/handlers.ts",
					line: 2,
					message: `Imports ${module}, the boundary appHost applies to every handler it serves. Remove the wrapping, build the handlers with rpcHandlers from @shivaedev/server/rpcHandlers.ts and declare the operation's expected failures; the host answers every other failure with ServiceUnavailable when it is retryable and InternalServerError otherwise, in the application's BoundaryWording.`,
				},
			]);
		},
	);
}

ruleCases.it(
	"effect/rpc-boundary accepts an unrelated boundary module",
	[repository.has({ content: 'import { rpcBoundary } from "#notes/rpcBoundary.ts"; rpcBoundary();', path: "src/notes/registration.ts" })],
	function* ({ check, findings }) {
		yield* check(rpcBoundary);

		expect(yield* findings()).toStrictEqual([]);
	},
);

ruleStory.it(
	"effect/rpc-boundary accepts the boundary in the server and MCP packages that own it, and reports it in another workspace package and its test kits",
	[
		repositoryHas(
			{ content: 'packages:\n  - "packages/*"\n', path: "pnpm-workspace.yaml" },
			{ content: '{"name":"@shivaedev/server"}', path: "packages/server/package.json" },
			{ content: 'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts"; rpcBoundary;', path: "packages/server/src/hostBoundary.ts" },
			{ content: '{"name":"@shivaedev/mcp"}', path: "packages/mcp/package.json" },
			{ content: 'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts"; rpcBoundary;', path: "packages/mcp/src/toolHandlers.ts" },
			{ content: '{"name":"@shivaedev/notes"}', path: "packages/notes/package.json" },
			{ content: 'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts"; rpcBoundary;', path: "packages/notes/src/handlers.ts" },
			{ content: 'import { rpcBoundary } from "@shivaedev/errors/rpcBoundary.ts"; rpcBoundary;', path: "packages/notes/src/test-support/host.ts" },
		),
	],
	function* ({ check }) {
		const findings = yield* check(rpcBoundary);

		expect(findings.map((finding) => `${finding.file}:${String(finding.line)}`)).toStrictEqual([
			"packages/notes/src/handlers.ts:1",
			"packages/notes/src/test-support/host.ts:1",
		]);
	},
);
