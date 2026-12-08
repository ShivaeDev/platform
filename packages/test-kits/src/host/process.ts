import { type Cause, Console, Effect, Option, PubSub, Queue, Redacted, Schema, Stream } from "effect";
import { startCommand } from "@shivaedev/command/runCommand.ts";
import { type HostProcessOptions, hostCommand, hostResponse } from "#host/adapters/process.ts";
import { HostProcessError } from "#host/ProcessError.ts";
import { HostPrepared, HostReadouts, HostReady, HostSignal } from "#host/processProtocol.ts";

type Operation = "launch" | "signal" | "readout";

interface Exited {
	readonly exited: string;
}

type Message = { readonly value: unknown } | Exited;

const parsed = Schema.decodeUnknownOption(Schema.fromJsonString(Schema.Unknown));

function settings(options: HostProcessOptions) {
	const databaseUrl = options.databaseUrl === undefined ? {} : { "DATABASE_URL": Redacted.value(options.databaseUrl) };
	return options.env === undefined ? { env: databaseUrl, extendEnv: true } : { env: { ...options.env, ...databaseUrl }, extendEnv: false };
}

function takeFrom<A>(subscription: PubSub.Subscription<Message>, schema: Schema.Codec<A>) {
	const decode = Schema.decodeUnknownOption(schema);
	return Effect.gen(function* () {
		while (true) {
			const message = yield* PubSub.take(subscription);
			if ("exited" in message) {
				return yield* Effect.fail(new Error(`Host exited (${message.exited}) before acknowledgement`));
			}
			const decoded = decode(message.value);
			if (Option.isSome(decoded)) {
				return decoded.value;
			}
		}
	});
}

type Inbox = Effect.Success<ReturnType<typeof inbox>>;

// The host's messages, ended once with why it stopped, so a reader that subscribes later fails instead of waiting.
function inbox() {
	return Effect.map(PubSub.unbounded<Message>(), (messages) => {
		let ended: string | undefined;
		return {
			end: (exited: string) =>
				Effect.suspend(() => {
					if (ended !== undefined) {
						return Effect.void;
					}
					ended = exited;
					return Effect.asVoid(PubSub.publish(messages, { exited }));
				}),
			publish: (value: unknown) => Effect.asVoid(PubSub.publish(messages, { value })),
			subscribe: Effect.flatMap(PubSub.subscribe(messages), (subscription) =>
				ended === undefined ? Effect.succeed(subscription) : Effect.fail(new Error(`Host exited (${ended}) before acknowledgement`)),
			),
		};
	});
}

// A subscription opened before the host is asked to act sees only what the host says afterwards; the launch subscription opens before the start.
function receive<A>(messages: Inbox, schema: Schema.Codec<A>, operation: Operation, action: Effect.Effect<void, unknown> = Effect.void) {
	return Effect.scoped(
		Effect.gen(function* () {
			const subscription = yield* messages.subscribe;
			yield* action;
			return yield* takeFrom(subscription, schema);
		}),
	).pipe(Effect.mapError((cause) => new HostProcessError({ cause, operation })));
}

function readoutsOf(messages: Inbox, outgoing: Queue.Queue<string, Cause.Done>) {
	let completed: typeof HostReadouts.Type | undefined;
	return {
		readouts: Effect.suspend(() =>
			completed === undefined
				? receive(messages, HostReadouts, "readout", Queue.offer(outgoing, `${JSON.stringify({ type: "host-readouts" })}\n`))
				: Effect.succeed(completed),
		),
		record: (value: unknown) => {
			const decoded = Schema.decodeUnknownOption(HostReadouts)(value);
			if (Option.isSome(decoded) && decoded.value.shutdownDuration !== null) {
				completed = decoded.value;
			}
		},
	};
}

export const hostProcess = Effect.fn("HostProcess.hostProcess")(function* <E = never, R = never>(
	options: HostProcessOptions & { readonly beforeStart?: Effect.Effect<void, E, R> },
) {
	const outgoing = yield* Queue.unbounded<string, Cause.Done>();
	const messages = yield* inbox();
	yield* Effect.addFinalizer(() => messages.end("stopped"));
	const launched = yield* Effect.orDie(messages.subscribe);
	const child = yield* startCommand(...hostCommand(options), {
		...settings(options),
		channel: Stream.fromQueue(outgoing),
		...(options.cwd === undefined ? {} : { cwd: options.cwd }),
		killSignal: "SIGKILL",
	}).pipe(Effect.mapError((cause) => new HostProcessError({ cause, operation: "launch" })));
	const { readouts, record } = readoutsOf(messages, outgoing);
	yield* Effect.forkScoped(Stream.runDrain(child.stdout));
	yield* Effect.forkScoped(Stream.runForEach(child.stderr, (line) => Console.error(line)));
	yield* Effect.forkScoped(
		child.channel.pipe(
			Stream.flatMap((line) => Stream.fromIterable(Option.toArray(parsed(line)))),
			Stream.runForEach((value) => Effect.sync(() => record(value)).pipe(Effect.andThen(messages.publish(value)))),
			Effect.andThen(child.exitCode),
			Effect.match({ onFailure: (failure) => failure.message, onSuccess: String }),
			Effect.flatMap(messages.end),
		),
	);
	function launch<A>(schema: Schema.Codec<A>, action: Effect.Effect<void, unknown> = Effect.void) {
		return action.pipe(
			Effect.andThen(takeFrom(launched, schema)),
			Effect.mapError((cause) => new HostProcessError({ cause, operation: "launch" })),
		);
	}
	if (options.beforeStart !== undefined) {
		yield* launch(HostPrepared);
		yield* options.beforeStart;
	}
	const { pid, url } = yield* launch(HostReady, options.beforeStart === undefined ? Effect.void : child.signal("SIGUSR2"));
	return {
		activeWork: () => readouts.pipe(Effect.map((state) => state.activeWork)),
		finalizers: () => readouts.pipe(Effect.map((state) => state.finalizers)),
		headers: (path: string) => hostResponse(url, path).pipe(Effect.map((answer) => answer.headers)),
		health: () => hostResponse(url, "/health"),
		pid,
		shutdownDuration: () => readouts.pipe(Effect.map((state) => state.shutdownDuration)),
		signal: (delivered: NodeJS.Signals) =>
			receive(messages, HostSignal.pipe(Schema.check(Schema.makeFilter((ack) => ack.signal === delivered))), "signal", child.signal(delivered)).pipe(
				Effect.asVoid,
			),
		stop: () => child.kill("SIGKILL").pipe(Effect.andThen(child.exitCode), Effect.ignore),
		url,
	};
});
