import { Effect } from "effect";

// Opens the address anew where the host answers. A deploy may have replaced the code of a page, and then only a new document names it.
export const openAgain = Effect.andThen(
	Effect.tryPromise(() => fetch(window.location.href, { cache: "no-store", method: "HEAD" })),
	Effect.sync(() => window.location.reload()),
);
