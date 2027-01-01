import type { Effect } from "effect";
import { Schema } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { type Router, UiSchema, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import { AtComputer } from "#ui/AtComputer.ts";
import { asResult } from "#ui/asResult.ts";
import type { GoTo } from "#ui/GoTo.ts";
import { page } from "#ui/page.ts";
import { part } from "#ui/part.ts";
import { send } from "#ui/send.ts";

class NoteLocked extends Schema.TaggedError<NoteLocked>()("NoteLocked", { message: Schema.String, owner: Schema.String }) {}
declare const note: (id: number) => Atom.Atom<AsyncResult.AsyncResult<{ readonly title: string }, NoteLocked>>;
declare const count: Atom.Atom<AsyncResult.AsyncResult<number>>;
declare const lock: { readonly name: string; readonly run: (input: { readonly id: number }) => Effect.Effect<boolean, NoteLocked> };

const NoteCard = part("NoteCard", {
	props: { noteId: Schema.Int },
	queries: ({ noteId }) => ({ note: note(noteId) }),
	rejections: { NoteLocked: ({ owner }) => `Ask ${owner}.` },
	view: (h, values) => h.h1(values.note.title, values.noteId.toFixed(0)),
});
export function placed(h: Html.H<never>) {
	return NoteCard(h, { key: "a", noteId: 1 });
}
export function without(h: Html.H<never>) {
	// @ts-expect-error Nothing says which note.
	return NoteCard(h);
}
part("A", { queries: () => ({ note: note(1) }), view: (h, values) => h.h1(values.note.title) });
// @ts-expect-error Nothing could ever be picked.
part("B", { state: { picked: null }, view: (h, { picked }) => h.h1(picked) });
// @ts-expect-error Nothing could ever be put there.
part("C", { state: { picked: [] }, view: (h) => h.h1("") });
// @ts-expect-error The view has a set of its own.
part("D", { state: { set: 1 }, view: (h) => h.h1("") });
// @ts-expect-error Two things are called count.
part("E", { queries: () => ({ count }), state: { count: 1 }, view: (h) => h.h1("") });
// @ts-expect-error There is no such field.
part("F", { state: { all: false }, view: (h, { set }) => h.button.on("click", set({ al: true })) });
// @ts-expect-error The field holds a boolean.
part("G", { state: { all: false }, view: (h, { set }) => h.button.on("click", set({ all: "yes" })) });
// @ts-expect-error The input has no such field.
part("H", { view: (h, { sending }) => h.p(sending(lock, { idd: 1 }) && "…") });
part("N", { queries: () => ({ computer: AtComputer }), view: (h, { computer }) => h.p((computer satisfies boolean) && "a") });
// @ts-expect-error The time that was read once stands still.
part("O", { queries: () => ({ time: 5 }), view: (h) => h.h1("") });
part("K", { view: (h, { coming }) => coming(lock).map(({ id }) => h.p(id.toFixed(0))) });
// @ts-expect-error The input has no such field.
part("L", { view: (h, { coming }) => coming(lock).map(({ idd }) => h.p(`${idd}`)) });
// @ts-expect-error The view has a coming of its own.
part("M", { state: { coming: 1 }, view: (h) => h.h1("") });
// @ts-expect-error A contract is sent with runs, where the page can tell who may.
part("I", { view: (h, { set }) => h.button.on("click", set({}, send(lock, { id: 1 }))) });
// @ts-expect-error A rejection has words, and the error's own need no mention.
export const worded = send(lock, { id: 1 }, { rejections: { NoteLocked: "message" } });
// @ts-expect-error The command cannot be refused like this.
export const unknown = send(lock, { id: 1 }, { rejections: { NoteLokced: () => "It is locked." } });
export const locks = send(lock, { id: 1 });
page("/a", { queries: () => ({ note: note(1) }), state: { all: false }, title: "a", view: (h, { all }) => h.p(`${all}`), who: "signedIn" });
// @ts-expect-error Two things are called count.
page("/b", { queries: () => ({ count }), state: { count: 1 }, title: "a", view: (h) => h.p(""), who: "signedIn" });
// @ts-expect-error Nothing could ever be picked.
page("/c", { state: { picked: null }, title: "a", view: (h) => h.p(""), who: "signedIn" });
part("J", { starts: () => [send(lock, { id: 1 }), send(lock, { id: 2 }, { silent: true })], view: () => null });

const Told = UiSchema.TaggedEnum({ Picked: { title: Schema.String } });
const Picker = part("Picker", {
	events: Told,
	queries: () => ({ count }),
	view: (h, values) => {
		expectTypeOf(values.count).toEqualTypeOf<number>();
		return h.button.on("click", Told.Picked({ title: `${values.count}` }));
	},
});
export function picking(h: Html.H<string>) {
	return Picker(h, { onEmit: { Picked: ({ title }) => title } });
}
export function deaf(h: Html.H<string>) {
	// @ts-expect-error Nobody takes what the view tells.
	return Picker(h);
}

part("K", {
	queries: () => ({ note: asResult(note(1)) }),
	view: (h, values) => h.p(AsyncResult.getOrElse(values.note, () => ({ title: "Not yet" })).title),
});

const Alone = part("Alone", { view: (h) => h.p("") });
export function alone(h: Html.H<never>): View.Content<never, AtomRegistry.AtomRegistry | GoTo | Router.Services> {
	return Alone(h);
}
