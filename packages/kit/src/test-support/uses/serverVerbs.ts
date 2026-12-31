import { Deferred, Effect } from "effect";
import { painted } from "@shivaedev/test-kits/ui/adapters/painted.ts";
import { calls, server } from "#test/uses/api.ts";

// The server behind every command of the stories. It answers at once until a story says otherwise.
export function serverVerbs() {
	calls.length = 0;
	server.fails = false;
	server.holds = undefined;
	return {
		calls: () => [...calls],
		serverAnswers: () =>
			Effect.suspend(() => {
				const { holds } = server;
				server.holds = undefined;
				return holds === undefined ? painted : Effect.andThen(Deferred.succeed(holds, undefined), painted);
			}),
		serverFails: () => {
			server.fails = true;
		},
		serverHolds: () => {
			server.holds = Deferred.makeUnsafe<void>();
		},
	};
}
