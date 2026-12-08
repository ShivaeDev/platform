import { expect } from "@effect/vitest";
import { rpcBoundary } from "#rules/effect/rpcBoundary.ts";
import { ruleCases } from "#test/ruleCases.ts";

const repository = ruleCases.repository();

for (const statement of [
	'import { rpcBoundary } from "@shivaedev/server/rpcBoundary.ts";',
	'import * as Host from "@shivaedev/server/hostBoundary.ts";',
	'export { rpcBoundary } from "@shivaedev/server/rpcBoundary.ts";',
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
					message: `Imports ${module}, the boundary appHost applies to every handler it serves. Remove the wrapping and declare the operation's expected failures; the host answers every other failure with InternalServerError in the application's BoundaryWording.`,
				},
			]);
		},
	);
}

ruleCases.it(
	"effect/rpc-boundary accepts unrelated boundary modules and boundary test kits",
	[
		repository.has(
			{ content: 'import { rpcBoundary } from "#notes/rpcBoundary.ts"; rpcBoundary();', path: "src/notes/registration.ts" },
			{ content: 'import { rpcBoundary } from "@shivaedev/server/rpcBoundary.ts"; rpcBoundary;', path: "src/test-support/boundary.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(rpcBoundary);

		expect(yield* findings()).toStrictEqual([]);
	},
);
