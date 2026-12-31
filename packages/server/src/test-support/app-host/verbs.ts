import { existsSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { Cause, type Duration, Effect, Exit, Fiber, Layer, Option, Scope } from "effect";
import { FetchHttpClient } from "effect/http";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { TestClock } from "effect/testing";
import { causeWords } from "@shivaedev/test-story/server/answers.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { appHost } from "#appHost.ts";
import { type Asked, asks } from "#test/app-host/asks.ts";
import { Calls, NoteBothPrivateAndPublic, noteHandlers } from "#test/app-host/calls.ts";
import { collectorOf, flush } from "#test/app-host/collector.ts";
import { databaseHears } from "#test/app-host/databaseHears.ts";
import { logsOf, readouts } from "#test/app-host/readouts.ts";
import type { Gate } from "#test/app-host/routes.ts";
import { socketVerbs } from "#test/app-host/socketVerbs.ts";
import { attempt, type HostState, newHost, runningOf, stop } from "#test/app-host/state.ts";
import { readLocalTraces } from "#test/localTraces.ts";

// The bare answer is kept as it came, so that a story can say what never crossed the wire.
function recordsAnswers(answers: string[]) {
	const recording: typeof fetch = async (input, init) => {
		const response = await fetch(input, init);
		answers.push(await response.clone().text());
		return response;
	};
	return Layer.succeed(FetchHttpClient.Fetch, recording);
}

const clientOf = Effect.fnUntraced(function* (host: HostState) {
	const http = FetchHttpClient.layer.pipe(Layer.provide(recordsAnswers(host.answers)));
	const protocol = RpcClient.layerProtocolHttp({ url: `${host.url}/rpc` }).pipe(Layer.provide([http, RpcSerialization.layerNdjson]));
	return yield* RpcClient.make(Calls).pipe(Effect.provideContext(yield* Layer.build(protocol)));
});

function traceStore() {
	return join(process.cwd(), "node_modules", ".cache", "@shivaedev", "server", "traces.db");
}

export function hostVerbs(host: HostState & { readonly gate: Gate }, { tell }: { readonly tell: (line: string) => void }) {
	return {
		...readouts(host),
		...socketVerbs(host, tell),
		// The failure whole, as the app's own client decodes it, or a crash in words.
		calls: <A, E>(use: (client: Effect.Success<ReturnType<typeof clientOf>>) => Effect.Effect<A, E>) => {
			tell("the app's own client makes a call");
			return Effect.scoped(Effect.flatMap(clientOf(host), use)).pipe(
				Effect.matchCause({
					onFailure: (cause): unknown => Option.getOrElse(Cause.findErrorOption(cause), () => causeWords(cause)),
					onSuccess: (answer): unknown => answer,
				}),
			);
		},
		collectorTimesOut: (timeout: Duration.Input) => {
			tell(`the collector holds an export for ${timeout}`);
			return Effect.gen(function* () {
				yield* collectorOf(host).untilSpan(() => true, { name: "an export reaches the collector" });
				yield* passes(
					timeout,
					host.logs.untilLogged(({ level }) => level === "Warn", { name: "the host warns" }),
				);
			});
		},
		databaseHears: (offers: "TLS" | "no TLS") => {
			tell(`the app connects with sslmode=require to a server that offers ${offers}`);
			return databaseHears(offers);
		},
		flushes: () => {
			tell("the host exports what it has traced");
			return flush(host);
		},
		passes: (time: Duration.Input) => {
			tell(`${time} pass`);
			return TestClock.adjust(time);
		},
		requests: (path: string, asked?: Asked) => {
			tell(`${asked?.method ?? "GET"} ${path}`);
			return asks(host.url, path, asked);
		},
		requestsSlow: () => {
			tell("the client requests a route that takes 25 ms");
			return Effect.gen(function* () {
				const answer = yield* Effect.forkChild(asks(host.url, "/slow"));
				yield* host.gate.reached.await;
				yield* TestClock.adjust("25 millis");
				yield* host.gate.opened.open;
				yield* Fiber.join(answer);
			});
		},
		startsWithNoteBothPrivateAndPublic: () => {
			tell("a host starts whose readDiary answers with a note that is private and refuses with one that is public");
			return Effect.flatMap(
				newHost(() =>
					appHost({ config: { port: 0 }, group: NoteBothPrivateAndPublic, handlers: noteHandlers, policy: "loopback", services: Layer.empty }),
				),
				attempt,
			);
		},
		stops: () => {
			tell("the host stops");
			return stop(host);
		},
		stopsDuringDownload: () => {
			tell("the host stops while a visitor, who keeps the connection open, has half of a download");
			return Effect.gen(function* () {
				const reader = (yield* Effect.promise(() => fetch(`${host.url}/download`))).body?.pipeThrough(new TextDecoderStream()).getReader();
				const read = Effect.promise(async () => (await reader?.read())?.value ?? "nothing more");
				const first = yield* read;
				const stopping = yield* Effect.forkDetach(Scope.close(runningOf(host).scope, Exit.void));
				yield* untilTimer("20 seconds");
				yield* host.gate.opened.open;
				const second = yield* read;
				const stopped = yield* TestClock.withLive(Effect.timeoutOption(Fiber.join(stopping), "2 seconds"));
				return { download: first + second, host: Option.isSome(stopped) ? "stopped" : "still waiting for the visitor" };
			});
		},
		stopsWhileCollectorIsSilent: (timeout: Duration.Input) => {
			tell(`the host stops while the collector is silent, and ${timeout} pass`);
			return Effect.gen(function* () {
				const stopping = yield* Effect.forkDetach(Scope.close(runningOf(host).scope, Exit.void));
				yield* collectorOf(host).untilSpan(() => true, { name: "the last export reaches the collector" });
				const before = stopping.pollUnsafe() === undefined ? "still stopping" : "stopped";
				yield* passes(timeout, Fiber.await(stopping));
				return [before, "stopped"];
			});
		},
		storedTraces: () => Effect.sync(() => (existsSync(traceStore()) ? readLocalTraces(traceStore()) : "none")),
		tracesWithin: (interval: Duration.Input) => {
			tell(`${interval} pass`);
			return untilTimer(interval).pipe(
				Effect.andThen(TestClock.adjust(interval)),
				Effect.andThen(collectorOf(host).untilSpan(({ name }) => name === "POST /rpc", { name: "the call's span reaches the collector" })),
			);
		},
		warns: () =>
			host.logs.untilLogged(({ level }) => level === "Warn", { name: "the host warns" }).pipe(Effect.map(() => logsOf(host, { level: "Warn" }))),
	};
}
