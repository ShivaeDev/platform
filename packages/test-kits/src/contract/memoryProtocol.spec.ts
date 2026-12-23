import { expect } from "vitest";
import { memoryGroups } from "#test/memoryGroups.ts";

memoryGroups.it(
	"a group whose RPC shows a field that it also hides is refused in memory with the host's startup message",
	[],
	function* ({ readSets }) {
		const answer = yield* readSets();

		expect(answer).toBe(
			'refused: Sensitive field "reps" in schema Sets.read.success.logged.reps conflicts with public field in schema Sets.read.success.best.reps; RPC diagnostics cannot distinguish these fields. Use distinct field names or mark both fields sensitive.',
		);
	},
);

memoryGroups.it(
	"a group with a shown and hidden field is served in memory once the spec lists the field as a sensitive key",
	[],
	function* ({ readSets }) {
		const answer = yield* readSets(["reps"]);

		expect(answer).toStrictEqual({ best: { reps: 12 }, logged: { reps: 8 } });
	},
);

memoryGroups.it(
	"a module whose rejection hides reps while its generated success names reps is served in memory and answers its handler's sets",
	[],
	function* ({ readModuleSets }) {
		const answer = yield* readModuleSets();

		expect(answer).toStrictEqual({ best: { reps: 12 }, logged: { reps: 8 } });
	},
);
