import { Context, Effect, Schema } from "effect";
import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { command, query } from "@shivaedev/contract/operation.ts";
import { type DelegationRule, delegatedSubject, Subject, selfSubject } from "@shivaedev/identity/subject.ts";
import { Note, NoteDraft, NoteStore } from "#test/notes/Store.ts";

export class NotYourClient extends Schema.TaggedError<NotYourClient>()("NotYourClient", { client: Schema.String }) {}

const coaching = delegatedSubject({
	deny: (client) => new NotYourClient({ client }),
	refusal: NotYourClient,
	service: "@shivaedev/react/test/Coaching",
});
export const Coaching = Context.Service<typeof coaching.service, DelegationRule<NotYourClient>>(coaching.service);

const Entries = query("entries", {
	*run() {
		const { id } = yield* Subject;
		return yield* (yield* NoteStore).list(id);
	},
});

const Write = command("write", {
	payload: { title: NoteDraft.fields.title },
	*run({ title }) {
		const { id: owner } = yield* Subject;
		return yield* Effect.orDie((yield* NoteStore).add({ items: [], notebook: "Home", owner, text: "", title }));
	},
});

// What somebody noted, which their coach may read and add to.
export const Diary = defineModule({
	name: "diary",
	operations: [Entries, Write],
	subject: coaching,
	wire: { entries: { rejections: {}, success: Schema.Array(Note) }, write: { rejections: {}, success: Note } },
});

const Name = query("name", {
	*run() {
		const { id }: { readonly id: string } = yield* Subject;
		return id;
	},
});

export const Me = defineModule({
	name: "me",
	operations: [Name],
	subject: selfSubject,
	wire: { name: { rejections: {}, success: Schema.String } },
});
