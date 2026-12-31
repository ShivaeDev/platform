import { Schema } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import { expectTypeOf } from "vitest";
import { signedIn } from "#ui/pages.ts";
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

export const page = signedIn(NotePage, ({ params }: { readonly params: { readonly noteId: number } }) => params);

// @ts-expect-error The page needs to know which note.
export const withoutNote = signedIn(NotePage);
