import { Context, Effect, Layer, Option, type Queue, type Scope } from "effect";
import * as Reactivity from "effect/reactivity/Reactivity";
import { SqlClient } from "effect/sql";
import type { SqlError } from "effect/sql/SqlError";
import { CommandPublication, CommandPublicationError, type CommandPublisher } from "@shivaedev/changes/commandPublication.ts";
import type { SyncToken } from "@shivaedev/changes/syncToken.ts";
import { listenForChanges } from "#listenForChanges.ts";
import { encodeKeys, encodeSync } from "#notifyPayload.ts";
import { BeforeCommit, CommittedSink, invalidateOnCommit, transact } from "#transact.ts";

export interface PostgresNotification {
	readonly payload: string;
}

export interface PostgresChangeClient extends SqlClient.SqlClient {
	readonly listen: (channel: string) => Effect.Effect<Queue.Dequeue<PostgresNotification, SqlError>, SqlError, Scope.Scope>;
}

export interface PostgresChangesOptions {
	readonly channel: string;
	readonly client: PostgresChangeClient;
	readonly resync: Effect.Effect<void>;
	readonly synced: (token: SyncToken) => Effect.Effect<void>;
}

// The publisher's own notify transaction sends this payload after its keys, so a sync token never overtakes them.
const TrailingNotification = Context.Reference<string | undefined>("@shivaedev/sql/TrailingNotification", { defaultValue: () => undefined });

export function postgresChanges(options: PostgresChangesOptions) {
	return Layer.effectContext(
		Effect.gen(function* () {
			yield* listenForChanges(options);
			const notify = Effect.fn("Sql.notify")(function* (keys: readonly unknown[]) {
				const sql = yield* SqlClient.SqlClient;
				if (sql.transactionService !== options.client.transactionService) {
					return;
				}
				const payloads = yield* encodeKeys(keys);
				const trailing = yield* TrailingNotification;
				const sent = trailing === undefined ? payloads : [...payloads, trailing];
				yield* sql.batch(sent.map((payload) => sql`select pg_notify(${options.channel}, ${payload})`));
			});
			function committed(keys: readonly unknown[]) {
				return Effect.flatMap(SqlClient.SqlClient, (sql) =>
					sql.transactionService === options.client.transactionService ? Effect.void : Reactivity.invalidate(keys),
				);
			}
			// An enclosing transaction sends the keys at its own commit, so the token waits for that commit.
			function sendToken(token: string, enclosed: boolean) {
				const send = Effect.asVoid(options.client`select pg_notify(${options.channel}, ${token})`);
				return enclosed
					? options.client.afterCommit(Effect.ignore(send, { log: "Error", message: "PostgreSQL sync token failed after its commit" }))
					: send;
			}
			const publish = Effect.fn("Sql.publish")(function* (keys: readonly unknown[], sync?: SyncToken) {
				const token = sync === undefined ? undefined : encodeSync({ sync });
				const enclosed = Option.isSome(yield* Effect.serviceOption(options.client.transactionService));
				const riding = keys.length > 0 && !enclosed ? token : undefined;
				if (keys.length > 0) {
					yield* invalidateOnCommit(keys).pipe(transact(), Effect.provideService(TrailingNotification, riding));
				}
				if (token !== undefined && riding === undefined) {
					yield* sendToken(token, enclosed);
				}
			});
			const publication: CommandPublisher = {
				publish: (keys, sync) =>
					publish(keys, sync).pipe(
						Effect.provideService(SqlClient.SqlClient, options.client),
						Effect.catchCause((cause) => Effect.fail(new CommandPublicationError({ cause }))),
					),
			};
			return Context.make(BeforeCommit, notify).pipe(Context.add(CommittedSink, committed), Context.add(CommandPublication, publication));
		}),
	);
}
