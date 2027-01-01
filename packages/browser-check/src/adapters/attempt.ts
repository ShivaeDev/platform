import { Effect } from "effect";
import { BrowserCheckError } from "#BrowserCheckError.ts";

function messageOf(cause: unknown) {
	const message = cause instanceof Error ? cause.message : String(cause);
	return /ECONNREFUSED|ERR_CONNECTION_REFUSED/u.test(message)
		? "Your app does not answer. Start it with pnpm dev, or name its address with --url."
		: message;
}

export function attempt<A>(run: () => Promise<A>) {
	return Effect.tryPromise({
		catch: (cause) => new BrowserCheckError({ message: messageOf(cause) }),
		try: run,
	});
}
