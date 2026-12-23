import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { declarationStory } from "#test/declarationStory.ts";

const DUPLICATED = "Operation names must be unique; duplicated: same";
const RESERVED = "Operation name $changes is reserved for the built-in changes stream on contract notes";

declarationStory.it(
	"the server refuses a duplicate name, the reserved $changes name and a member policy reading a collection in the words that repair them, and lets a near miss of $changes through",
	[],
	function* ({ validate }) {
		yield* outcomes([
			["duplicate queries", () => validate("duplicate queries"), DUPLICATED],
			["duplicate query and command", () => validate("duplicate query and command"), DUPLICATED],
			["duplicate streams", () => validate("duplicate streams"), DUPLICATED],
			["reserved query", () => validate("reserved query"), RESERVED],
			["reserved command", () => validate("reserved command"), RESERVED],
			["reserved stream", () => validate("reserved stream"), RESERVED],
			["a query named $changesExtra", () => validate("a query named $changesExtra"), "validated"],
			[
				"a member policy reading a collection",
				() => validate("a member policy reading a collection"),
				"Collection reads require a permission policy on query workspaces.all; use permissionReadPolicy instead of a member policy",
			],
		]);
	},
);
