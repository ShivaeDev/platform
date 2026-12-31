import { it } from "@effect/vitest";
import { Effect } from "effect";
import { Component } from "effect/ui";
import { HtmlPlay, HtmlScene } from "effect/ui/html/testing";
import { Story, TestHost } from "effect/ui/testing";
import { CreateMessage } from "#effectui/NotesPage.ts";
import { add, CreateNote, NoteCreate, title } from "./parts.ts";
import { shown } from "./shown.ts";
const done = (note: { readonly title: string }) => CreateMessage.SucceededCreateNote(note);
const Create = NoteCreate.pipe(
	Component.provide(CreateNote.toLayer(Effect.succeed((note: { readonly title: string }) => Effect.succeed(done(note))))),
);
const kinds = {
	story: Effect.scoped(
		Effect.map(Story.make(NoteCreate, {}), (s) =>
			s
				.send(CreateMessage.ChangedTitle({ value: "a" }))
				.send(CreateMessage.SubmittedForm())
				.resolve(CreateNote, done({ title: "a" })),
		),
	),
	scene: Effect.scoped(
		Effect.map(HtmlScene.make(NoteCreate, {}), (s) =>
			s
				.type(title, "a")
				.click(add)
				.resolve(CreateNote, done({ title: "a" })),
		),
	),
	play: Effect.scoped(
		Effect.gen(function* () {
			const p = yield* HtmlPlay.make(Create, {});
			yield* p.type(title, "a");
			yield* p.click(add);
			yield* p.expect(title).toHaveValue("");
		}),
	).pipe(Effect.provide(TestHost.layer())),
};
it.effect(
	"speed",
	() =>
		Effect.gen(function* () {
			const out: Record<string, string> = {};
			for (const [name, one] of Object.entries(kinds)) {
				for (let i = 0; i < 100; i++) yield* one as Effect.Effect<unknown, unknown>;
				const start = performance.now();
				for (let i = 0; i < 500; i++) yield* one as Effect.Effect<unknown, unknown>;
				out[name] = ((performance.now() - start) / 500).toFixed(3) + " ms";
			}
			shown("speed", out);
		}) as never,
	60000,
);
