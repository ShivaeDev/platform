import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { moments } from "#test/moments/moments.ts";
import { throughJson } from "#test/moments/throughJson.ts";
import { fromKept, toKept } from "#ui/drafts/kept.ts";
import { planOf } from "#ui/schema/planOf.ts";
import { receivedRow } from "#ui/state/receiving.ts";
import { addedRow, removedRow } from "#ui/state/rowEdits.ts";
import { save } from "#ui/state/saving.ts";
import { typed } from "#ui/state/typed.ts";

function write(path: string, value: unknown) {
	return { also: {}, at: null, path, value };
}

moments.it("a check of the whole command finds the row that it means after the ones above it are gone", [], function* ({ opens }) {
	const Parts = Schema.Array(Schema.Struct({ text: Schema.String }));
	const Steps = Schema.Struct({ steps: Schema.Array(Schema.Struct({ parts: Parts })) }).check(
		Schema.makeFilter(({ steps }) =>
			steps[1]?.parts[0]?.text === "bad" ? { issue: "Not this", path: ["steps", 1, "parts", 0, "text"] } : undefined,
		),
	);
	const parts = [{ text: "a" }, { text: "b" }];
	const { props, rules, state } = yield* opens(Steps, { steps: [{ parts }, { parts }, { parts }] });
	const above = removedRow(rules, state, props, { key: "0", path: "steps" });
	const first = removedRow(rules, above, props, { key: "0", path: "steps.2.parts" });
	expect(rules.reading(typed(rules, first, props, write("steps.2.parts.1.text", "bad")), props).wrong).toStrictEqual({
		"steps.2.parts.1.text": "Not this",
	});
});

moments.it("a draft from before the rows got one more field keeps what was typed, and asks for the new field", [], function* ({ opens }) {
	const Before = Schema.Struct({ lines: Schema.Array(Schema.Struct({ at: Schema.Date, text: Schema.String })) });
	const After = Schema.Struct({
		lines: Schema.Array(Schema.Struct({ at: Schema.Date, colour: Schema.Literals(["red", "blue"]), text: Schema.String })),
	});
	const at = new Date(0);
	const { props, rules, state } = yield* opens(Before, { lines: [{ at, text: "a" }] });
	const added = typed(rules, addedRow(rules, state, props, "lines"), props, write("lines.+1.text", "new"));
	const kept = throughJson(toKept(rules.plan, added.typed));
	const later = yield* opens(After, { lines: [{ at, colour: "red", text: "a" }] });
	const { drafts, wrong } = later.rules.reading({ ...later.state, typed: fromKept(planOf(After.ast), kept) }, later.props);
	expect(drafts["lines.+1.text"]).toBe("new");
	expect(drafts["lines.0.at"]).toStrictEqual(at);
	expect(wrong["lines.0.colour"]).toBe("Pick one");
});

moments.it(
	"where a row may hold a secret, nothing of the list is kept, and no text is left that would show up in another row",
	[],
	function* ({ opens }) {
		const { props, rules, state } = yield* opens(Schema.Struct({ doors: Schema.Array(Schema.Struct({ name: Schema.String, pin: Schema.String })) }), {
			doors: [],
		});
		const next = typed(rules, addedRow(rules, state, props, "doors"), props, write("doors.+1.name", "Front"));
		expect(toKept(rules.plan, next.typed)).toStrictEqual({});
	},
);

moments.it("the rows that a list begins with each have an id of their own", [], function* ({ opens }) {
	const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
	const { props, rules, state } = yield* opens(Schema.Struct({ dates: Schema.Array(Schema.Struct({ id: Id })).check(Schema.isMinLength(2)) }), {});
	const ids = Object.entries(rules.reading(state, props).drafts).flatMap(([path, draft]) => (path.endsWith(".id") ? [draft] : []));
	expect([...new Set(ids)]).toStrictEqual(ids);
	expect(ids).toStrictEqual([expect.any(String), expect.any(String)]);
});

moments.it(
	"the server counts the rows that it got, so its answer finds the row also when one above it went during the save",
	[],
	function* ({ opens }) {
		const Lines = Schema.Struct({ lines: Schema.Array(Schema.Struct({ text: Schema.String })) });
		const { props, rules, state } = yield* opens(Lines, { lines: [{ text: "a" }, { text: "b" }, { text: "c" }] });
		const { state: saving } = save(rules, typed(rules, state, props, write("lines.1.text", "x")), props, false);
		const later = removedRow(rules, saving, props, { key: "0", path: "lines" });
		expect(rules.keyedAsSent(later, props, "lines.1.text")).toBe("lines.1.text");
	},
);

moments.it("text that the schema refuses stays when a newer record comes, also where the old one held nothing", [], function* ({ opens }) {
	const { props, rules, state } = yield* opens(Schema.Struct({ lines: Schema.Array(Schema.Struct({ count: Schema.Int })) }), {
		lines: [{ count: null }],
	});
	const half = typed(rules, state, props, write("lines.0.count", "1x"));
	const later = receivedRow(rules, half, props, props.row);
	expect(rules.reading(later, props).drafts["lines.0.count"]).toBe("1x");
});
