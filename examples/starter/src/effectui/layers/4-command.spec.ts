import { expect, layer } from "@effect/vitest";
import { Context, Effect, Layer, Ref } from "effect";
import { CreateMessage } from "#effectui/NotesPage.ts";
import { CreateNote } from "./parts.ts";

class Saved extends Context.Service<Saved, Ref.Ref<readonly string[]>>()("test/Saved") {}
const Store = Layer.effect(Saved, Ref.make<readonly string[]>([]));
const Create = CreateNote.toLayer(
	Effect.map(
		Saved,
		(saved) =>
			({ title }: { readonly title: string }) =>
				title === "taken"
					? Effect.succeed(CreateMessage.FailedCreateNote({ message: "Already there" }))
					: Effect.as(
							Ref.update(saved, (all) => [...all, title]),
							CreateMessage.SucceededCreateNote({ title }),
						),
	),
);

layer(Create.pipe(Layer.provideMerge(Store)), { buildPerTest: true })("CreateNote", (it) => {
	it.effect("writes the note", () =>
		Effect.gen(function* () {
			expect(yield* CreateNote.make({ title: "Buy milk" }).effect).toEqual(CreateMessage.SucceededCreateNote({ title: "Buy milk" }));
			expect(yield* Ref.get(yield* Saved)).toEqual(["Buy milk"]);
		}),
	);
});
