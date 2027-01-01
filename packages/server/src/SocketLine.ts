import { Context, Effect } from "effect";
import { memoize } from "effect/Function";
import type { Request } from "effect/rpc/RpcMessage";

interface Line {
	commands: number;
	goodbye?: (() => void) | undefined;
}

// Kept by the TCP socket, the one thing that the command's request and the WebSocket both know.
export const lineOf = memoize((_socket: object): Line => ({ commands: 0 }));

export const SocketLine = Context.Reference<Line | undefined>("@shivaedev/server/SocketLine", { defaultValue: () => undefined });

function begins(line: Line) {
	return Effect.sync(() => {
		line.commands += 1;
	});
}

function ends(line: Line) {
	return Effect.sync(() => {
		line.commands -= 1;
		if (line.commands === 0) {
			line.goodbye?.();
		}
	});
}

// A server that stops says goodbye to each page once it has answered the page's commands, or the person would never hear whether theirs was saved.
// Effect gives them as long as the open HTTP requests.
export function answersBeforeGoodbye(mayWrite: (tag: string) => boolean) {
	return <A, E, R>(call: Effect.Effect<A, E, R>, { tag }: Pick<Request<never>, "tag">): Effect.Effect<A, E, R> =>
		Effect.flatMap(SocketLine, (line) =>
			line !== undefined && mayWrite(tag)
				? Effect.acquireUseRelease(
						begins(line),
						() => call,
						() => ends(line),
					)
				: call,
		);
}
