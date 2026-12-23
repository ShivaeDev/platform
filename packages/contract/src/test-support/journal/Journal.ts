import { Context, Effect, Layer, Schema, Stream } from "effect";
import { SqlClient } from "effect/sql";
import { collection } from "@shivaedev/changes/keys.ts";
import { type DelegationRule, delegatedSubject, Subject } from "@shivaedev/identity/subject.ts";
import { contract } from "#contract.ts";
import { command, query, stream } from "#operation.ts";

export class NotYourClient extends Schema.TaggedError<NotYourClient>()("NotYourClient", { account: Schema.String }) {}

const coaching = delegatedSubject({
	deny: (account) => new NotYourClient({ account }),
	refusal: NotYourClient,
	service: "@shivaedev/contract/test/journal/Coaching",
});
const Coaching = Context.Service<typeof coaching.service, DelegationRule<NotYourClient>>(coaching.service);

// An entry cannot name its account in its reads, so every open journal reruns on any entry and must keep whose it is.
const journals = collection("journals", Schema.Number);

export const Journal = contract("journal", {
	commands: [command("write", { invalidates: () => [journals.list], payload: { entry: Schema.String }, success: Schema.Void })],
	queries: [query("entries", { readPolicy: () => Effect.succeed(true), reads: () => [journals.list], success: Schema.String })],
	streams: [stream("owner", { reads: () => [], success: Schema.String })],
	subject: coaching,
});

const entries = Effect.fnUntraced(function* () {
	const { id } = yield* Subject;
	const sql = yield* SqlClient.SqlClient;
	const rows = yield* Effect.orDie(sql<{ entry: string }>`select entry from journals where account = ${id} order by id`);
	return `${id}: ${rows.map(({ entry }) => entry).join(", ")}`;
});

export const journalHandlers = Journal.application
	.toLayer({
		"journal.entries": entries,
		"journal.owner": () => Stream.fromEffect(Effect.map(Subject, ({ id }) => id)),
		"journal.write": ({ entry }) =>
			Effect.gen(function* () {
				const { id } = yield* Subject;
				const sql = yield* SqlClient.SqlClient;
				yield* Effect.orDie(sql`insert into journals (account, entry) values (${id}, ${entry})`);
			}),
	})
	.pipe(Layer.provideMerge(Layer.succeed(Coaching, { allows: () => Effect.succeed(true) })));

export const createJournals = Effect.flatMap(
	SqlClient.SqlClient,
	(sql) => sql`create table journals (id integer generated always as identity primary key, account text not null, entry text not null)`,
);
