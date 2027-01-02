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
form(asks({ x: Schema.NonEmptyArray(Line) }), ({ x }, { save }) => [save(), x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.UniqueArray(Line) }), ({ x }, { save }) => [save(), x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.optionalKey(Schema.Array(Line)) }), ({ x }, { save }) => [save(), x("X", "Y", ({ text }) => text("T"))]);
form(asks({ x: Schema.NullOr(Gift) }), ({ x }, { save }) => [save(), x("X", ({ text }) => text("T"))]);
form(asks({ x: Schema.Array(Schema.Union([Gift])) }), ({ x }, { save }) => [save(), x("X", "Y", { gift: ["Gift", ({ text }) => text("T")] })]);
const maybe = asks({ x: Schema.optional(Schema.Union([Gift, Loan])) });
form(maybe, ({ x }, { save }) => [
	save(),
	x("X", { gift: ["Gift", ({ text }) => text("T")], loan: ["Loan", ({ days }) => days("D")], null: "None" }),
]);
form(maybe, ({ x }, { save }) => [save(), x("X", { gift: ["Gift", ({ text }) => text("T")], loan: ["Loan", ({ days }) => days("D")] })]);
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }, { save }) => [save(), x("X", [[null, "None"], ...["a"].map((id) => [id, id] as const)])]);
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }, { save }) => [
	save(),
	x(
		"X",
		["a"].map((id) => [id, id]),
	),
]);
form(asks({ x: Schema.NullOr(Schema.Boolean) }), ({ x }, { save }) => [save(), x("X")]);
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
form(asks({ x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ x }, { save }) => [
	save(),
	x("X", "Y", { gift: ["Gift", ({ text }) => text("T")], rest: "Rest" }),
]);
form(asks({ x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ x }, { save }) => [save(), x("X", "Y", { gift: "Gift", rest: "Rest" })]);
const Key = Schema.Struct({ kind: Schema.Literal("key"), secret: Schema.Redacted(Schema.String) });
// @ts-expect-error a case that holds what does not draw itself is more than its word
form(asks({ x: Schema.Union([Key, Gift]) }), ({ x }) => [x("X", { gift: "Gift", key: "Key" })]);
// @ts-expect-error a word for none alone names no choices
form(asks({ x: Schema.NullOr(Schema.String) }), ({ x }) => [x("X", { null: "None" })]);
const given = casesOf(Schema.Union([Rest, Gift]), { gift: ["Gift", ({ text }) => text("T")], rest: "Rest" });
form(asks({ one: Schema.Union([Rest, Gift]), x: Schema.Array(Schema.Union([Rest, Gift])) }), ({ one, x }, { save }) => [
	save(),
	one("One", given),
	x("X", "Y", given),
]);
