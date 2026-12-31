import { Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";
import { expectTypeOf } from "vitest";
import type { ContractQuery } from "@shivaedev/contract/Bound.ts";
import type { PermissionCheck } from "@shivaedev/identity/permissionMiddleware.ts";
import { ReadLoans } from "#test/shelf/ReadLoans.ts";
import { page } from "#ui/page.ts";
import { queryView } from "#ui/queryView.ts";

class NoteLocked extends Schema.TaggedError<NoteLocked>()("NoteLocked", { message: Schema.String, owner: Schema.String }) {}

declare const note: (id: number) => Atom.Atom<AsyncResult.AsyncResult<{ readonly title: string }, NoteLocked>>;
declare const count: Atom.Atom<AsyncResult.AsyncResult<number>>;

const NotePage = queryView({
	failures: { NoteLocked: ({ owner }) => ({ message: `Ask ${owner}.` }) },
	name: "NotePage",
	queries: ({ noteId }: { readonly noteId: number }) => ({ count, note: note(noteId) }),
	title: "Note",
	view: (h, values) => {
		expectTypeOf(values.count).toEqualTypeOf<number>();
		return h.h1(values.note.title);
	},
});

// @ts-expect-error Nothing says what a locked note shows.
queryView({ name: "NotePage", queries: () => ({ note: note(1) }), view: (h, values) => h.h1(values.note.title) });

export const whole = page("/notes/:noteId", {
	params: { noteId: Schema.NumberFromString },
	title: "Note",
	view: (h, { params }) => NotePage(h, { props: params }),
	who: "signedIn",
});

// @ts-expect-error The view needs to know which note.
export const withoutNote = page("/note", { title: "Note", view: (h) => NotePage(h, {}), who: "signedIn" });

const Told = UiSchema.TaggedEnum({ Picked: { title: Schema.String } });
const Picker = queryView({
	events: Told,
	name: "Picker",
	queries: () => ({ count }),
	view: (h, values) => h.button.on("click", Told.Picked({ title: `${values.count}` })),
});
export function picking(h: Html.H<string>) {
	return Picker(h, { onEmit: { Picked: ({ title }) => title } });
}
export function deaf(h: Html.H<string>) {
	// @ts-expect-error Nobody takes what the view tells.
	return Picker(h, {});
}

declare const loans: ContractQuery<number, never, PermissionCheck<"loans.read", "own">>;
const Loans = queryView({ name: "Loans", queries: () => ({ loans }), view: (h, values) => h.p(`${values.loans}`) });
const LoansForSome = queryView({ name: "LoansForSome", queries: () => ({ count }), view: (h) => Loans(h, {}), who: ReadLoans });

export const forKeepers = page("/loans", { title: "Loans", view: (h) => Loans(h, {}), who: ReadLoans });
export const forSome = page("/desk", { title: "Desk", view: (h) => LoansForSome(h, {}), who: "signedIn" });
// @ts-expect-error The part reads what only the keepers of the loans may read.
export const forAll = page("/desk", { title: "Desk", view: (h) => Loans(h, {}), who: "signedIn" });
