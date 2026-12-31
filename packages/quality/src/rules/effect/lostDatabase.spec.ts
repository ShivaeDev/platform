import { expect } from "vitest";
import { failureHonesty } from "#rules/effect/failureHonesty.ts";
import { effectResolves } from "#test/effectPolicyFiles.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";

const SHOP = {
	"src/books.ts": `import { type Cause, Effect, pipe } from "effect";
import type { SqlError } from "effect/sql/SqlError";

declare class NotFound { readonly _tag: "NotFound" }
interface Book { readonly id: string }
declare const list: () => Effect.Effect<readonly Book[], SqlError>;
declare const find: (id: string) => Effect.Effect<Book, Cause.NoSuchElementError | NotFound | SqlError>;
declare const settings: Effect.Effect<string, NotFound>;
declare const phone: { option: (book: unknown) => unknown };

export const empty = list().pipe(
	Effect.tapError((error) => Effect.logError("No books", error)),
	Effect.orElseSucceed(() => []), // reported: Turns a database that cannot be reached into an answer
);
export const first = Effect.orElseSucceed(list(), () => []); // reported: Let this failure pass
export const missing = find("1").pipe(Effect.option); // reported: Catch only the reason you can answer
export const called = Effect.option(find("1")); // reported
export const lost = pipe(list(), Effect.ignore); // reported
export const silent = list().pipe(Effect.ignore({ message: "No books" })); // reported
export const quiet = Effect.ignoreCause(list()); // reported

export const told = list().pipe(Effect.ignore({ log: "Warn" }));
export const toldFirst = Effect.ignoreCause(list(), { log: "Warn" });
export const absent = find("1").pipe(Effect.catchTag("NotFound", () => Effect.succeed(null)));
export const handled = find("1").pipe(Effect.catchTag("SqlError", Effect.die), Effect.option);
export const setting = settings.pipe(Effect.orElseSucceed(() => "none"));
export const other = phone.option(list());
`,
};

ruleStory.it(
	"effect/failure-honesty reports a lost database that becomes an empty list, a missing row or nothing at all, and accepts one that is logged or handled by name",
	[effectResolves(), repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(failureHonesty);

		expect(yield* marked()).toStrictEqual(SHOP);
	},
);
