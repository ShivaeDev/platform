import { Duration, Effect, Fiber, Layer, Queue, Stream } from "effect";
import * as TestClock from "effect/testing/TestClock";
import type { fakeDiscord } from "@shivaedev/test-kits/discord/fake.ts";
import type { LogRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { randomDraw } from "@shivaedev/test-story/server/randomDraw.ts";
import type { SpanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { DiscordGateway } from "#gateway/service.ts";
import type { GatewayDispatch } from "#gatewayProtocol.ts";
import { rendered } from "#test/rendered.ts";

type Fake = Effect.Success<ReturnType<typeof fakeDiscord>>;

export function gatewayVerbs(
	engine: Fake & {
		answering: { takes?: Duration.Input };
		events: Queue.Queue<GatewayDispatch>;
		gatewayClient: typeof DiscordGateway.Service;
		logs: LogRecorder;
		recording: SpanRecorder;
	},
	tell: (line: string) => void,
) {
	let running: Fiber.Fiber<never, Effect.Error<ReturnType<typeof engine.gatewayClient.run>>> | undefined;
	const nextEvent = Queue.take(engine.events);
	// Drawing the middle of the random range makes a jittered backoff wait exactly its base delay.
	function start() {
		tell("the bot connects to Discord");
		return engine.gatewayClient
			.run((event) =>
				Queue.offer(engine.events, event).pipe(Effect.delay(event.type === "MESSAGE_CREATE" ? (engine.answering.takes ?? 0) : 0), Effect.asVoid),
			)
			.pipe(Effect.provide(Layer.mergeAll(engine.recording.layer, engine.logs.layer, randomDraw(0.5))), Effect.forkScoped);
	}
	return {
		answerArrives: () => {
			tell("the bot finishes its work");
			return passes("1 minute", nextEvent);
		},
		closeCodesSent: () => Effect.sync(() => [...engine.gateway.closeCodes]),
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
		gatewayFails: () =>
			running === undefined
				? Effect.die("Connect before observing the gateway failure")
				: Fiber.join(running).pipe(
						Effect.flip,
						Effect.map((error) => ({ code: "code" in error ? error.code : undefined, rendered: rendered(error), tag: error._tag })),
					),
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
				engine.logs.logs.filter(({ message }) => String(message).includes("reconnecting")).map(({ annotations }) => annotations.closeCode),
			),
		loggedText: () =>
			Effect.sync(() => engine.logs.logs.map(({ annotations, message }) => `${String(message)} ${JSON.stringify(annotations)}`).join("\n")),
		malformedFrame: () => engine.gateway.malformedFrame(),
		nextEvent: () => nextEvent,
		outboundFrames: () => Effect.sync(() => engine.gateway.frames),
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
		socketState: () => Effect.sync(() => (engine.gateway.closed() === 0 ? "open" : "closed")),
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
// Measured: the files of #3351.
