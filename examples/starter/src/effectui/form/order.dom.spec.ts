import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";
import { TestHost } from "effect/ui/testing";
import { form } from "#effectui/form/form.ts";
import { button, checkbox, opened, saving } from "#effectui/form/opened.ts";

it.effect("several picks go out in the order of the schema's literals, text or number", () =>
	Effect.gen(function* () {
		const Sizes = Schema.Struct({ sizes: Schema.Array(Schema.Literals(["2", "1"])) });
		const { command, saved } = saving(Sizes, (input) => input);
		const Form = form(command, (shirt, { save }) => [shirt.sizes("Sizes", { 1: "One", 2: "Two" }), save("Save")]);
		const play = yield* opened((h) => Form(h, {}));
		yield* play.click(checkbox("One"));
		yield* play.click(checkbox("Two"));
		yield* play.click(button("Save"));
		expect(saved).toEqual([{ sizes: ["2", "1"] }]);
	}).pipe(Effect.scoped, Effect.provide(TestHost.layer({ flush: "queued" }))),
);
