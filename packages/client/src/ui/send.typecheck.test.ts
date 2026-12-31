import type { Effect } from "effect";
import { Schema } from "effect";
import { fieldRejection } from "@shivaedev/contract/rejection.ts";
import { send } from "#ui/send.ts";
import { sends } from "#ui/sends.ts";

const Fields = Schema.Struct({ page: Schema.Number });
class PageBeyondEnd extends Schema.TaggedError<PageBeyondEnd>()("PageBeyondEnd", fieldRejection(Fields)) {}
class BookLent extends Schema.TaggedError<BookLent>()("BookLent", { message: Schema.String }) {}

interface Command<E> {
	readonly name: string;
	readonly run: (input: { readonly page: number }) => Effect.Effect<void, E>;
}
declare const turn: Command<PageBeyondEnd>;
declare const lend: Command<BookLent | PageBeyondEnd>;

send(turn, { page: 1 });
sends(turn);
send(lend, { page: 1 }, { failures: { BookLent: "message" } });
// @ts-expect-error Nothing says what a lent book shows.
send(lend, { page: 1 });
// @ts-expect-error Nothing says what a lent book shows.
sends(lend);
