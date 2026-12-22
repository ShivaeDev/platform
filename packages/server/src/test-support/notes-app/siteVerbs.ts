import { Deferred, Effect, Fiber, Option } from "effect";
import { TestClock } from "effect/testing";
import { passes, untilTimer, watchedClock } from "@shivaedev/test-story/server/watchedClock.ts";
import type { HostState } from "#test/app-host/state.ts";
import { type Asked, asks } from "#test/notes-app/asks.ts";
import type { Upload } from "#test/notes-app/siteRoutes.ts";

interface Call {
	readonly payload?: Readonly<Record<string, unknown>> | null;
	readonly tag: string;
}

interface Sending {
	readonly chunked?: boolean;
	readonly unfinished?: boolean;
}

export function siteVerbs(host: HostState, upload: Upload, tell: (line: string) => void) {
	function told(path: string, asked: Asked = {}) {
		tell(`somebody sends ${asked.method ?? "GET"} ${path} with ${JSON.stringify(asked.headers ?? {})}`);
		return Effect.suspend(() => asks(host.url, path, asked));
	}
	function called(calls: readonly Call[], device: string, { chunked = false, unfinished = false }: Sending = {}) {
		tell(
			`${device} sends ${calls.map(({ tag }) => tag).join(" and ")} in one post${chunked ? ", in chunks" : ""}${unfinished ? ", without the last newline" : ""}`,
		);
		const lines = calls.map((call, index) => JSON.stringify({ _tag: "Request", headers: [], id: String(index + 1), payload: null, ...call }));
		return Effect.suspend(() =>
			asks(host.url, "/rpc", {
				body: `${lines.join("\n")}${unfinished ? "" : "\n"}`,
				chunked,
				headers: { "content-type": "application/ndjson", cookie: `session=${encodeURIComponent(device)}` },
				method: "POST",
			}),
		);
	}
	const askedUntil = Effect.fnUntraced(function* (deadline: "1 second" | "2 seconds", path: string, asked: Asked) {
		// An earlier answer started the same timer, and a watch of its own hears only the one that starts now.
		yield* watchedClock;
		const answer = yield* told(path, asked).pipe(Effect.forkScoped);
		yield* untilTimer(deadline);
		// What the host does after its deadline runs on real time, and nobody waits for that longer than two seconds.
		const given = yield* passes(deadline, TestClock.withLive(Effect.timeoutOption(Fiber.join(answer), "2 seconds")));
		return Option.getOrElse(given, () => "no answer");
	}, Effect.scoped);
	return {
		asksFor: told,
		asksWhileDatabaseStalls: (path: string, asked: Asked) => askedUntil("2 seconds", path, asked),
		asksWhileSessionsStall: (path: string, asked: Asked) => askedUntil("1 second", path, asked),
		callsTogether: called,
		leavesDuringUpload: () =>
			Effect.gen(function* () {
				tell("somebody posts an upload and closes the page before it is answered");
				const sent = yield* asks(host.url, "/upload", { body: "a photo", method: "POST" }).pipe(Effect.forkScoped);
				yield* Deferred.await(upload.started);
				yield* Fiber.interrupt(sent);
				yield* Deferred.await(upload.abandoned);
				return "the handler was told";
			}),
	};
}
