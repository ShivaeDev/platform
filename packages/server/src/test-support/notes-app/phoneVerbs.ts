import { Deferred, Effect, Fiber } from "effect";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { HostState } from "#test/app-host/state.ts";

function firstFrame(host: HostState, frame: string | undefined, opened: () => void) {
	return Effect.callback<string>((resume) => {
		const socket = new globalThis.WebSocket(`${host.url.replace(/^http/u, "ws")}/rpc?auth=frame`);
		socket.addEventListener("open", () => {
			opened();
			if (frame !== undefined) {
				socket.send(frame);
			}
		});
		socket.addEventListener("close", ({ code, reason }) => resume(Effect.succeed(`closed with ${code}: ${reason}`)));
		return Effect.sync(() => socket.close());
	});
}

export function phoneVerbs(host: HostState, tell: (line: string) => void) {
	return {
		phoneSaysNothing: () =>
			Effect.gen(function* () {
				tell("somebody opens a phone's socket and says nothing for five seconds");
				const opened = yield* Deferred.make<void>();
				const fiber = yield* firstFrame(host, undefined, () => Effect.runSync(Deferred.succeed(opened, undefined))).pipe(Effect.forkScoped);
				yield* Deferred.await(opened);
				yield* untilTimer("5 seconds");
				return yield* passes("5 seconds", Fiber.join(fiber));
			}),
		phoneSends: (what: string, frame: string) => {
			tell(`somebody opens a phone's socket and sends ${what}`);
			return firstFrame(host, frame, () => undefined);
		},
	};
}
