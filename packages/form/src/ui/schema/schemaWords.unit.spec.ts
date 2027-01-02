import { Schema } from "effect";
import { expect, it } from "vitest";
import { brandOf, withBrands } from "#ui/schema/brands.ts";
import { planOf } from "#ui/schema/planOf.ts";
import { oneOf, saysUnit, wordsFrom } from "#ui/schema/wordsFrom.ts";

const Id = Schema.String.pipe(Schema.brand("ClientId"));

it("finds a brand through everything that may stand around it", () => {
	const around = [
		Id.annotate({ title: "Client" }),
		Id.check(Schema.isNonEmpty()),
		Schema.optional(Schema.NullOr(Id)),
		Schema.optionalKey(Id),
		Schema.UndefinedOr(Id),
		Schema.NullOr(Id).annotate({ title: "Client" }),
		Schema.NonEmptyArray(Id),
		Schema.NullOr(Schema.Array(Id)),
		Schema.String.pipe(Schema.decodeTo(Id)),
	];
	expect(around.map(brandOf).filter((brand) => brand !== "ClientId")).toStrictEqual([]);
});

it("finds it in the cases of a union, also of one that may be missing", () => {
	const Cases = Schema.Union([
		Schema.Struct({ kind: Schema.Literal("one"), who: Id }),
		Schema.Struct({ kind: Schema.Literal("two"), whom: Schema.NullOr(Id) }),
	]);
	const Payload = Schema.Struct({
		maybe: Schema.NullOr(Cases),
		rows: Schema.Array(Cases),
		tagged: Schema.TaggedUnion({ A: { who: Id }, B: { whom: Id } }),
	});
	const found = JSON.stringify(withBrands(planOf(Payload.ast), Payload), (_, value) => (value instanceof Map ? [...value] : value));
	expect(found.match(/"brand":"ClientId"/gu)).toHaveLength(6);
});

it("reads a name as words", () => {
	expect(["restSeconds", "clientId", "userIDs", "photoURL", "größeCm", "foodIdeas", "paid"].map((name) => wordsFrom(name))).toStrictEqual([
		"Rest seconds",
		"Client",
		"User IDs",
		"Photo URL",
		"Größe cm",
		"Food ideas",
		"Paid",
	]);
});

it("says a unit once, also where the name writes it out", () => {
	expect([wordsFrom("proteinGrams", "g"), wordsFrom("goalMl", "mL"), wordsFrom("grams", "g"), wordsFrom("grams", "kcal")]).toStrictEqual([
		"Protein",
		"Goal",
		"Grams",
		"Grams",
	]);
	expect([saysUnit("Grams", "g"), saysUnit("How many minutes?", "minutes"), saysUnit("Duration", "minutes")]).toStrictEqual([true, true, false]);
});

it("offers the keys that a number needs on a phone", () => {
	const fields = {
		change: Schema.Int,
		kilos: Schema.Number.check(Schema.isGreaterThanOrEqualTo(0)),
		sets: Schema.Int.check(Schema.isGreaterThan(0)),
	};
	const keys = planOf(Schema.Struct(fields).ast).map(([name, plan]) => [name, "attrs" in plan && plan.attrs.inputmode]);
	expect(Object.fromEntries(keys)).toStrictEqual({ change: "text", kilos: "decimal", sets: "numeric" });
});

it("calls one of several by their name", () => {
	expect(["Entries", "Movies", "Boxes", "Exercises", "Status", "Series"].map(oneOf)).toStrictEqual([
		"Entry",
		"Movie",
		"Box",
		"Exercise",
		"Status",
		"Series",
	]);
});
