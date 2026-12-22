import * as Effect from "effect/Effect";
import { fakeHttpGates } from "#server/fakeHttpGates.ts";
import { fakeHttpScripts } from "#server/fakeHttpScripts.ts";
import type { FakeHttpReplySource, FakeHttpRequest } from "#server/fakeHttpService.ts";
import { describeValue } from "#server/render.ts";
import { explained } from "#server/wrap.ts";

export function fakeHttpControls(tell: (line: string) => void, now: () => number) {
	let failure: Error | undefined;
	return {
		close: Effect.suspend(() => (failure === undefined ? Effect.void : Effect.die(failure))),
		failed: (method: string, path: string, cause: unknown) => {
			const message = `fake HTTP could not answer ${method} ${path}: ${describeValue(cause)}`;
			tell(message);
			failure ??= new Error(explained(message, "Fix the fake's handler. To simulate an HTTP failure, return a reply with an error status."), {
				cause,
			});
		},
		holds: fakeHttpGates(tell, "hold"),
		reply: (source: FakeHttpReplySource, request: FakeHttpRequest) => (typeof source === "function" ? source(request, now()) : source),
		scripts: fakeHttpScripts(tell),
		stalls: fakeHttpGates(tell, "stall"),
	};
}
