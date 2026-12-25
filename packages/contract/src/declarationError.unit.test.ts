import { Effect, Schema } from "effect";
import { expect, it } from "vitest";
import { collection } from "@shivaedev/changes/keys.ts";
import { contract } from "#contract.ts";
import { type CommandShape, command, query, type StreamShape, stream } from "#operation.ts";
import { signedIn } from "#readPolicy.ts";
import { validateReadPolicies } from "#validateReadPolicies.ts";

const DUPLICATED = "Operation names must be unique; duplicated: same";
const RESERVED = "Operation name $changes is reserved for the built-in changes stream on contract notes";

function queryNamed(name: string) {
	return query(name, { readPolicy: signedIn, reads: () => [] });
}
function commandNamed(name: string) {
	return command(name, { invalidates: () => [] });
}
function streamNamed(name: string) {
	return stream(name, { reads: () => [], success: Schema.String });
}
// Lists without literal names: the types refuse a duplicate that they can see.
interface Operations {
	readonly commands?: readonly CommandShape[];
	readonly queries?: readonly ReturnType<typeof queryNamed>[];
	readonly streams?: readonly StreamShape[];
}
function validated(name: string, operations: Operations) {
	return Effect.runSync(validateReadPolicies(contract(name, operations)));
}

it.each<readonly [string, string, Operations, string]>([
	["duplicate queries", "dupes", { queries: [queryNamed("same"), queryNamed("same")] }, DUPLICATED],
	["a query and a command of one name", "dupes", { commands: [commandNamed("same")], queries: [queryNamed("same")] }, DUPLICATED],
	["duplicate streams", "dupes", { streams: [streamNamed("same"), streamNamed("same")] }, DUPLICATED],
	["a query named $changes", "notes", { queries: [queryNamed("$changes")] }, RESERVED],
	["a command named $changes", "notes", { commands: [commandNamed("$changes")] }, RESERVED],
	["a stream named $changes", "notes", { streams: [streamNamed("$changes")] }, RESERVED],
	[
		"a member policy reading a collection",
		"workspaces",
		{ queries: [{ ...queryNamed("all"), readsCollections: [collection("workspaces", Schema.Int)] }] },
		"Collection reads require a permission policy on query workspaces.all; use permissionReadPolicy instead of a member policy",
	],
])("the server refuses %s in the words that repair it", (_case, name, operations, message) => {
	expect(() => validated(name, operations)).toThrow(new Error(message));
});

it("the server accepts a query named $changesExtra", () => {
	expect(validated("notes", { queries: [queryNamed("$changesExtra")] })).toBeUndefined();
});
