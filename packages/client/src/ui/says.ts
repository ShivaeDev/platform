import { Cause, Effect } from "effect";
import type { Notice, Sending } from "#ui/Sending.ts";

// What the corner of the page tells once a command has worked: words, or a function that makes them from the answer.
export type Says<A> = string | ((value: A) => Notice | string | undefined);

export function noticeOf<A>(says: Says<A>, value: A): Notice | undefined {
	const said = typeof says === "string" ? says : says(value);
	return typeof said === "string" ? { message: said } : said;
}

// A crash in the words of the app must not hide that the server saved something.
export function saidAfter({ input, says }: Sending, value: unknown, reports: (cause: Cause.Cause<unknown>) => Effect.Effect<void>) {
	return Effect.catchDefect(
		Effect.sync(() => says?.(value, input)),
		(crash) => Effect.as(reports(Cause.die(crash)), undefined),
	);
}
