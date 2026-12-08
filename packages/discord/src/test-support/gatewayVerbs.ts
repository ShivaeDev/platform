import { Duration, Effect, Fiber, Layer, Logger, Queue, Random, References, Stream } from "effect";
import * as TestClock from "effect/testing/TestClock";
import type { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { DiscordGateway } from "#gateway/service.ts";
import type { GatewayDispatch } from "#gatewayProtocol.ts";

type Fake = Effect.Success<ReturnType<typeof fakeDiscord>>;

export function gatewayVerbs(
	engine: Fake & {
		events: Queue.Queue<GatewayDispatch>;
		gatewayClient: typeof DiscordGateway.Service;
		jitter: { draw: number };
		logs: { annotations: Record<string, unknown>; message: unknown }[];
		recording: SpanRecorder;
	},
	tell: (line: string) => void,
) {
	let running: Fiber.Fiber<never, Effect.Error<ReturnType<typeof engine.gatewayClient.run>>> | undefined;
	const nextEvent = Queue.take(engine.events);
	const random = Random.Random.of({ nextDoubleUnsafe: () => engine.jitter.draw, nextIntUnsafe: () => 0 });
	const logger = Logger.layer([
		Logger.make(({ fiber, message }) => engine.logs.push({ annotations: fiber.getRef(References.CurrentLogAnnotations), message })),
	]);
	function start() {
		tell("the bot connects to Discord");
		return engine.gatewayClient
			.run((event) => Queue.offer(engine.events, event).pipe(Effect.asVoid))
			.pipe(Effect.provide(Layer.merge(engine.recording.layer, logger)), Effect.provideService(Random.Random, random), Effect.forkScoped);
	}
	return {
		closeCodesSent: () => Effect.sync(() => [...engine.gateway.closeCodes]),
		closedSockets: () => Effect.sync(() => (engine.gateway.closed() === 0 ? "open" : "closed")),
		connect: () =>
			Effect.gen(function* () {
				running = yield* start();
				return yield* nextEvent;
			}),
		dispatch: (type: string, data: unknown) => engine.gateway.dispatch(type, data),
		dropSocket: (code?: number) => {
			tell("Discord drops the socket");
			return engine.gateway.drop(code);
		},
		gatewayFailure: () => {
			if (running === undefined) {
				return Effect.die("Connect before observing the gateway failure");
			}
			return Fiber.join(running).pipe(Effect.catchTag("DiscordGatewayClosed", (error) => Effect.succeed(error.code)));
		},
		heartbeatDeadlinePasses: () => untilTimer("30 seconds").pipe(Effect.andThen(passes("30 seconds", engine.gateway.nextClosed))),
		heartbeatIntervalPasses: () =>
			untilTimer("30 seconds").pipe(
				Effect.andThen(
					passes(
						"30 seconds",
						until(Stream.fromEffectRepeat(engine.gateway.nextSent), (frame) => frame.op === 1, { name: "gateway heartbeat" }),
					),
				),
			),
		invalidateSession: (resumable = false) => engine.gateway.invalidate(resumable),
		loggedCloseCodes: () =>
			Effect.sync(() =>
				engine.logs.filter(({ message }) => String(message).includes("reconnecting")).map(({ annotations }) => annotations.closeCode),
			),
		loggedWarnings: () =>
			Effect.sync(() =>
				engine.logs
					.filter(({ message }) => String(message).includes("session start"))
					.map(({ annotations, message }) => ({ cause: annotations.cause, message: String(message) })),
			),
		malformedFrame: () => engine.gateway.malformedFrame(),
		nextEvent: () => nextEvent,
		outboundFrames: () => Effect.sync(() => engine.gateway.frames),
		protocolFailure: () =>
			running === undefined
				? Effect.die("Connect before observing a protocol failure")
				: Fiber.join(running).pipe(Effect.catchTag("DiscordGatewayProtocolError", () => Effect.succeed("invalid gateway frame"))),
		reconnectIntervalPasses: () => {
			tell("one second passes before reconnecting");
			return untilTimer("1 second").pipe(Effect.andThen(passes("1 second", nextEvent)));
		},
		reconnectWaitsPass: (...waits: readonly Duration.Input[]) =>
			Effect.forEach(
				waits,
				(wait) => {
					tell(`the bot waits ${Duration.format(Duration.fromInputUnsafe(wait))} before reconnecting`);
					return untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait)));
				},
				{ discard: true },
			),
		requestReconnect: () => engine.gateway.requestReconnect(),
		sessionStartResetPasses: () => {
			tell("Discord's session start limit resets");
			return passes("45 seconds", nextEvent);
		},
		sessionStartRetriesPass: () => {
			tell("the bot retries the session start limit read three times");
			return Effect.forEach(
				["500 millis", "1 second", "2 seconds"] as const,
				(wait) => untilTimer(wait).pipe(Effect.andThen(TestClock.adjust(wait))),
				{
					discard: true,
				},
			).pipe(Effect.andThen(nextEvent));
		},
		sessionStartWaitBegins: () => untilTimer("45 seconds"),
		socketDestinations: () => Effect.sync(() => [...engine.gateway.urls]),
		startConnecting: () =>
			Effect.gen(function* () {
				running = yield* start();
			}),
		stop: () => (running === undefined ? Effect.void : Fiber.interrupt(running)),
		stopAcknowledging: () => engine.gateway.stopAcknowledging(),
		unreachable: (count: number) => {
			tell(`Discord refuses the next ${count} connections`);
			return engine.gateway.unreachable(count);
		},
	};
}
