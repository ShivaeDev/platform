import { Effect, Schema } from "effect";
import { casesOf } from "#ui/casesOf.ts";
import { form } from "#ui/form.ts";

function asks<F extends Schema.Struct.Fields>(fields: F) {
	return { name: "ask", payload: Schema.Struct(fields), run: () => Effect.void };
}
const Line = Schema.Struct({ text: Schema.String });
const Gift = Schema.Struct({ kind: Schema.Literal("gift"), text: Schema.String });
const Loan = Schema.Struct({ days: Schema.Int, kind: Schema.Literal("loan") });
class Made extends Schema.Class<Made>("Made")({ text: Schema.String }) {}
interface Tree {
	readonly kids: readonly Tree[];
}
const Tree = Schema.Struct({ kids: Schema.Array(Schema.suspend((): Schema.Codec<Tree> => Tree)) });

// What the types let through is drawn, and what is drawn by nothing does not compile.
form(asks({ x: Schema.NonEmptyArray(Line) }), ({ x }) => [x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.UniqueArray(Line) }), ({ x }) => [x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.optionalKey(Schema.Array(Line)) }), ({ x }) => [x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.NullOr(Gift) }), ({ x }) => [x("X", ({ text }) => text("T"))]);
form(asks({ x: Schema.Array(Schema.Union([Gift])) }), ({ x }) => [x("X", "Y", { gift: ["Gift", ({ text }) => text("T")] })]);
const maybe = asks({ x: Schema.optional(Schema.Union([Gift, Loan])) });
form(maybe, ({ x }) => [x("X", { gift: ["Gift", ({ text }) => text("T")], loan: ["Loan", ({ days }) => days("D")], null: "None" })]);
// @ts-expect-error no word for none of them
form(maybe, ({ x }) => [x("X", { gift: ["Gift", ({ text }) => text("T")], loan: ["Loan", ({ days }) => days("D")] })]);
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }) => [x("X", [[null, "None"], ...["a"].map((id) => [id, id] as const)])]);
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }) => [
	x(
		// @ts-expect-error no way back to none
		"X",
		["a"].map((id) => [id, id]),
	),
]);
// @ts-expect-error a box to tick has no third state
form(asks({ x: Schema.NullOr(Schema.Boolean) }), ({ x }) => [x("X")]);
// @ts-expect-error a tree has no end
form(asks({ x: Tree }), ({ x }) => [x.kids("X")]);
// @ts-expect-error an instance of a class is made by nobody here
form(asks({ x: Schema.Array(Made) }), ({ x }) => [x("X")]);
// @ts-expect-error a tuple is no record
form(asks({ x: Schema.Array(Schema.Tuple([Schema.String])) }), ({ x }) => [x("X")]);
// @ts-expect-error a record has no fields of its own
form(asks({ x: Schema.Record(Schema.String, Line) }), ({ x }) => [x("X")]);
// @ts-expect-error nothing tells these two apart
form(asks({ x: Schema.Array(Schema.Union([Line, Loan])) }), ({ x }) => [x("X")]);
const Rest = Schema.Struct({ id: Schema.String.pipe(Schema.withConstructorDefault(Effect.succeed("a"))), kind: Schema.Literal("rest") });
form(asks({ x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ x }) => [x("X", "Y", { gift: ["Gift", ({ text }) => text("T")], rest: "Rest" })]);
// @ts-expect-error a case that asks for something is more than its word
form(asks({ x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ x }) => [x("X", "Y", { gift: "Gift", rest: "Rest" })]);
// @ts-expect-error a word for none alone names no choices
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }) => [x("X", { null: "None" })]);
const given = casesOf(Schema.Union([Rest, Gift]), { gift: ["Gift", ({ text }) => text("T")], rest: "Rest" });
form(asks({ one: Schema.Union([Rest, Gift]), x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ one, x }) => [one("One", given), x("X", "Y", given)]);
