import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { cloneReaders, readsOwnClone } from "#test/cloneReaders.ts";

cloneReaders.it(
	"a committed write refreshes the reader of its own clone and nobody else",
	[readsOwnClone("alice"), readsOwnClone("bob")],
	function* ({ nextItems, refreshes, writeBeside }) {
		yield* outcomes([
			["alice's first items", () => nextItems("alice"), ["seed"]],
			["bob's first items", () => nextItems("bob"), ["seed"]],
		]);

		yield* writeBeside("alice", "changed");

		yield* outcomes([
			["alice's next items", () => nextItems("alice"), ["changed"]],
			["alice's refreshes", () => refreshes("alice"), 1],
			["bob's refreshes", () => refreshes("bob"), 0],
		]);
	},
);
