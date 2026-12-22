import { once } from "node:events";
import { createConnection, type Socket } from "node:net";
import { Deferred, Effect, Exit, Fiber, Layer, Option, Scope, Stream } from "effect";
import { HttpRouter, HttpServer, HttpServerResponse } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { TestClock } from "effect/testing";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { appHost } from "#appHost.ts";
import { rpcHandlers } from "#rpcHandlers.ts";
import { Ping } from "#test/app-host/ping.ts";

function opened(port: number, received: string[]) {
	return Effect.acquireRelease(
		Effect.callback<Socket>((resume) => {
			const visitor = createConnection({ host: "127.0.0.1", port });
			visitor.setEncoding("utf8");
			visitor.write("GET /download HTTP/1.1\r\nhost: 127.0.0.1\r\n\r\n");
			visitor.on("data", (chunk) => {
				received.push(String(chunk));
				if (received.join("").includes("first half")) {
					resume(Effect.succeed(visitor));
				}
			});
		}),
		(visitor) => Effect.sync(() => visitor.destroy()),
	);
}

export const heldConnection = storyKit({
	clock: "test",
	*create() {
		const rest = yield* Deferred.make<void>();
		const received: string[] = [];
		const download = Stream.make("first half, ").pipe(
			Stream.concat(Stream.fromEffect(Effect.as(Deferred.await(rest), "second half"))),
			Stream.encodeText,
		);
		const host = yield* Scope.make();
		yield* Effect.addFinalizer(() => Scope.close(host, Exit.void));
		const context = yield* Layer.build(
			appHost({
				config: { host: "127.0.0.1", port: 0 },
				group: Ping,
				handlers: rpcHandlers(Ping, { ping: () => Effect.succeed("pong") }),
				policy: "loopback",
				routes: HttpRouter.add("GET", "/download", HttpServerResponse.stream(download)),
			}),
		).pipe(Scope.provide(host));
		const { address } = yield* HttpServer.HttpServer.pipe(Effect.provideContext(context));
		if (!NetAddress.isInetAddress(address)) {
			return yield* Effect.die("The downloading visitor needs a TCP host");
		}
		const visitor = yield* opened(address.port, received);
		const ended = once(visitor, "end");
		return { ended, host, received, rest };
	},
	inspect: ({ received }) => ({ received: received.join("") }),
	name: "held connection",
	stages: [],
	verbs: (state, story) => ({
		downloaded: () =>
			Effect.promise(async () => {
				await state.ended;
				return state.received.join("").includes("second half") ? "whole" : "cut off";
			}),
		hostStops: () =>
			Effect.gen(function* () {
				story.tell("the host stops, sends the rest of the download, and the visitor keeps the connection open");
				const stopping = yield* Effect.forkScoped(Scope.close(state.host, Exit.void));
				yield* untilTimer("20 seconds");
				yield* Deferred.succeed(state.rest, undefined);
				const stopped = yield* TestClock.withLive(Effect.timeoutOption(Fiber.join(stopping), "2 seconds"));
				return Option.isSome(stopped) ? "stopped" : "still waiting for the visitor";
			}),
	}),
});
