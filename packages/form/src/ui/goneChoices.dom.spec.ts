import { Effect, Schema } from "effect";
import { expect } from "vitest";
import { ClientId, studioForm } from "#test/apps/studio.ts";
import { forms, shows } from "#test/page/formStory.ts";

const Id = Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID())));
const Visit = Schema.Struct({ clientId: ClientId, id: Id, note: Schema.String });
const archived = shows((server) => {
	const Form = studioForm(server.saves(Visit));
	return (h) => Form(h, { clientId: ClientId.make("gone"), id: "1", note: "" });
});
forms.it("a client who is archived by now is told and kept until she picks another", [archived], function* ({ got, picks, presses, text, types }) {
	expect(text()).toContain("no longer offered");
	yield* types("Note (optional)", "x");
	yield* presses("Save");
	yield* picks("Bea");
	expect(text()).not.toContain("no longer offered");
	yield* presses("Save");
	expect(got()).toMatchObject([
		{ clientId: "gone", note: "x" },
		{ clientId: "bea", note: "x" },
	]);
});
