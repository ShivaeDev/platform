import { Deferred, Effect, Fiber, Option, Stream } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import type { Callers } from "#test/app/callers.ts";
import type { Host } from "#test/app/host.ts";
import type { NativeShell } from "#test/app/shell.ts";

const FRAME_DEADLINE = "5 seconds";

function framedSocket(host: Host, frame: string | undefined, opened: Deferred.Deferred<void>) {
	return Effect.callback<{ code: number; reason: string }>((resume) => {
		const socket = new globalThis.WebSocket(`${host.baseUrl.replace(/^http/u, "ws")}/rpc?auth=frame`);
		socket.addEventListener("open", () => {
			Effect.runSync(Deferred.succeed(opened, undefined));
			if (frame !== undefined) {
				socket.send(frame);
			}
		});
		socket.addEventListener("close", ({ code, reason }) => resume(Effect.succeed({ code, reason })));
		return Effect.sync(() => socket.close());
	});
}

export function shellSocketVerbs(host: Host, shell: NativeShell, { account }: Callers, tell: (line: string) => void) {
	let live: Effect.Success<ReturnType<NativeShell["follow"]>> | undefined;
	const connected = Effect.suspend(() => (live === undefined ? Effect.die("The shell follows nothing yet") : Effect.succeed(live)));
	return {
		shellConnects: (name: string) =>
			Effect.gen(function* () {
				tell("the shell opens its live queries over one socket");
				live = yield* shell.follow(account(name).user.id);
			}),
		shellRenames: (name: string) => {
			tell(`the shell changes the user's name to ${name} through the auth route, which announces nothing`);
			return Effect.promise(() => shell.auth.updateUser({ name })).pipe(
				Effect.flatMap(({ error }) => (error === null ? Effect.void : Effect.die(`The change answered ${error.status}`))),
			);
		},
		shellResumes: () =>
			Effect.flatMap(connected, ({ resumed }) =>
				Effect.sync(() => {
					tell("the phone brings the shell back to the foreground");
					for (const notify of resumed) {
						notify();
					}
				}),
			),
		// Waits for the value the story names, since a live query may first show the one before it.
		shellShows: (query: "note" | "profile", expected: string) =>
			Effect.flatMap(connected, (following) =>
				following[query].pipe(
					Stream.filter((answer) => answer.includes(expected)),
					Stream.runHead,
					Effect.map(Option.match({ onNone: () => "nothing", onSome: () => expected })),
				),
			),
		shellSocketClosing: () => Effect.flatMap(connected, ({ closed }) => closed),
		shellSocketUrls: () => Effect.map(connected, ({ urls }) => urls.map((url) => new URL(url)).map(({ pathname, search }) => `${pathname}${search}`)),
		socketAfterFrame: (frame: string) =>
			Effect.gen(function* () {
				tell(`a phone's socket opens with the frame ${frame.slice(0, 60)}`);
				return yield* framedSocket(host, frame, yield* Deferred.make<void>());
			}),
		socketWithoutFrame: () =>
			Effect.gen(function* () {
				tell("a phone's socket opens and sends nothing for five seconds");
				const opened = yield* Deferred.make<void>();
				const closing = yield* Effect.forkScoped(framedSocket(host, undefined, opened));
				yield* Deferred.await(opened);
				yield* untilTimer(FRAME_DEADLINE);
				yield* TestClock.adjust(FRAME_DEADLINE);
				return yield* Fiber.join(closing);
			}),
	};
}
