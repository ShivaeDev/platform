import { Effect, Predicate, Schema, Stream } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type * as AtomRpc from "effect/reactivity/AtomRpc";
import * as Reactivity from "effect/reactivity/Reactivity";
import type { Rpc } from "effect/rpc";
import { isServerFailure } from "@shivaedev/errors/taxonomy.ts";
import { streamingClient, unaryClient } from "#adapters/erasedClient.ts";
import { arrivesFirst } from "#arrivesFirst.ts";
import type { RunOptions } from "#Bound.ts";
import { CommandRefused } from "#CommandRefused.ts";
import type { ActivityTracker } from "#clientActivities.ts";
import { commandPayload } from "#commandPayload.ts";
import { COMMAND_REFLECTED } from "#commandReflected.ts";
import { CommandSignal, untilReflected } from "#commandSignal.ts";
import { connectionOf } from "#connectionOf.ts";
import { liveQueries } from "#liveQueries.ts";
import { LIVE_SYNC } from "#liveSyncRpc.ts";
import type { CommandShape, QueryShape, StreamShape } from "#operation.ts";
import { rememberRequest } from "#queryRequest.ts";
import { type CommandObserver, reflectCommand } from "#reflectCommand.ts";
import { retainQuery } from "#retainQuery.ts";
import { storedForm } from "#storedQueries.ts";
import { withSubject } from "#subjectHeader.ts";

// `runtime.fn(api.save.run)` passes its function context as the second argument, so only an options object selects a subject.
export function runSubject(options: unknown): string | undefined {
	return typeof options === "object" && options !== null && "subject" in options && typeof options.subject === "string" ? options.subject : undefined;
}

function connected(client: object) {
	return Effect.flatMap(connectionOf(client), ({ wait }) => wait);
}

export function clientOperations(service: AtomRpc.AtomRpcClient<unknown, string, Rpc.Any>, activity: ActivityTracker) {
	const liveQuery = liveQueries(service, activity);
	const ordinaryClient = unaryClient(service);
	const streaming = streamingClient(service);
	const observed = Effect.gen(function* () {
		const signal = yield* CommandSignal;
		const reactivity = yield* Reactivity.Reactivity;
		return yield* Effect.sync(
			(): CommandObserver => ({
				pending: activity.reflecting,
				signal: (state) => {
					signal(state);
					if (state === "reflected") {
						reactivity.invalidateUnsafe([COMMAND_REFLECTED]);
					}
				},
			}),
		);
	});

	function boundQuery(contract: string, query: QueryShape, refusal: Schema.Top = Schema.Never) {
		const refused = Predicate.and(Schema.is(refusal), Predicate.not(isServerFailure));
		const tag = `${contract}.${query.name}`;
		const atoms = Atom.family(({ payload, subject }: { readonly payload: unknown; readonly subject: string | undefined }) => {
			const { result, status } = liveQuery(contract, query, payload, withSubject(undefined, subject));
			const tracked = retainQuery(ordinaryClient.runtime, activity.watch(result, status), storedForm(tag, query, payload, subject), refused);
			rememberRequest(tracked, { name: tag, payload, subject });
			return tracked;
		});
		return {
			name: tag,
			query: (payload: unknown, { subject }: RunOptions = {}) => atoms({ payload, subject }),
			run: (payload: unknown, options?: RunOptions | Atom.FnContext) =>
				ordinaryClient.use((client) => client(tag, payload, { headers: withSubject(undefined, runSubject(options)) })),
			runtime: ordinaryClient.runtime,
		};
	}

	function boundCommand(contract: string, command: CommandShape) {
		const tag = `${contract}.${command.name}`;
		function send(observer: CommandObserver, payload: unknown, subject: string | undefined) {
			return ordinaryClient.use((client) =>
				commandPayload(command, payload).pipe(
					Effect.tap(() => connected(client)),
					Effect.flatMap((validated) =>
						reflectCommand(client, observer, (options) => client(tag, validated, { headers: withSubject(options?.headers, subject) })),
					),
				),
			);
		}
		return {
			name: tag,
			payload: command.payload,
			run: (payload: unknown, options?: RunOptions | Atom.FnContext) =>
				arrivesFirst(payload).pipe(
					Effect.andThen(Effect.flatMap(observed, (observer) => send(observer, payload, runSubject(options)))),
					Effect.tapError((error) => Effect.flatMap(CommandRefused, (heard) => heard(error))),
				),
			runtime: ordinaryClient.runtime,
		};
	}

	function synchronize(observer: CommandObserver) {
		return ordinaryClient.use((client) => {
			const request = reflectCommand(client, observer, (options) => Effect.asVoid(client(LIVE_SYNC, undefined, options)), true);
			return Effect.andThen(connected(client), request);
		});
	}
	// A sync writes nothing and waits like a command, so it returns once every open live query shows the commits before it.
	const sync = untilReflected(Effect.flatMap(observed, synchronize));

	function boundStream(contract: string, { name }: StreamShape) {
		const tag = `${contract}.${name}`;
		return {
			run: (payload: unknown, options?: RunOptions | Atom.FnContext) =>
				Stream.unwrap(
					streaming.use((client) =>
						Effect.flatMap(connectionOf(client), ({ opened }) =>
							Effect.as(opened, client(tag, payload, { headers: withSubject(undefined, runSubject(options)) })),
						),
					),
				),
			runtime: streaming.runtime,
		};
	}

	return {
		command: boundCommand,
		query: boundQuery,
		renew: ordinaryClient.use((client) => Effect.flatMap(connectionOf(client), ({ renew }) => renew)),
		stream: boundStream,
		sync,
	};
}
