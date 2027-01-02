import { Context, Effect, type Layer, Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { Component, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { form } from "#ui/form.ts";
import { formLayer } from "#ui/formLayer.ts";
import { from } from "#ui/from.ts";

const Book = Schema.Struct({
	id: Schema.String.pipe(Schema.withConstructorDefault(Effect.sync(() => crypto.randomUUID()))),
	room: Schema.NullOr(Schema.String),
	title: Schema.NonEmptyString,
});

export class Library extends Context.Service<Library, { readonly add: (book: typeof Book.Type) => Effect.Effect<void, unknown> }>()(
	"@shivaedev/form/test/Library",
) {}

const addBook = { name: "addBook", payload: Book, run: (book: typeof Book.Type) => Library.use(({ add }) => add(book)) };

const Message = UiSchema.TaggedEnum({ Left: {}, SignedIn: { person: Schema.String }, SignedOut: {} });
const Model = Schema.Struct({ person: Schema.NullOr(Schema.String), writes: Schema.Boolean });

type Rooms = Atom.Atom<AsyncResult.AsyncResult<readonly string[], unknown>>;

// An app with a service of its own, where people sign in and out, and with nothing of Platform but the form.
export function shelf(library: Layer.Layer<Library>, rooms: Rooms) {
	const AddBook = form(addBook, (book, { rest, save }) => [
		rest({
			room: book.room(
				"Room",
				from(rooms, (names) => names.map((name) => [name, name])),
			),
		}),
		save("Add book"),
	]);
	const Shelf = Html.component({ message: Message, model: Model, name: "Shelf" }).make({
		init: () => ({ person: "ada", writes: true }),
		update: {
			Left: ($) => $.set({ ...$.model, writes: false }),
			SignedIn: ($, { person }) => $.set({ ...$.model, person }),
			SignedOut: ($) => $.set({ ...$.model, person: null }),
		},
		view: (h, { person, writes }) =>
			h.main(
				person === null
					? h.button("Sign in as bob").on("click", Message.SignedIn({ person: "bob" }))
					: h.button("Sign out").on("click", Message.SignedOut()),
				h.button("Close the form").on("click", Message.Left()),
				person !== null && writes && AddBook(h, { says: "Added" }),
			),
	});

	return Component.provide(Component.provide(Shelf, library), {
		key: (_, { person }) => person,
		layer: (person) => formLayer({ person }),
	});
}
